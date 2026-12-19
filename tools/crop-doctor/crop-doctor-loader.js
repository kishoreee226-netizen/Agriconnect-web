// tools/crop-doctor/crop-doctor-loader.js
(async function initCropDoctorSubModule() {
  if (window.__AGRI_CROP_DOCTOR_LOADER_RUNNING__) return;
  window.__AGRI_CROP_DOCTOR_LOADER_RUNNING__ = true;

  const dir = 'tools/crop-doctor/';

  try {
    // 1. Load CSS without hardcoded/timestamp ?v= query
    if (!document.getElementById('crop-doctor-style') && !document.querySelector('link[href*="crop-doctor/crop-doctor.css"]')) {
      const link = document.createElement('link');
      link.id = 'crop-doctor-style';
      link.rel = 'stylesheet';
      link.href = `${dir}crop-doctor.css`;
      (document.head || document.documentElement).appendChild(link);
    }

    // 2. Fetch template with SW-friendly no-cache
    const res = await fetch(`${dir}crop-doctor.html`, { cache: 'no-cache' });
    if (res.ok) {
      const htmlText = await res.text();
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = htmlText;

      const cardSlot = document.getElementById('slot-tool-crop-doctor');
      const cardContent = tempDiv.querySelector('.crop-doctor-card-content');
      if (cardSlot && cardContent) {
        cardSlot.innerHTML = '';
        cardSlot.appendChild(cardContent);
      }

      const modalSlot =
        document.getElementById('view-crop-doctor') ||
        document.getElementById('view-crop_doctor');
      const panelContent = tempDiv.querySelector('.crop-doctor-modal-panel');
      if (modalSlot && panelContent) {
        modalSlot.innerHTML = '';
        modalSlot.appendChild(panelContent);
      }
    }

    // 3. Load crop-doctor.js once
    if (!document.getElementById('crop-doctor-script')) {
      const script = document.createElement('script');
      script.id = 'crop-doctor-script';
      script.src = `${dir}crop-doctor.js`;
      (document.body || document.documentElement).appendChild(script);
    }
  } catch (err) {
    console.error('Crop Doctor tool component load failed:', err);
  } finally {
    window.__AGRI_CROP_DOCTOR_LOADER_RUNNING__ = false;
  }
})();
