// tools/fertilizer/fertilizer-loader.js
(async function initFertilizerSubModule() {
  if (window.__AGRI_FERTILIZER_LOADER_RUNNING__) return;
  window.__AGRI_FERTILIZER_LOADER_RUNNING__ = true;

  const dir = 'tools/fertilizer/';

  try {
    // 1. Load CSS without hardcoded/timestamp ?v= query
    if (!document.getElementById('fertilizer-style') && !document.querySelector('link[href*="fertilizer/fertilizer.css"]')) {
      const link = document.createElement('link');
      link.id = 'fertilizer-style';
      link.rel = 'stylesheet';
      link.href = `${dir}fertilizer.css`;
      (document.head || document.documentElement).appendChild(link);
    }

    // 2. Fetch template with SW-friendly no-cache
    const res = await fetch(`${dir}fertilizer.html`, { cache: 'no-cache' });
    if (res.ok) {
      const htmlText = await res.text();
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = htmlText;

      const cardSlot = document.getElementById('slot-tool-fertilizer');
      const cardContent = tempDiv.querySelector('.fertilizer-card-content');
      if (cardSlot && cardContent) {
        cardSlot.innerHTML = '';
        cardSlot.appendChild(cardContent);
      }

      const modalSlot = document.getElementById('view-fertilizer');
      const panelContent = tempDiv.querySelector('.fertilizer-modal-panel');
      if (modalSlot && panelContent) {
        modalSlot.innerHTML = '';
        modalSlot.appendChild(panelContent);
      }
    }

    // 3. Load fertilizer.js once
    if (!document.getElementById('fertilizer-script')) {
      const script = document.createElement('script');
      script.id = 'fertilizer-script';
      script.src = `${dir}fertilizer.js`;
      script.onload = () => {
        const modal = document.getElementById('agriToolModal');
        const panel = document.getElementById('view-fertilizer');
        if (modal && panel && modal.style.display === 'flex' && panel.style.display !== 'none' && typeof window.runFertilizerCalc === 'function') {
          window.runFertilizerCalc();
        }
      };
      (document.body || document.documentElement).appendChild(script);
    }
  } catch (err) {
    console.error('Fertilizer tool component load failed:', err);
  } finally {
    window.__AGRI_FERTILIZER_LOADER_RUNNING__ = false;
  }
})();
