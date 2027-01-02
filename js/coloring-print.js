/* Print ready-to-use pages in the browser’s native print dialog. */
(() => {
  const catalog = document.getElementById('catalog');
  const galleries = {
    coloring: { title: 'målarbilder', selected: new Map(), busy: false, notice: '' },
    dolls: { title: 'klippdockor', selected: new Map(), busy: false, notice: '' }
  };
  const originalLabels = new WeakMap();
  let loader;

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
  }

  function checkboxMarkup(motif, gallery = 'coloring') {
    const { selected } = galleries[gallery];
    const source = motif.pdf || motif.img;
    return `<label class="fp-color-select">
      <input type="checkbox" aria-label="Markera ${escapeHtml(motif.title)} för utskrift"
        value="${escapeHtml(source)}" data-print-preview="${escapeHtml(motif.img)}"
        data-print-title="${escapeHtml(motif.title)}"${selected.has(source) ? ' checked' : ''}>
    </label>`;
  }

  function toolbarMarkup(gallery = 'coloring') {
    return `<div class="fp-color-print-bar" data-print-gallery="${gallery}" hidden>
      <span role="status"></span>
      <button type="button" class="primary" data-color-print>Skriv ut</button>
      <button type="button" class="secondary" data-color-clear>Rensa val</button>
    </div>`;
  }

  function activeGallery() {
    return galleries[catalog.querySelector('[data-print-gallery]')?.dataset.printGallery];
  }

  function syncControls() {
    const toolbar = catalog.querySelector('.fp-color-print-bar');
    if (!toolbar) return;
    const { selected, busy, notice } = galleries[toolbar.dataset.printGallery];
    const count = selected.size;
    const batch = count > 1;
    toolbar.hidden = count === 0;
    const status = toolbar.querySelector('[role="status"]');
    const message = notice || (count === 1 ? '1 bild vald' : `${count} bilder valda`);
    if (status.textContent !== message) status.textContent = message;
    const print = toolbar.querySelector('[data-color-print]');
    const label = busy ? 'Förbereder …' : batch ? 'Skriv ut alla' : 'Skriv ut';
    print.disabled = busy;
    if (print.textContent !== label) print.textContent = label;

    for (const card of catalog.querySelectorAll('.mandala-card:has(> .fp-color-select)')) {
      const checkbox = card.querySelector('.fp-color-select input');
      checkbox.checked = selected.has(checkbox.value);
      for (const action of card.querySelectorAll('.mandala-links a, .fp-online-actions :is(a,button)')) {
        if (!batch) {
          if (originalLabels.has(action)) {
            action.textContent = originalLabels.get(action);
            originalLabels.delete(action);
            action.removeAttribute('data-color-print-all');
          }
          continue;
        }
        if (/^(?:🖨️?\s*)?(?:Öppna\s*\/\s*)?Skriv ut$/i.test(action.textContent.trim())) {
          originalLabels.set(action, action.textContent);
        }
        if (!originalLabels.has(action)) continue;
        if (action.textContent !== 'Skriv ut alla') action.textContent = 'Skriv ut alla';
        action.setAttribute('data-color-print-all', '');
      }
    }
  }

  function loadPdfRenderer() {
    if (!loader) {
      loader = import('/js/vendor/pdfjs-4.10.38/pdf.min.mjs').then(pdfjs => {
        pdfjs.GlobalWorkerOptions.workerSrc = '/js/vendor/pdfjs-4.10.38/pdf.worker.min.mjs';
        return pdfjs;
      }).catch(error => {
        loader = undefined;
        throw error;
      });
    }
    return loader;
  }

  async function fetchOriginal(source, signal) {
    const response = await fetch(source, { signal });
    if (!response.ok) throw new Error(`Could not load ${source}`);
    return response.blob();
  }

  function createPrintDocument(gallery) {
    const dialog = document.createElement('dialog');
    dialog.className = 'fp-color-print-preview';
    dialog.setAttribute('aria-labelledby', 'fp-color-print-title');
    dialog.innerHTML = `
      <div class="fp-color-print-controls">
        <h2 id="fp-color-print-title">Förhandsgranska ${gallery.title}</h2>
        <p role="status">Förbereder utskriften …</p>
        <button type="button" class="secondary" data-close-preview autofocus>Stäng</button>
        <button type="button" class="primary" data-print-now disabled>Skriv ut</button>
      </div>
      <div class="fp-color-print-pages"></div>`;

    const status = dialog.querySelector('[role="status"]');
    const button = dialog.querySelector('[data-print-now]');
    const pages = dialog.querySelector('.fp-color-print-pages');
    const controller = new AbortController();
    const urls = [];
    function openPrintDialog() {
      try {
        window.print();
      } catch (error) {
        console.error('Could not open the print dialog', error);
        status.textContent = 'Kunde inte öppna utskriften. Försök igen.';
      }
    }

    button.addEventListener('click', openPrintDialog);
    window.addEventListener('beforeprint', () => {
      button.disabled = true;
    }, { signal: controller.signal });
    window.addEventListener('afterprint', () => {
      if (dialog.open && dialog.classList.contains('is-ready')) dialog.close();
    }, { signal: controller.signal });
    dialog.querySelector('[data-close-preview]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
      controller.abort();
      dialog.remove();
      for (const url of urls.splice(0)) URL.revokeObjectURL(url);
    }, { once: true });

    document.body.append(dialog);
    dialog.showModal();
    return {
      pages, urls, signal: controller.signal,
      showError(message) {
        pages.replaceChildren();
        status.textContent = message;
      },
      finish() {
        if (!dialog.open) return;
        const count = pages.childElementCount;
        status.textContent = count === 1 ? '1 sida' : `${count} sidor`;
        dialog.classList.add('is-ready');
        button.disabled = false;
        openPrintDialog();
      }
    };
  }

  async function appendImage(print, pages, source, title) {
    print.signal.throwIfAborted();
    const image = document.createElement('img');
    const cancel = () => image.removeAttribute('src');
    print.signal.addEventListener('abort', cancel, { once: true });
    image.src = source;
    try {
      await image.decode();
    } finally {
      print.signal.removeEventListener('abort', cancel);
    }

    const sheet = document.createElement('div');
    sheet.className = 'fp-color-print-sheet';
    image.alt = title;
    sheet.append(image);
    pages.append(sheet);
  }

  async function appendPdf(print, pages, blob, title) {
    const { getDocument } = await loadPdfRenderer();
    print.signal.throwIfAborted();
    const task = getDocument({
      data: await blob.arrayBuffer(),
      isEvalSupported: false,
      useSystemFonts: true
    });
    try {
      const pdf = await task.promise;
      for (let number = 1; number <= pdf.numPages; number++) {
        print.signal.throwIfAborted();
        const page = await pdf.getPage(number);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: 1800 / Math.max(base.width, base.height) });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        try {
          await page.render({
            canvasContext: canvas.getContext('2d'),
            viewport,
            intent: 'print',
            background: '#fff'
          }).promise;
          const image = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
          if (!image) throw new Error('Could not prepare PDF page');
          const url = URL.createObjectURL(image);
          print.urls.push(url);
          await appendImage(print, pages, url, title);
        } finally {
          canvas.width = canvas.height = 0;
          page.cleanup();
        }
      }
    } finally {
      await task.destroy();
    }
  }

  async function appendMotif(print, motif) {
    const path = new URL(motif.source, location.href).pathname;
    const pages = document.createDocumentFragment();
    if (!/\.pdf$/i.test(path) && motif.source === motif.preview) {
      await appendImage(print, pages, motif.source, motif.title);
      print.pages.append(pages);
      return;
    }

    const firstUrl = print.urls.length;
    try {
      const original = await fetchOriginal(motif.source, print.signal);
      if (original.type === 'application/pdf' || /\.pdf$/i.test(path)) {
        await appendPdf(print, pages, original, motif.title);
      } else {
        const url = URL.createObjectURL(original);
        print.urls.push(url);
        await appendImage(print, pages, url, motif.title);
      }
    } catch (error) {
      for (const url of print.urls.splice(firstUrl)) URL.revokeObjectURL(url);
      print.signal.throwIfAborted();
      if (motif.source === motif.preview) throw error;
      pages.replaceChildren();
      await appendImage(print, pages, motif.preview, motif.title);
    }
    print.pages.append(pages);
  }

  async function printSelection(gallery) {
    if (!gallery.selected.size || Object.values(galleries).some(item => item.busy)) return;
    const motifs = [...gallery.selected.values()];
    gallery.busy = true;
    gallery.notice = '';
    syncControls();
    let print;
    let current;
    try {
      print = createPrintDocument(gallery);
      for (const motif of motifs) {
        current = motif;
        await appendMotif(print, motif);
      }
      print.finish();
    } catch (error) {
      if (print?.signal.aborted) return;
      console.error('Could not print selected pages', error);
      gallery.notice = current
        ? `Kunde inte läsa ”${current.title}”. Avmarkera bilden eller försök igen.`
        : 'Kunde inte öppna utskriften. Försök igen.';
      print?.showError(gallery.notice);
    } finally {
      gallery.busy = false;
      syncControls();
    }
  }

  catalog.addEventListener('change', event => {
    const input = event.target.closest('.fp-color-select input');
    const gallery = input && activeGallery();
    if (!gallery) return;
    const { selected } = gallery;
    if (input.checked) {
      selected.set(input.value, {
        source: input.value, preview: input.dataset.printPreview, title: input.dataset.printTitle
      });
    } else {
      selected.delete(input.value);
    }
    gallery.notice = '';
    syncControls();
  });

  catalog.addEventListener('click', event => {
    const control = event.target.closest('[data-color-clear], [data-color-print], [data-color-print-all]');
    const gallery = control && activeGallery();
    if (!gallery) return;
    if (control.hasAttribute('data-color-clear')) {
      gallery.selected.clear();
      gallery.notice = '';
      syncControls();
      return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
    printSelection(gallery);
  }, true);

  new MutationObserver(syncControls).observe(catalog, { childList: true, subtree: true });
  // Freeze both live layers on white paper. The suggestion is a separate image.
  function openPainting({paint,lines,title}){
   const preview=window.open('','_blank','popup,width=940,height=960');
   if(!preview){
     window.alert('Tillåt popupfönster för Fritidsparken och tryck på Skriv ut igen.');
     return;
   }
   try{
     preview.opener=null;
     const page=preview.document;
     page.documentElement.lang='sv';
     page.title=title+' – Skriv ut';
     const viewport=page.createElement('meta');
     viewport.name='viewport';
     viewport.content='width=device-width, initial-scale=1';
     const style=page.createElement('style');
     const wide=paint.width>paint.height;
     style.textContent=`
       *{box-sizing:border-box}
       body{margin:0;color:#171c40;background:#eef2ff;font:700 16px system-ui,sans-serif}
       header{position:sticky;top:0;padding:12px clamp(10px,3vw,26px);display:flex;align-items:center;gap:10px;background:white;box-shadow:0 2px 12px #242b5012}
       h1{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin:0;font-size:clamp(16px,2.4vw,22px)}
       button{font:inherit;border:0;border-radius:22px;padding:11px 17px;color:inherit;background:#edf0fb;cursor:pointer}
       button:last-child{background:#5627ba;color:white}
       button:hover{filter:brightness(.93)}
       canvas{display:block;margin:18px auto;object-fit:contain;max-width:94%;max-height:calc(100dvh - 106px);background:white;box-shadow:0 5px 25px #0e19541a}
       @page{size:A4 ${wide?'landscape':'portrait'};margin:10mm}
       @media print{
         header{display:none}
         html,body{margin:0;padding:0;background:white;overflow:hidden}
         /* Size against the actual printable rectangle, including Safari's printer margins. */
         canvas{position:fixed;inset:0;margin:0;width:100%;height:100%;max-width:none;max-height:none;box-shadow:none;object-fit:contain;print-color-adjust:exact;-webkit-print-color-adjust:exact}
       }`;
     page.head.append(viewport,style);
     const header=page.createElement('header');
     const heading=page.createElement('h1');
     heading.textContent=title;
     const close=page.createElement('button');
     close.textContent='Stäng';
     close.onclick=()=>preview.close();
     const print=page.createElement('button');
     print.textContent='Skriv ut';
     print.onclick=()=>preview.print();
     header.append(heading,close,print);
     const paper=page.createElement('canvas');
     paper.width=paint.width;
     paper.height=paint.height;
     paper.setAttribute('role','img');
     paper.setAttribute('aria-label',title);
     const ctx=paper.getContext('2d');
     ctx.fillStyle='#fff';
     ctx.fillRect(0,0,paper.width,paper.height);
     ctx.drawImage(paint,0,0);
     ctx.drawImage(lines,0,0);
     page.body.append(header,paper);
     print.focus();
   }catch(error){
     preview.close();
     console.error('Could not prepare painting for print',error);
     window.alert('Det gick inte att förbereda utskriften. Försök igen.');
   }
  }

  window.FPColoringPrint = { checkboxMarkup, toolbarMarkup, openPainting };
})();
