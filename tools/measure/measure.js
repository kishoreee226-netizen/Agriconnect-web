// tools/measure/measure.js
window.gridTapPoints = window.gridTapPoints || [];
window.gpsPoints = window.gpsPoints || [];
window.gpsWatchId = window.gpsWatchId || null;

function notifyMeasureToast(message, type = 'info') {
  if (typeof window.showAgriToast === 'function') {
    window.showAgriToast(message, type);
  } else if (typeof window.showToast === 'function') {
    window.showToast(message, type);
  }
}

function notifyMeasureAlert(title, message, type = 'warning') {
  if (typeof window.showAgriAlert === 'function') {
    window.showAgriAlert(title, message, type);
  } else if (typeof window.showAgriToast === 'function') {
    window.showAgriToast(`${title}: ${message}`, type);
  } else {
    window.alert(`${title}\n\n${message}`);
  }
}

function updateMeasureOutputs(acresNum) {
  const safeAcres = Math.max(0, Number(acresNum) || 0);
  const acresEl = document.getElementById('valAcres');
  const guntasEl = document.getElementById('valGuntas');
  const centsEl = document.getElementById('valCents');

  if (acresEl) acresEl.innerText = safeAcres.toFixed(2);
  if (guntasEl) guntasEl.innerText = (safeAcres * 40).toFixed(1);
  if (centsEl) centsEl.innerText = (safeAcres * 100).toFixed(1);
}

function computeGpsPolygonAcres(coords) {
  if (!Array.isArray(coords) || coords.length < 3) return 0;

  const avgLatRad = (coords.reduce((sum, p) => sum + p.lat, 0) / coords.length) * (Math.PI / 180);
  const metersPerDegLat = 111132.92 - 559.82 * Math.cos(2 * avgLatRad) + 1.175 * Math.cos(4 * avgLatRad);
  const metersPerDegLng = 111412.84 * Math.cos(avgLatRad) - 93.5 * Math.cos(3 * avgLatRad);
  const originLat = coords[0].lat;
  const originLng = coords[0].lng;

  const pts = coords.map(p => ({
    x: (p.lng - originLng) * metersPerDegLng,
    y: (p.lat - originLat) * metersPerDegLat
  }));

  let areaSqM = 0;
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    areaSqM += pts[i].x * pts[j].y - pts[j].x * pts[i].y;
  }
  areaSqM = Math.abs(areaSqM) / 2;
  return areaSqM / 4046.8564224;
}

window.addGridPoint = function(e) {
  const box = document.getElementById('measureCanvasBox');
  if (!box) return;

  const placeholder = document.getElementById('gridPlaceholderText');
  if (placeholder) placeholder.style.display = 'none';

  const rect = box.getBoundingClientRect();
  const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
  const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));

  const dot = document.createElement('div');
  dot.className = 'map-point-dot';
  dot.style.left = (x - 5) + 'px';
  dot.style.top = (y - 5) + 'px';
  box.appendChild(dot);

  window.gridTapPoints.push({ x, y });

  if (window.gridTapPoints.length >= 3) {
    let areaPx = 0;
    for (let i = 0; i < window.gridTapPoints.length; i++) {
      const j = (i + 1) % window.gridTapPoints.length;
      areaPx += window.gridTapPoints[i].x * window.gridTapPoints[j].y;
      areaPx -= window.gridTapPoints[j].x * window.gridTapPoints[i].y;
    }
    areaPx = Math.abs(areaPx) / 2;
    const acres = areaPx / 1200;
    updateMeasureOutputs(acres);
  }
};

window.resetMeasureGrid = function() {
  if (window.gpsWatchId && navigator.geolocation) {
    navigator.geolocation.clearWatch(window.gpsWatchId);
    window.gpsWatchId = null;
  }

  const box = document.getElementById('measureCanvasBox');
  if (box) {
    const dots = box.querySelectorAll('.map-point-dot');
    dots.forEach(d => d.remove());
    const placeholder = document.getElementById('gridPlaceholderText');
    if (placeholder) placeholder.style.display = 'flex';
  }

  window.gridTapPoints = [];
  window.gpsPoints = [];
  updateMeasureOutputs(0);

  const btn = document.getElementById('gpsBtn');
  const status = document.getElementById('gpsStatus');
  if (btn) {
    btn.innerText = 'GPS స్టార్ట్';
    btn.className = 'btn-gps-active';
  }
  if (status) {
    status.innerText = 'కొలత రీసెట్ అయింది.';
  }
  notifyMeasureToast('📐 కొలత రీసెట్ అయింది.', 'info');
};

window.toggleGpsWalk = function() {
  const btn = document.getElementById('gpsBtn');
  const status = document.getElementById('gpsStatus');

  if (window.gpsWatchId !== null) {
    if (navigator.geolocation) {
      navigator.geolocation.clearWatch(window.gpsWatchId);
    }
    window.gpsWatchId = null;
    if (btn) {
      btn.innerText = 'GPS స్టార్ట్';
      btn.className = 'btn-gps-active';
    }
    if (status) {
      status.innerText = `కొలత పూర్తయింది. నమోదు చేసిన పాయింట్లు: ${window.gpsPoints.length}`;
    }
    notifyMeasureToast('📍 GPS రికార్డింగ్ ఆగింది.', 'info');
    return;
  }

  if (!navigator.geolocation) {
    notifyMeasureAlert('GPS అందుబాటులో లేదు', 'మీ మొబైల్‌లో GPS లొకేషన్ సపోర్ట్ లేదు.', 'warning');
    return;
  }

  window.gpsPoints = [];
  if (btn) {
    btn.innerText = 'ఆపు చేయి';
    btn.className = 'btn-gps-stop';
  }
  if (status) {
    status.innerText = 'GPS రికార్డింగ్ నడుస్తోంది... పొలం గట్ల వెంట నడవండి.';
  }

  window.gpsWatchId = navigator.geolocation.watchPosition(
    (pos) => {
      const lat = pos?.coords?.latitude;
      const lng = pos?.coords?.longitude;
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      const prev = window.gpsPoints[window.gpsPoints.length - 1];
      if (prev && Math.abs(prev.lat - lat) < 0.00001 && Math.abs(prev.lng - lng) < 0.00001) {
        return;
      }

      window.gpsPoints.push({ lat, lng });
      if (status) {
        status.innerText = `GPS రికార్డింగ్... పాయింట్లు: ${window.gpsPoints.length}`;
      }
      if (window.gpsPoints.length >= 3) {
        updateMeasureOutputs(computeGpsPolygonAcres(window.gpsPoints));
      }
    },
    (err) => {
      if (window.gpsWatchId !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(window.gpsWatchId);
        window.gpsWatchId = null;
      }
      if (btn) {
        btn.innerText = 'GPS స్టార్ట్';
        btn.className = 'btn-gps-active';
      }
      if (status) {
        status.innerText = 'GPS లొకేషన్ అనుమతి లేదా సిగ్నల్ రాలేదు.';
      }
      notifyMeasureAlert(
        'GPS అనుమతి అవసరం',
        err?.code === 1 ? 'బ్రౌజర్/ఫోన్ సెట్టింగ్స్‌లో లొకేషన్ అనుమతి ఇవ్వండి.' : 'GPS సిగ్నల్ అందుబాటులో లేదు.',
        'warning'
      );
    },
    { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 }
  );
};
