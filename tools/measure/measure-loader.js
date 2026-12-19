// tools/measure/measure-loader.js
(async function initMeasureSubModule() {
  if (window.__AGRI_MEASURE_LOADER_RUNNING__) return;
  window.__AGRI_MEASURE_LOADER_RUNNING__ = true;

  const dir = 'tools/measure/';

  try {
    // 1. Load CSS without hardcoded/timestamp ?v= query
    if (!document.getElementById('measure-style') && !document.querySelector('link[href*="measure/measure.css"]')) {
      const link = document.createElement('link');
      link.id = 'measure-style';
      link.rel = 'stylesheet';
      link.href = `${dir}measure.css`;
      (document.head || document.documentElement).appendChild(link);
    }

    // 2. Fetch template with SW-friendly no-cache
    const res = await fetch(`${dir}measure.html`, { cache: 'no-cache' });
    if (res.ok) {
      const htmlText = await res.text();
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = htmlText;

      const cardSlot = document.getElementById('slot-tool-measure');
      const cardContent = tempDiv.querySelector('.measure-card-content');
      if (cardSlot && cardContent) {
        cardSlot.innerHTML = '';
        cardSlot.appendChild(cardContent);
      }

      const modalSlot = document.getElementById('view-measure');
      const panelContent = tempDiv.querySelector('.measure-modal-panel');
      if (modalSlot && panelContent) {
        modalSlot.innerHTML = '';
        modalSlot.appendChild(panelContent);
      }
    }

    // 3. Load measure.js once
    if (!document.getElementById('measure-script')) {
      const script = document.createElement('script');
      script.id = 'measure-script';
      script.src = `${dir}measure.js`;
      script.onload = () => {
        if (!window.__AGRI_MEASURE_CLOSE_HOOK__) {
          window.__AGRI_MEASURE_CLOSE_HOOK__ = true;
          document.addEventListener('visibilitychange', () => {
            if (document.hidden && window.gpsWatchId && navigator.geolocation) {
              navigator.geolocation.clearWatch(window.gpsWatchId);
              window.gpsWatchId = null;
            }
          });
        }
      };
      (document.body || document.documentElement).appendChild(script);
    }
  } catch (err) {
    console.error('Measure tool component load failed:', err);
  } finally {
    window.__AGRI_MEASURE_LOADER_RUNNING__ = false;
  }
})();
