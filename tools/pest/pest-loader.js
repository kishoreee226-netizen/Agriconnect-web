// tools/pest/pest-loader.js
(async function initPestSubModule() {
  if (window.__AGRI_PEST_LOADER_RUNNING__) return;
  window.__AGRI_PEST_LOADER_RUNNING__ = true;

  const dir = 'tools/pest/';

  try {
    // 1. Load CSS without hardcoded/timestamp ?v= query
    if (!document.getElementById('pest-style') && !document.querySelector('link[href*="pest/pest.css"]')) {
      const link = document.createElement('link');
      link.id = 'pest-style';
      link.rel = 'stylesheet';
      link.href = `${dir}pest.css`;
      (document.head || document.documentElement).appendChild(link);
    }

    // 2. Fetch template with SW-friendly no-cache
    const res = await fetch(`${dir}pest.html`, { cache: 'no-cache' });
    if (res.ok) {
      const htmlText = await res.text();
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = htmlText;

      const cardSlot = document.getElementById('slot-tool-pest');
      const cardContent = tempDiv.querySelector('.pest-card-content');
      if (cardSlot && cardContent) {
        cardSlot.innerHTML = '';
        cardSlot.appendChild(cardContent);
      }

      const modalSlot = document.getElementById('view-pest');
      const panelContent = tempDiv.querySelector('.pest-modal-panel');
      if (modalSlot && panelContent) {
        modalSlot.innerHTML = '';
        modalSlot.appendChild(panelContent);
      }
    }

    // 3. Load pest.js once
    if (!document.getElementById('pest-script')) {
      const script = document.createElement('script');
      script.id = 'pest-script';
      script.src = `${dir}pest.js`;
      script.onload = () => {
        const select = document.getElementById('pestCropSelect');
        const cardsList = document.getElementById('pestCardsList');
        if (cardsList && cardsList.children.length === 0 && typeof window.filterPestDetails === 'function') {
          window.filterPestDetails(select?.value || 'chilli', false);
        }
      };
      (document.body || document.documentElement).appendChild(script);
    }
  } catch (err) {
    console.error('Pest tool component load failed:', err);
  } finally {
    window.__AGRI_PEST_LOADER_RUNNING__ = false;
  }
})();
