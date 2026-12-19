// tools/market/market-loader.js
(async function initMarketSubModule() {
  if (window.__AGRI_MARKET_LOADER_RUNNING__) return;
  window.__AGRI_MARKET_LOADER_RUNNING__ = true;

  const dir = 'tools/market/';

  try {
    // 1. Load CSS without hardcoded/timestamp ?v= query
    if (!document.getElementById('market-style') && !document.querySelector('link[href*="market/market.css"]')) {
      const link = document.createElement('link');
      link.id = 'market-style';
      link.rel = 'stylesheet';
      link.href = `${dir}market.css`;
      (document.head || document.documentElement).appendChild(link);
    }

    // 2. Fetch template with SW-friendly no-cache
    const res = await fetch(`${dir}market.html`, { cache: 'no-cache' });
    if (res.ok) {
      const htmlText = await res.text();
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = htmlText;

      const cardSlot = document.getElementById('slot-tool-market');
      const cardContent = tempDiv.querySelector('.market-card-content');
      if (cardSlot && cardContent) {
        cardSlot.innerHTML = '';
        cardSlot.appendChild(cardContent);
      }

      const modalSlot = document.getElementById('view-market');
      const panelContent = tempDiv.querySelector('.market-modal-panel');
      if (modalSlot && panelContent) {
        modalSlot.innerHTML = '';
        modalSlot.appendChild(panelContent);
      }
    }

    // 3. Load market.js once
    if (!document.getElementById('market-script')) {
      const script = document.createElement('script');
      script.id = 'market-script';
      script.src = `${dir}market.js`;
      script.onload = () => {
        const modal = document.getElementById('agriToolModal');
        const panel = document.getElementById('view-market');
        if (modal && panel && modal.style.display === 'flex' && panel.style.display !== 'none' && typeof window.updateLiveMandiRates === 'function') {
          window.updateLiveMandiRates(false);
        }
      };
      (document.body || document.documentElement).appendChild(script);
    }
  } catch (err) {
    console.error('Market tool component load failed:', err);
  } finally {
    window.__AGRI_MARKET_LOADER_RUNNING__ = false;
  }
})();
