// tools/diary/diary-loader.js
(async function initDiarySubModule() {
  if (window.__AGRI_DIARY_LOADER_RUNNING__) return;
  window.__AGRI_DIARY_LOADER_RUNNING__ = true;

  const dir = 'tools/diary/';

  try {
    // 1. Load CSS without hardcoded/timestamp ?v= query
    if (!document.getElementById('diary-style') && !document.querySelector('link[href*="diary/diary.css"]')) {
      const link = document.createElement('link');
      link.id = 'diary-style';
      link.rel = 'stylesheet';
      link.href = `${dir}diary.css`;
      (document.head || document.documentElement).appendChild(link);
    }

    // 2. Fetch template with SW-friendly no-cache
    const res = await fetch(`${dir}diary.html`, { cache: 'no-cache' });
    if (res.ok) {
      const htmlText = await res.text();
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = htmlText;

      const cardSlot = document.getElementById('slot-tool-diary');
      const cardContent = tempDiv.querySelector('.diary-card-content');
      if (cardSlot && cardContent) {
        cardSlot.innerHTML = '';
        cardSlot.appendChild(cardContent);
      }

      const modalSlot = document.getElementById('view-diary');
      const panelContent = tempDiv.querySelector('.diary-modal-panel');
      if (modalSlot && panelContent) {
        modalSlot.innerHTML = '';
        modalSlot.appendChild(panelContent);
      }
    }

    // 3. Load diary.js once
    if (!document.getElementById('diary-script')) {
      const script = document.createElement('script');
      script.id = 'diary-script';
      script.src = `${dir}diary.js`;
      script.onload = () => {
        const modal = document.getElementById('agriToolModal');
        const panel = document.getElementById('view-diary');
        if (modal && panel && modal.style.display === 'flex' && panel.style.display !== 'none' && typeof window.refreshDiaryUI === 'function') {
          window.refreshDiaryUI();
        }
      };
      (document.body || document.documentElement).appendChild(script);
    }
  } catch (err) {
    console.error('Diary tool component load failed:', err);
  } finally {
    window.__AGRI_DIARY_LOADER_RUNNING__ = false;
  }
})();
