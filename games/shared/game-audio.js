/* Fritidsparken game output. Opt-in at the final destination of each game's
 * graph. No browser APIs are replaced. Each game retains its own buses,
 * volume controls, pause/mute logic, music settings and lifetime. */
(() => {
  'use strict';
  if (window.FPGameAudio) return;
  const channels = new Map();
  let parked = false;
  const hidden = () => document.hidden || parked;
  const quietly = fn => {
    try { fn()?.catch?.(() => {}); } catch { /* Audio is optional. */ }
  };
  // Transparent to ordinary signals. Round off simultaneous impacts above
  // -3.4 dBFS, without automatic gain or compressor lookahead on live input.
  let ceiling;
  function curve() {
    if (ceiling) return ceiling;
    ceiling = new Float32Array(4097);
    for (let i=0; i<ceiling.length; i++) {
      const x = (i / 2048 - 1) * 3, a = Math.abs(x);
      ceiling[i] = a <= .68 ? x : Math.sign(x) * (.68 + .26 * Math.tanh((a - .68) / .26));
    }
    return ceiling;
  }

  // One switch for all four worlds, including HTML narration that lives
  // outside the Web Audio graph. Keep silent playback in sync with captions.
  const key='lostWorlds.muted';
  const storyWorld = /\/games\/prince-of-persia\/(?:index\.html|moon\.html|cave\.html)?$/.test(window.location?.pathname||'');
  let muted=false;
  if (storyWorld) {
    try { muted=localStorage.getItem(key)==='1'; } catch {}
    const syncMedia = el => { el.muted=muted; };
    document.addEventListener('play',e=>{
      if (e.target?.tagName==='AUDIO') syncMedia(e.target);
    },true);
    function wireStory() {
      const host=document.querySelector('#titleMenu .tools, #overlay article, #menu .panel');
      if (!host) return;
      const button=document.createElement('button');
      button.type='button';
      button.setAttribute('aria-label','Ljud');
      const refresh=()=>{
        document.querySelectorAll('audio').forEach(syncMedia);
        button.textContent=muted?'Ljud av':'Ljud på';
        button.setAttribute('aria-pressed',String(!muted));
      };
      button.onclick=()=>{
        muted=!muted;
        try { localStorage.setItem(key,muted?'1':'0'); } catch {}
        refresh();
        channels.forEach(setVisibility);
      };
      host.append(button);
      refresh();
    }
    if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',wireStory,{once:true});
    else wireStory();
  }

  function wake(channel) {
    const {ctx} = channel;
    if (hidden() || ctx.state === 'closed') return;
    // Never resurrect a suspension requested by the game (pause, mute, etc).
    if (ctx.state === 'interrupted' || (ctx.state === 'suspended' &&
        (!channel.started || channel.parked))) quietly(() => ctx.resume());
  }

  function setVisibility(channel) {
    const {ctx, gate} = channel;
    if (ctx.state === 'closed') return;
    clearTimeout(channel.timer);
    const t = ctx.currentTime;
    gate.gain.cancelScheduledValues(t);
    if (hidden()) {
      // Mute now, then release the audio device. Game visibility handlers
      // run first, so their suspensions remain owned by the game.
      gate.gain.setTargetAtTime(0, t, .005);
      channel.timer = setTimeout(() => {
        if (!hidden() || ctx.state !== 'running') return;
        channel.parked = true;
        quietly(() => ctx.suspend().then(() => {
          if (!hidden() && channel.parked) wake(channel);
        }));
      }, 65);
    } else {
      gate.gain.setTargetAtTime(muted ? 0 : 1, t, .012);
      if (channel.parked || ctx.state === 'interrupted') wake(channel);
    }
  }

  function output(ctx) {
    if (channels.has(ctx)) return channels.get(ctx).input;
    if (!ctx || ctx.state === 'closed') return ctx?.destination;
    try {
      const input = ctx.createGain(), gate = ctx.createGain();
      const clip = ctx.createWaveShaper(), hp = ctx.createBiquadFilter();
      input.gain.value = 1/3;
      hp.type = 'highpass';
      hp.frequency.value = 22;
      hp.Q.value = -3; // Web Audio high-pass resonance is expressed in dB.
      clip.curve = curve();
      gate.gain.value = muted || hidden() ? 0 : 1;
      input.connect(hp).connect(clip).connect(gate).connect(ctx.destination);
      const channel = {ctx, input, gate, started: ctx.state==='running', parked:false};
      const stateChange = () => {
        if (ctx.state === 'closed') {
          clearTimeout(channel.timer);
          channels.delete(ctx);
          ctx.removeEventListener('statechange',stateChange);
        } else if (ctx.state === 'running') {
          channel.started = true;
          channel.parked = false;
          if (hidden()) setVisibility(channel);
        }
      };
      ctx.addEventListener('statechange',stateChange);
      channels.set(ctx, channel);
      if (hidden()) setVisibility(channel);
      return input;
    } catch { return ctx.destination; }
  }

  const gesture = () => channels.forEach(wake);
  const visibility = () => channels.forEach(setVisibility);
  for (const event of ['pointerdown','pointerup','touchend','keydown','click'])
    window.addEventListener(event, gesture, {capture:true, passive:true});
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('pagehide',() => { parked=true; visibility(); });
  window.addEventListener('pageshow',() => { parked=false; visibility(); });
  window.FPGameAudio = Object.freeze({output, get muted(){return muted;}});
})();
