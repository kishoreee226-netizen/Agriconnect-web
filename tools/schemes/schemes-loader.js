// tools/schemes/schemes-loader.js
(async function initSchemesSubModule() {
  if (window.__AGRI_SCHEMES_LOADER_RUNNING__) return;
  window.__AGRI_SCHEMES_LOADER_RUNNING__ = true;

  const dir = 'tools/schemes/';

  try {
    // 1. Load CSS without hardcoded/timestamp ?v= query
    if (!document.getElementById('schemes-style') && !document.querySelector('link[href*="schemes/schemes.css"]')) {
      const link = document.createElement('link');
      link.id = 'schemes-style';
      link.rel = 'stylesheet';
      link.href = `${dir}schemes.css`;
      (document.head || document.documentElement).appendChild(link);
    }

    // 2. Fetch template with SW-friendly no-cache
    const res = await fetch(`${dir}schemes.html`, { cache: 'no-cache' });
    if (res.ok) {
      const htmlText = await res.text();
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = htmlText;

      const cardSlot = document.getElementById('slot-tool-schemes');
      const cardContent = tempDiv.querySelector('.schemes-card-content');
      if (cardSlot && cardContent) {
        cardSlot.innerHTML = '';
        cardSlot.appendChild(cardContent);
      }

      const modalSlot = document.getElementById('view-schemes');
      const panelContent = tempDiv.querySelector('.schemes-modal-panel');
      if (modalSlot && panelContent) {
        modalSlot.innerHTML = '';
        modalSlot.appendChild(panelContent);
      }
    }

    // 3. Load schemes.js once
    if (!document.getElementById('schemes-script')) {
      const script = document.createElement('script');
      script.id = 'schemes-script';
      script.src = `${dir}schemes.js`;
      script.onload = () => {
        if (typeof window.initSchemesTool === 'function') {
          window.initSchemesTool();
        }
      };
      (document.body || document.documentElement).appendChild(script);
    }
  } catch (err) {
    console.error('Schemes tool component load failed:', err);
  } finally {
    window.__AGRI_SCHEMES_LOADER_RUNNING__ = false;
  }
})();
