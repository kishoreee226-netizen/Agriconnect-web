// tools/calendar/calendar-loader.js
(async function initCalendarSubModule() {
  if (window.__AGRI_CALENDAR_LOADER_RUNNING__) return;
  window.__AGRI_CALENDAR_LOADER_RUNNING__ = true;

  const dir = 'tools/calendar/';

  try {
    // 1. Load CSS without hardcoded/timestamp ?v= query
    if (!document.getElementById('calendar-style') && !document.querySelector('link[href*="calendar/calendar.css"]')) {
      const link = document.createElement('link');
      link.id = 'calendar-style';
      link.rel = 'stylesheet';
      link.href = `${dir}calendar.css`;
      (document.head || document.documentElement).appendChild(link);
    }

    // 2. Fetch template with SW-friendly no-cache
    const res = await fetch(`${dir}calendar.html`, { cache: 'no-cache' });
    if (res.ok) {
      const htmlText = await res.text();
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = htmlText;

      const cardSlot = document.getElementById('slot-tool-calendar');
      const cardContent = tempDiv.querySelector('.calendar-card-content');
      if (cardSlot && cardContent) {
        cardSlot.innerHTML = '';
        cardSlot.appendChild(cardContent);
      }

      const modalSlot = document.getElementById('view-calendar');
      const panelContent = tempDiv.querySelector('.calendar-modal-panel');
      if (modalSlot && panelContent) {
        modalSlot.innerHTML = '';
        modalSlot.appendChild(panelContent);
      }
    }

    // 3. Load calendar.js once
    if (!document.getElementById('calendar-script')) {
      const script = document.createElement('script');
      script.id = 'calendar-script';
      script.src = `${dir}calendar.js`;
      script.onload = () => {
        const modal = document.getElementById('agriToolModal');
        const panel = document.getElementById('view-calendar');
        if (modal && panel && modal.style.display === 'flex' && panel.style.display !== 'none' && typeof window.updateCalendarDate === 'function') {
          window.updateCalendarDate(false);
        }
      };
      (document.body || document.documentElement).appendChild(script);
    }
  } catch (err) {
    console.error('Calendar tool component load failed:', err);
  } finally {
    window.__AGRI_CALENDAR_LOADER_RUNNING__ = false;
  }
})();
