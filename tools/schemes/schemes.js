// tools/schemes/schemes.js
let schemesUnsubscribe = null;

const fallbackSchemes = [
  {
    title: "రైతు భరోసా (తెలంగాణ)",
    badge: "ఆర్థిక సాయం",
    desc: "ఎకరానికి ₹7,500 చొప్పున ఏడాదికి రెండు విడతల్లో ₹15,000 పంట పెట్టుబడి సాయం.",
    docReq: "పట్టాదారు పాస్ బుక్, ఆధార్ కార్డు, బ్యాంక్ ఖాతా",
    status: "త్వరలో నిధుల విడుదల"
  },
  {
    title: "TSMIP మైక్రో ఇరిగేషన్ (డ్రిప్ & స్ప్రింక్లర్)",
    badge: "90% - 100% రాయితీ",
    desc: "చిన్న/సన్నకారు రైతులకు 90%, SC/ST రైతులకు 100% సబ్సిడీతో డ్రిప్ యూనిట్లు.",
    docReq: "పాస్ బుక్ జిరాక్స్, ఆధార్, విద్యుత్ సర్వీస్ నంబర్",
    status: "దరఖాస్తులు స్వీకరణ"
  },
  {
    title: "పీఎం కుసుమ్ (PM-KUSUM) సోలార్ పంపులు",
    badge: "సోలార్ పవర్",
    desc: "కరెంట్ కనెక్షన్ లేని వ్యవసాయ బోర్లకు 60% సబ్సిడీతో సోలార్ పంపింగ్ వ్యవస్థలు.",
    docReq: "భూమి రికార్డులు, బోర్ వెల్ ధ్రువీకరణ",
    status: "యాక్టివ్ పోర్టల్"
  }
];

function escapeSchemeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function notifySchemesToast(message, type = 'info') {
  if (typeof window.showAgriToast === 'function') {
    window.showAgriToast(message, type);
  } else if (typeof window.showToast === 'function') {
    window.showToast(message, type);
  }
}

window.initSchemesTool = function() {
  window.listenToRealtimeSchemes();
  window.calcSubsidyEstimate();
};

window.switchSchemesSubTab = function(tab) {
  const alertsPane = document.getElementById('subtab-schemes-alerts');
  const calcPane = document.getElementById('subtab-schemes-calc');
  const tabs = document.querySelectorAll('#view-schemes .hub-tabs .hub-tab');

  if (tab === 'alerts') {
    if (alertsPane) alertsPane.style.display = 'block';
    if (calcPane) calcPane.style.display = 'none';
    tabs[0]?.classList.add('active');
    tabs[0]?.setAttribute('aria-selected', 'true');
    tabs[1]?.classList.remove('active');
    tabs[1]?.setAttribute('aria-selected', 'false');
  } else {
    if (alertsPane) alertsPane.style.display = 'none';
    if (calcPane) calcPane.style.display = 'block';
    tabs[0]?.classList.remove('active');
    tabs[0]?.setAttribute('aria-selected', 'false');
    tabs[1]?.classList.add('active');
    tabs[1]?.setAttribute('aria-selected', 'true');
    window.calcSubsidyEstimate();
  }
};

window.listenToRealtimeSchemes = function() {
  const container = document.getElementById('schemesListContainer');
  if (!container) return;

  if (typeof schemesUnsubscribe === 'function') {
    try { schemesUnsubscribe(); } catch (_) {}
    schemesUnsubscribe = null;
  }

  if (window.db && typeof window.db.collection === 'function') {
    try {
      schemesUnsubscribe = window.db.collection('govt_schemes')
        .orderBy('timestamp', 'desc')
        .onSnapshot(snapshot => {
          if (!snapshot.empty) {
            const liveList = [];
            snapshot.forEach(doc => liveList.push(doc.data() || {}));
            renderSchemesCards(liveList, true);
          } else {
            renderSchemesCards(fallbackSchemes, false);
          }
        }, err => {
          console.warn('AgriDB schemes live stream offline, showing verified guidelines:', err);
          renderSchemesCards(fallbackSchemes, false);
        });
    } catch (err) {
      console.warn('AgriDB schemes listener failed:', err);
      renderSchemesCards(fallbackSchemes, false);
    }
  } else {
    renderSchemesCards(fallbackSchemes, false);
  }
};

function renderSchemesCards(list, isLive = false) {
  const container = document.getElementById('schemesListContainer');
  if (!container) return;
  container.innerHTML = '';

  const safeList = Array.isArray(list) && list.length > 0 ? list : fallbackSchemes;

  safeList.forEach(item => {
    const card = document.createElement('div');
    card.className = 'demo-card-item mb-8';

    const title = escapeSchemeHtml(item.title || 'ప్రభుత్వ పథకం');
    const badge = escapeSchemeHtml(item.badge || 'పథకం');
    const desc = escapeSchemeHtml(item.desc || '');
    const docReq = escapeSchemeHtml(item.docReq || 'ఆధార్, పట్టాదారు పాస్ బుక్');
    const statusText = escapeSchemeHtml(item.status || (isLive ? 'యాక్టివ్' : 'మార్గదర్శకం / ఆఫ్‌లైన్'));

    card.innerHTML = `
      <div class="scheme-card-header">
        <b class="scheme-card-title">${title}</b>
        <span class="badge-tag badge-purple">${badge}</span>
      </div>
      <div class="scheme-desc-text">${desc}</div>
      <div class="card-location-text">📄 కావలసినవి: <b>${docReq}</b></div>
      <div class="scheme-status-lbl">స్థితి: ${statusText}</div>
    `;
    container.appendChild(card);
  });
}

window.calcSubsidyEstimate = function() {
  const cat = document.getElementById('subFarmerCat')?.value || 'small';
  const equip = document.getElementById('subEquipType')?.value || 'drip';
  const rawAcres = parseFloat(document.getElementById('subAcres')?.value);
  const acres = Number.isFinite(rawAcres) && rawAcres > 0 ? rawAcres : 0;

  let unitCost = 55000;
  if (equip === 'sprinkler') unitCost = 25000;
  else if (equip === 'tarpaulin') unitCost = 3500;
  else if (equip === 'rotavator') unitCost = 110000;

  const totalCost = unitCost * acres;
  let subsidyRate = 0.90;

  if (cat === 'sc_st') {
    subsidyRate = (equip === 'drip' || equip === 'sprinkler') ? 1.0 : 0.90;
  } else if (cat === 'general') {
    subsidyRate = 0.80;
  }

  const govtShare = totalCost * subsidyRate;
  const farmerShare = Math.max(0, totalCost - govtShare);

  const totalEl = document.getElementById('subTotalCost');
  const govtEl = document.getElementById('subGovtShare');
  const farmerEl = document.getElementById('subFarmerShare');
  const badgeEl = document.getElementById('subPercentBadge');

  if (totalEl) totalEl.innerText = `₹${Math.round(totalCost).toLocaleString('en-IN')}`;
  if (govtEl) govtEl.innerText = `₹${Math.round(govtShare).toLocaleString('en-IN')}`;
  if (farmerEl) farmerEl.innerText = `₹${Math.round(farmerShare).toLocaleString('en-IN')}`;

  if (badgeEl) {
    const pct = Math.round(subsidyRate * 100);
    badgeEl.textContent = '';
    const b1 = document.createElement('b');
    b1.textContent = `${pct}%`;
    const b2 = document.createElement('b');
    b2.textContent = `${100 - pct}%`;
    badgeEl.append('ప్రభుత్వ సబ్సిడీ: ', b1, ' | రైతు వాటా: ', b2);
  }

  if (acres === 0 && document.getElementById('subAcres')?.value) {
    notifySchemesToast('సరైన ఎకరాల సంఖ్య నమోదు చేయండి.', 'warning');
  }
};
