/* Local, on-demand material library. Loading this on the hub neither starts
   WebGL nor downloads a texture until a scene requests one. */
(() => {
  'use strict';
  const images = new Map();
  function image(name) {
    if (!images.has(name)) {
      const photo = new Image();
      photo.decoding = 'async';
      images.set(name, new Promise(resolve => {
        photo.onload = () => resolve(photo);
        photo.onerror = () => resolve(null);
        photo.src = '/games/shared/surface/' + name + '.webp';
      }));
    }
    return images.get(name);
  }
  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  // Start with a solid albedo so even slow networks can show the first frame.
  // Texture processing happens once on arrival and never in the render loop.
  function map(name, repeatX = 1, repeatY = repeatX, tint = '#fff', strength = 1) {
    const T = window.THREE;
    const c = canvas(4,4);
    const g = c.getContext('2d');
    g.fillStyle = tint;
    g.fillRect(0,0,4,4);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.MirroredRepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    t.anisotropy = 4;
    blend(t, name, strength, tint);
    return t;
  }
  function blend(tex, name, amount, base = null, T=window.THREE) {
    image(name).then(img => {
      if (!img) return;
      const c = canvas(img.width, img.height), g = c.getContext('2d');
      if (base) {
        g.fillStyle = base; g.fillRect(0,0,c.width,c.height);
      } else {
        g.drawImage(tex.image,0,0,c.width,c.height);
      }
      g.globalAlpha = amount;
      g.drawImage(img,0,0);
      tex.dispose();
      tex.source = new T.Source(c);
      tex.wrapS = tex.wrapT = T.MirroredRepeatWrapping;
      tex.needsUpdate = true;
    });
  }
  // Extract a low-frequency heightfield and displace the shared stone mesh.
  // Positions, not UVs, determine depth so duplicated seam vertices stay welded.
  function sculpt(geometry, name = 'rock', depth = .24) {
    image(name).then(img => {
      if (!img) return;
      const c = canvas(48,48), g = c.getContext('2d');
      g.drawImage(img,0,0,48,48);
      const data = g.getImageData(0,0,48,48).data;
      const sample = (x,y) => {
        const i = 4 * (Math.round(23.5+22*x) + 48*Math.round(23.5+22*y));
        return (data[i]+2*data[i+1]+data[i+2])/1020;
      };
      const p = geometry.attributes.position;
      for(let i=0;i<p.count;i++) {
        const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
        const r = Math.hypot(x,y,z) || 1;
        const h = sample(x/r,y/r)*.52 + sample(z/r,x/r)*.31 + sample(y/r,z/r)*.17;
        const scale = 1 + depth * (h-.48)*2;
        p.setXYZ(i, x*scale, y*scale, z*scale);
      }
      p.needsUpdate=true;
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
    });
    return geometry;
  }
  // Equirectangular image strip centered on the forward view. Fade the poles
  // into the existing sky and use a mirrored return for a seamless horizon.
  function horizon(texture, name, amount=.85, scale=.52, center=.5, T=window.THREE, side=2048) {
    image(name).then(img => {
      if (!img) return;
      const c=canvas(side,side/2),g=c.getContext('2d');
      g.drawImage(texture.image,0,0,c.width,c.height);
      const band=canvas(c.width,Math.round(c.height*scale)),b=band.getContext('2d');
      b.drawImage(img,0,0,side/2,band.height);
      b.save(); b.translate(side,0); b.scale(-1,1);
      b.drawImage(img,0,0,side/2,band.height); b.restore();
      const f=b.createLinearGradient(0,0,0,band.height);
      f.addColorStop(0,'transparent'); f.addColorStop(.22,'black');
      f.addColorStop(.83,'black'); f.addColorStop(1,'transparent');
      b.globalCompositeOperation='destination-in'; b.fillStyle=f; b.fillRect(0,0,c.width,band.height);
      g.globalAlpha=amount; g.drawImage(band,0,Math.round(center*c.height-band.height*.5));
      texture.dispose();
      texture.source=new T.Source(c);
      texture.needsUpdate=true;
    });
  }
  window.FPAdventureLight = Object.freeze({image,map,blend,sculpt,horizon});
})();
