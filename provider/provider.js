// provider/provider.js - 100% Pure Architecture & Real-Time Sync Controller (With Hyperlocal 5km Geo Filter + Farmer Pill Tab Filters + Spot Transactions)

function agriProviderToast(message, type = "info") {
  if (typeof window.showAgriToast === "function") {
    window.showAgriToast(message, type);
  }
}

function agriProviderAlert(message, title = "AgriConnect", variant = null) {
  if (typeof window.showAgriAlert === "function") {
    window.showAgriAlert(message, title, variant);
    return;
  }
  agriProviderToast(message, variant === "error" ? "error" : "info");
}

async function agriProviderConfirm(message, variant = "warning") {
  if (typeof window.showAgriConfirm === "function") {
    return await window.showAgriConfirm(message, variant);
  }
  return confirm(message);
}

window.AgriGeo = window.AgriGeo || {
  DEFAULT_RADIUS_KM: 5,
  getDistanceKm(lat1, lng1, lat2, lng2) {
    const a1 = Number(lat1), o1 = Number(lng1), a2 = Number(lat2), o2 = Number(lng2);
    if (![a1, o1, a2, o2].every(Number.isFinite)) return null;
    const R = 6371;
    const dLat = (a2 - a1) * Math.PI / 180;
    const dLng = (o2 - o1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(a1 * Math.PI / 180) * Math.cos(a2 * Math.PI / 180) *
              Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  },
  captureCoords(callback) {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        if (window.AppState?.userProfile) {
          window.AppState.userProfile.lat = coords.lat;
          window.AppState.userProfile.lng = coords.lng;
          try {
            localStorage.setItem("agri_user_profile", JSON.stringify(window.AppState.userProfile));
          } catch (e) {}
        }
        if (typeof callback === "function") callback(coords);
      },
      () => {},
      { enableHighAccuracy: true, timeout: 7000, maximumAge: 300000 }
    );
  },
  matchesHyperlocal(item, userLoc, maxKm = 5) {
    const limitKm = Number(item?.radiusKm || maxKm || 5);
    const dist = this.getDistanceKm(item?.lat, item?.lng, userLoc?.lat, userLoc?.lng);
    if (dist !== null) {
      return { matched: dist <= limitKm, distanceKm: Number(dist.toFixed(1)) };
    }
    const itemV = String(item?.village || item?.location || item?.loc || "").trim().toLowerCase();
    const userV = String(userLoc?.village || "").trim().toLowerCase();
    if (!itemV || !userV || itemV === "స్థానిక పరిధి" || itemV === "స్థానిక ప్రాంతం") {
      return { matched: true, distanceKm: null };
    }
    const isSameVillage = itemV.includes(userV) || userV.includes(itemV);
    return { matched: isSameVillage, distanceKm: null };
  }
};

function safeStorageGet(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw !== null ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

function safeStorageSet(key, value) {
  try {
    localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
  } catch (e) {}
}

let selectedProviderType = 'equipment';

let providerLiveSpotAlerts = safeStorageGet("agri_spot_alerts", []);
if (!Array.isArray(providerLiveSpotAlerts)) providerLiveSpotAlerts = [];
let isProviderSpotListenerActive = false;

let rejectedProviderSpotIds = safeStorageGet("agri_provider_rejected_spots", []);
if (!Array.isArray(rejectedProviderSpotIds)) rejectedProviderSpotIds = [];

function initProviderSpotAlertsListener() {
  if (isProviderSpotListenerActive || !window.db) return;
  isProviderSpotListenerActive = true;

  window.db.collection("spot_alerts").onSnapshot(snapshot => {
    const list = [];
    snapshot.forEach(doc => {
      const d = doc.data() || {};
      list.push({ ...d, id: d.id || doc.id, docId: doc.id });
    });
    providerLiveSpotAlerts = list;
    safeStorageSet("agri_spot_alerts", list);

    const dashBox = document.getElementById("provider-dash-card-box");
    if (dashBox && document.getElementById("provider-spot-alerts-container")) {
      renderProviderSpotAlerts(selectedProviderType);
    }
  }, err => console.warn("Provider spot alerts sync notice:", err));
}

function isSpotHiddenForProvider(spot, myPhone) {
  if (!spot || spot.status !== "URGENT_BROADCAST") return true;
  const key = spot.docId || spot.id;
  if (rejectedProviderSpotIds.includes(key) || rejectedProviderSpotIds.includes(spot.id)) return true;
  if (myPhone && Array.isArray(spot.rejectedBy) && spot.rejectedBy.includes(String(myPhone))) {
    return true;
  }
  return false;
}

window.rejectProviderSpotAlert = async function(spotId) {
  if (!spotId) return;
  if (!rejectedProviderSpotIds.includes(spotId)) {
    rejectedProviderSpotIds.push(spotId);
    safeStorageSet("agri_provider_rejected_spots", rejectedProviderSpotIds);
  }

  const myPhone = String(window.AppState?.userProfile?.phone || "").trim();
  if (window.db && myPhone && window.firebase?.firestore?.FieldValue) {
    try {
      await window.db.collection("spot_alerts").doc(String(spotId)).update({
        rejectedBy: window.firebase.firestore.FieldValue.arrayUnion(myPhone)
      });
    } catch (err) {
      console.warn("Provider spot reject cloud sync notice:", err);
    }
  }

  renderProviderSpotAlerts(selectedProviderType);
  agriProviderToast("🚫 స్పాట్ అలర్ట్ తిరస్కరించబడింది.", "info");
};

window.acceptProviderSpotAlert = async function(spot, currentPType) {
  if (!spot) return;
  const spotId = spot.docId || spot.id;
  const myProf = window.AppState?.userProfile || {};
  const myPhone = String(myProf.phone || "").trim();

  if (window.db && spotId) {
    const ref = window.db.collection("spot_alerts").doc(String(spotId));
    try {
      const outcome = await window.db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists) return "NOT_FOUND";
        const data = snap.data() || {};
        if (data.status !== "URGENT_BROADCAST") return "ALREADY_BOOKED";

        tx.update(ref, {
          status: "ACCEPTED",
          acceptedBy: myProf.name || "యజమాని",
          acceptedByPhone: myPhone || "PROVIDER_USER",
          acceptedAt: Date.now()
        });
        return "OK";
      });

      if (outcome === "ALREADY_BOOKED") {
        agriProviderAlert("ఈ అత్యవసర ఆర్డర్‌ను ఇప్పటికే వేరే ప్రొవైడర్ స్వీకరించారు!", "AgriConnect", "warning");
        providerLiveSpotAlerts = providerLiveSpotAlerts.map(x =>
          (x.docId || x.id) === spotId ? { ...x, status: "ACCEPTED" } : x
        );
        safeStorageSet("agri_spot_alerts", providerLiveSpotAlerts);
        renderProviderSpotAlerts(currentPType || selectedProviderType);
        return;
      }
    } catch (err) {
      console.warn("Provider spot transaction error:", err);
    }
  }

  providerLiveSpotAlerts = providerLiveSpotAlerts.map(x =>
    (x.docId || x.id) === spotId ? { ...x, status: "ACCEPTED", acceptedByPhone: myPhone } : x
  );
  safeStorageSet("agri_spot_alerts", providerLiveSpotAlerts);
  agriProviderToast(`🎉 రైతు ${spot.farmerName} అత్యవసర ఆర్డర్ ఖరారైంది!`, "success");
  renderProviderSpotAlerts(currentPType || selectedProviderType);
};

// 1. Landing Card Render (Guest View)
window.renderProviderLandingCard = function() {
  const mount = document.getElementById("provider-hub-container") || document.getElementById("provider-container");
  const tpl = document.getElementById("provider-landing-template");
  if (!mount || !tpl) return;

  mount.replaceChildren(tpl.content.cloneNode(true));
  mount.classList.remove("is-hidden");
};
window.injectProviderLandingCard = window.renderProviderLandingCard;

// 2. Main Dashboard View Renderer
window.renderProviderDashboardView = function(container, type) {
  const mount = container || document.getElementById("provider-hub-container") || document.getElementById("provider-container");
  const tpl = document.getElementById("provider-dashboard-template");
  if (!mount || !tpl) return;

  if (window.db && !isProviderSpotListenerActive) {
    initProviderSpotAlertsListener();
  }

  mount.replaceChildren(tpl.content.cloneNode(true));

  const pType = type || window.AppState?.providerType || window.AppState?.userProfile?.providerType || 'equipment';
  selectedProviderType = pType;

  const titles = {
    equipment: { name: '🚜 పరికరాల నిర్వహణ డ్యాష్‌బోర్డ్', theme: 'theme-equipment', desc: 'మీ ట్రాక్టర్లు, హార్వెస్టర్లు మొదలైన పరికరాలను జోడించండి' },
    transport: { name: '🚚 రవాణా వాహనాల డ్యాష్‌బోర్డ్', theme: 'theme-transport', desc: 'మీ రవాణా వాహనాలు, ట్రాలీలు, ఆటోలను అద్దెకు చేర్చండి' },
    seeds: { name: '🌱 విత్తనాలు & ఎరువుల డీలర్ డ్యాష్‌బోర్డ్', theme: 'theme-seeds', desc: 'మీ వద్ద ఉన్న స్టాక్ మరియు ధరల వివరాలను నమోదు చేయండి' }
  };
  const conf = titles[pType] || titles.equipment;

  const cardBox = document.getElementById("provider-dash-card-box");
  if (cardBox) {
    cardBox.classList.remove('theme-equipment', 'theme-transport', 'theme-seeds');
    cardBox.classList.add(conf.theme);
  }

  const tEl = document.getElementById("p-dash-title");
  const dEl = document.getElementById("p-dash-desc");
  if (tEl) tEl.textContent = conf.name;
  if (dEl) dEl.textContent = conf.desc;

  window.AgriGeo.captureCoords(() => {
    renderProviderSpotAlerts(pType);
  });

  renderProviderSpotAlerts(pType);
  window.renderProviderItemsList(pType);
  window.renderIncomingBookingsForProvider('provider-incoming-requests');
};

window.switchProviderCategory = function(type) {
  selectedProviderType = type || 'equipment';
  if (!window.AppState) window.AppState = {};
  window.AppState.providerType = selectedProviderType;

  if (window.AppState.userProfile) {
    window.AppState.userProfile.providerType = selectedProviderType;
    safeStorageSet("agri_user_profile", window.AppState.userProfile);
  }

  window.renderProviderDashboardView(null, selectedProviderType);
};

// ⚡ రైతు పంపిన అత్యవసర స్పాట్ బుకింగ్‌లు (5km Hyperlocal Filter + Transaction Accept + Individual Reject)
function renderProviderSpotAlerts(currentPType) {
  const wrapper = document.getElementById("provider-spot-alerts-container");
  const spotTpl = document.getElementById("provider-spot-card-template");
  if (!wrapper || !spotTpl) return;

  const sourceAlerts = (Array.isArray(providerLiveSpotAlerts) && providerLiveSpotAlerts.length > 0)
    ? providerLiveSpotAlerts
    : safeStorageGet("agri_spot_alerts", []);

  const myLoc = window.AppState?.userProfile || {};
  const myPhone = String(myLoc.phone || "").trim();
  const activeType = currentPType || selectedProviderType || 'equipment';
  const targetRole = activeType === 'transport' ? 'TRANSPORT' : 'TRACTOR';

  const matchingSpots = (Array.isArray(sourceAlerts) ? sourceAlerts : [])
    .map(a => {
      const geo = window.AgriGeo.matchesHyperlocal(a, myLoc, 5);
      return { ...a, _distanceKm: geo.distanceKm, _matched: geo.matched };
    })
    .filter(a => a.roleTarget === targetRole && !isSpotHiddenForProvider(a, myPhone) && a._matched);

  if (matchingSpots.length === 0) {
    wrapper.classList.add("is-hidden");
    wrapper.replaceChildren();
    return;
  }

  wrapper.classList.remove("is-hidden");
  wrapper.replaceChildren();

  matchingSpots.forEach(spot => {
    const card = spotTpl.content.cloneNode(true);
    const spotKey = spot.docId || spot.id;
    const distTxt = spot._distanceKm !== null ? ` • ${spot._distanceKm} km` : "";
    const timeTxt = spot.createdAt || spot.createdAtText || "ఇప్పుడే";

    card.querySelector(".provider-spot-title").textContent = `⚡ అత్యవసర అవసరం: ${spot.quantity}`;
    card.querySelector(".provider-spot-farmer").textContent = `రైతు: ${spot.farmerName} (${spot.location}${distTxt}) | సమయం: ${timeTxt}`;
    card.querySelector(".provider-spot-wage").textContent = `₹${spot.wage}`;

    const acceptBtn = card.querySelector(".btn-spot-accept-provider");
    if (acceptBtn) {
      acceptBtn.onclick = () => window.acceptProviderSpotAlert(spot, activeType);
    }

    const actionsEl = card.querySelector(".provider-spot-actions");
    let rejectBtn = card.querySelector(".btn-spot-reject-provider");
    if (!rejectBtn && actionsEl) {
      rejectBtn = document.createElement("button");
      rejectBtn.type = "button";
      rejectBtn.className = "btn-spot-reject-provider";
      rejectBtn.textContent = "❌ తిరస్కరించు";
      actionsEl.appendChild(rejectBtn);
    }
    if (rejectBtn) {
      rejectBtn.onclick = () => window.rejectProviderSpotAlert(spotKey);
    }

    wrapper.appendChild(card);
  });
}

// 3. Unified 4-Digit PIN Auth Bridge
window.openProviderModal = function(category) {
  const pCategory = (typeof category === 'string' && category) ? category : (selectedProviderType || 'equipment');
  selectedProviderType = pCategory;

  if (!window.AppState) window.AppState = {};
  window.AppState.providerType = pCategory;

  window.closeProviderModal();

  if (window.AuthModule && window.AuthModule.isLoggedIn() && window.AppState.currentRole === 'PROVIDER') {
    if (window.RoleController && typeof window.RoleController.applyUserRoleView === 'function') {
      window.RoleController.applyUserRoleView();
    } else {
      window.renderProviderDashboardView(null, pCategory);
    }
    return;
  }

  if (window.AuthModule && typeof window.AuthModule.open === 'function') {
    window.AuthModule.open({ role: 'PROVIDER' });
  } else if (typeof window.openLoginModal === 'function') {
    window.openLoginModal('PROVIDER');
  }
};

window.closeProviderModal = function() {
  const modal = document.getElementById('provider-auth-modal');
  if (modal) modal.classList.add('is-hidden');
};

window.selectProviderTab = function(type) {
  selectedProviderType = type || 'equipment';
  if (!window.AppState) window.AppState = {};
  window.AppState.providerType = selectedProviderType;
};

window.handleProviderLogin = function(e) {
  if (e && e.preventDefault) e.preventDefault();
  window.openProviderModal(selectedProviderType);
};

// 4. Add Service Item Modal
window.openAddServiceModal = function() {
  const type = selectedProviderType || 'equipment';
  let modal = document.getElementById('provider-item-modal');
  if (!modal) {
    const tpl = document.getElementById('provider-item-modal-template');
    if (tpl) {
      document.body.appendChild(tpl.content.cloneNode(true));
      modal = document.getElementById('provider-item-modal');
    }
  }

  window.AgriGeo.captureCoords();

  const titles = {
    equipment: '🚜 పరికరం వివరాలు జోడించండి',
    transport: '🚚 రవాణా వాహనం వివరాలు జోడించండి',
    seeds: '🌱 విత్తనాలు / ఎరువుల వివరాలు జోడించండి'
  };

  document.getElementById('pitem-modal-title').textContent = titles[type] || titles.equipment;

  const fieldsBox = document.getElementById('pitem-dynamic-fields');
  const fieldTpl = document.getElementById(`fields-${type}-template`);
  if (fieldsBox && fieldTpl) {
    fieldsBox.replaceChildren(fieldTpl.content.cloneNode(true));
  }

  const subBtn = modal.querySelector('.pitem-submit-btn');
  if (subBtn) {
    subBtn.classList.remove('theme-equipment', 'theme-transport', 'theme-seeds');
    subBtn.classList.add(`theme-${type}`);
  }

  modal.classList.remove('is-hidden');
};

window.closeAddServiceModal = function() {
  const modal = document.getElementById('provider-item-modal');
  if (modal) modal.classList.add('is-hidden');
};

window.handleSaveProviderItem = async function(e) {
  e.preventDefault();
  const val1 = document.getElementById('item-field-1').value.trim();
  const val2 = document.getElementById('item-field-2').value.trim();
  const val3 = document.getElementById('item-field-3').value.trim();

  const profile = window.AppState?.userProfile || {};
  const ownerPhone = profile.phone || '';

  if (!ownerPhone) {
    agriProviderAlert("దయచేసి సరైన మొబైల్ నంబర్‌తో లాగిన్ అవ్వండి.", "AgriConnect", "warning");
    return;
  }

  const type = selectedProviderType || 'equipment';
  const autoId = "item_" + Date.now();
  const newItem = {
    id: autoId,
    name: val1,
    rate: val2.startsWith('₹') ? val2 : ('₹' + val2),
    rawRate: val2.replace(/[^\d.]/g, ''),
    type: type,
    category: type,
    status: val3,
    owner: profile.name || 'యజమాని',
    phone: ownerPhone,
    village: profile.village || 'స్థానిక పరిధి',
    loc: profile.village || 'స్థానిక పరిధి',
    lat: profile.lat ?? null,
    lng: profile.lng ?? null,
    radiusKm: 5,
    createdAt: new Date().toISOString()
  };

  if (window.db) {
    window.db.collection("provider_items").doc(autoId).set(newItem).catch(err => console.warn("Firebase save error:", err));
  }

  const allItems = safeStorageGet('agri_provider_items', []);
  allItems.unshift(newItem);
  safeStorageSet('agri_provider_items', allItems);

  const myItems = safeStorageGet('agri_my_provider_items', []);
  myItems.unshift(newItem);
  safeStorageSet('agri_my_provider_items', myItems);

  window.closeAddServiceModal();
  window.renderProviderItemsList(type);

  if (window.switchFarmerTab) {
    window.switchFarmerTab(type);
  }

  agriProviderToast(`🎉 ${val1} విజయవంతంగా చేర్చబడింది!`, "success");
};

// 5. Render Provider Saved Items
window.renderProviderItemsList = async function(type) {
  const container = document.getElementById('provider-items-list');
  const boxTpl = document.getElementById('provider-items-box-template');
  const rowTpl = document.getElementById('provider-item-row-template');
  if (!container || !boxTpl || !rowTpl) return;

  const profile = window.AppState?.userProfile || {};
  const currentUserPhone = String(profile.phone || '').trim();
  const currentType = String(type || selectedProviderType || 'equipment').toLowerCase();

  let rawItems = [];

  if (window.db && currentUserPhone) {
    try {
      const snap = await window.db.collection("provider_items")
        .where("phone", "==", currentUserPhone)
        .get();

      if (!snap.empty) {
        snap.forEach(doc => {
          const d = doc.data();
          rawItems.push({ ...d, id: d.id || doc.id });
        });
        safeStorageSet('agri_my_provider_items', rawItems);
      }
    } catch (e) {
      console.warn("Firebase fallback to local:", e);
    }
  }

  if (rawItems.length === 0) {
    rawItems = safeStorageGet('agri_my_provider_items', null) || safeStorageGet('agri_provider_items', []);
  }

  const items = (Array.isArray(rawItems) ? rawItems : []).filter(it => {
    const isOwner = !currentUserPhone || String(it.phone || '').trim() === currentUserPhone;
    const itemCat = String(it.type || it.category || 'equipment').toLowerCase();
    return isOwner && itemCat === currentType;
  });

  if (items.length === 0) {
    const emptyEl = document.createElement("div");
    emptyEl.className = "empty-provider-notice";
    const catTelugu = currentType === 'transport' ? 'రవాణా వాహనాలు' : (currentType === 'seeds' ? 'విత్తనాలు / ఎరువులు' : 'పరికరాలు');
    emptyEl.textContent = `మీరు ఇంకా ఏ ${catTelugu} జోడించలేదు.`;
    container.replaceChildren(emptyEl);
    return;
  }

  const boxNode = boxTpl.content.cloneNode(true);
  boxNode.querySelector("#pitem-badge-count").textContent = items.length;
  const listTarget = boxNode.querySelector("#pitem-scroll-target");

  items.forEach((item, idx) => {
    const row = rowTpl.content.cloneNode(true);
    const safeId = item.id || `idx_${idx}`;

    row.querySelector(".pitem-card-title").textContent = item.name;
    row.querySelector(".pitem-price-text").textContent = item.rate;
    row.querySelector(".pitem-status-text").textContent = item.status || 'లభ్యం';

    row.querySelector(".pitem-delete-btn").onclick = function() {
      window.deleteProviderItem(safeId, currentType, item.name);
    };

    listTarget.appendChild(row);
  });

  container.replaceChildren(boxNode);
};

// 6. Delete Provider Item
window.deleteProviderItem = async function(id, type, itemName) {
  const confirmed = await agriProviderConfirm(`"${itemName || 'ఈ వివరాలు'}" ఖచ్చితంగా తొలగించాలనుకుంటున్నారా?`, "warning");
  if (!confirmed) return;

  if (window.db && id && !id.startsWith("idx_")) {
    try {
      await window.db.collection("provider_items").doc(id).delete();
    } catch (err) {}
  }

  const filterFn = item => {
    if (item.id && id && !id.startsWith("idx_")) return item.id !== id;
    return item.name !== itemName;
  };

  const localItems = safeStorageGet('agri_provider_items', []).filter(filterFn);
  safeStorageSet('agri_provider_items', localItems);

  const myItems = safeStorageGet('agri_my_provider_items', []).filter(filterFn);
  safeStorageSet('agri_my_provider_items', myItems);

  window.renderProviderItemsList(type);
  agriProviderToast("🗑️ తొలగించబడింది.", "info");
};

// 7. Incoming Orders Inbox (farmer_bookings + Accepted Spot Alerts)
window.renderIncomingBookingsForProvider = function(containerId) {
  const box = document.getElementById(containerId);
  const boxTpl = document.getElementById('provider-orders-box-template');
  const cardTpl = document.getElementById('provider-order-card-template');
  if (!box || !boxTpl || !cardTpl) return;

  const currentPhone = String(window.AppState?.userProfile?.phone || "").trim();

  function getAcceptedSpotOrders() {
    if (!currentPhone) return [];
    const spotSource = (typeof providerLiveSpotAlerts !== "undefined" && Array.isArray(providerLiveSpotAlerts) && providerLiveSpotAlerts.length > 0)
      ? providerLiveSpotAlerts
      : safeStorageGet("agri_spot_alerts", []);

    return (Array.isArray(spotSource) ? spotSource : [])
      .filter(s =>
        s &&
        s.status === "ACCEPTED" &&
        String(s.acceptedByPhone || "").trim() === currentPhone
      )
      .map(s => ({
        id: s.docId || s.id,
        type: "SPOT",
        itemName: `⚡ స్పాట్ అవసరం (${s.quantity || "అత్యవసరం"})`,
        vehicleType: `⚡ స్పాట్ అవసరం (${s.quantity || "అత్యవసరం"})`,
        workSize: s.quantity || "",
        schedule: s.createdAtText || s.createdAt || "ఈ రోజు",
        farmerName: s.farmerName || "రైతు",
        farmerPhone: s.farmerPhone || "",
        providerPhone: currentPhone,
        village: s.village || s.location || "స్థానిక ప్రాంతం",
        status: "ACCEPTED",
        createdAt: s.createdAtText || s.createdAt || ""
      }));
  }

  function mergeBookingsWithSpots(raw) {
    const base = Array.isArray(raw) ? raw : [];
    const spotOrders = getAcceptedSpotOrders();
    const seenIds = new Set(base.map(b => String(b.id || "")));
    return [...spotOrders.filter(so => !seenIds.has(String(so.id || ""))), ...base];
  }

  function renderUI(raw) {
    const combined = mergeBookingsWithSpots(raw);
    const bookings = combined.filter(b => {
      if (b.type === "SPOT") return true;
      const bPhone = String(b.providerPhone || b.targetPhone || b.phone || "").trim();
      return currentPhone && bPhone === currentPhone;
    });

    if (bookings.length === 0) {
      const emptyEl = document.createElement("p");
      emptyEl.className = "empty-provider-notice";
      emptyEl.textContent = "ప్రస్తుతం మీకు కొత్త బుకింగ్ ఆర్డర్‌లు లేవు.";
      box.replaceChildren(emptyEl);
      return;
    }

    const boxNode = boxTpl.content.cloneNode(true);
    boxNode.querySelector("#porders-badge-count").textContent = bookings.length;
    const scrollTarget = boxNode.querySelector("#porders-scroll-target");

    bookings.forEach(b => {
      const card = cardTpl.content.cloneNode(true);
      const isSpot = b.type === 'SPOT';
      const isAccepted = isSpot || b.status === 'ACCEPTED' || (b.status && b.status.includes("Escrow"));
      const isRejected = !isSpot && b.status === 'REJECTED';
      const rootCard = card.querySelector(".porders-card");
      if (isAccepted) rootCard.classList.add("accepted");

      const typeTag = card.querySelector(".porders-type-tag");
      typeTag.textContent = isSpot ? '⚡ SPOT (వెంటనే)' : '📅 ADVANCE బుకింగ్';
      typeTag.classList.add(isSpot ? 'spot' : 'advance');

      card.querySelector(".porders-time-text").textContent = b.createdAt || '';
      card.querySelector(".porders-veh-name").textContent = b.vehicleType || b.itemName || '';

      card.querySelector(".porders-work-val").textContent = b.workSize || b.duration || '';
      card.querySelector(".porders-time-val").textContent = b.schedule || b.date || '';
      card.querySelector(".porders-farmer-val").textContent = `${b.farmerName || 'రైతు'} (${b.farmerPhone || ''})`;
      card.querySelector(".porders-village-val").textContent = b.village || '';

      const callBtn = card.querySelector(".porders-call-btn");
      callBtn.href = `tel:${b.farmerPhone || ''}`;

      const acceptBtn = card.querySelector(".porders-accept-btn");
      const acceptedBadge = card.querySelector(".porders-accepted-badge");
      const actionRow = acceptBtn ? acceptBtn.parentElement : null;

      if (isAccepted) {
        if (acceptBtn) acceptBtn.remove();
        if (acceptedBadge) {
          acceptedBadge.textContent = isSpot ? "⚡ స్పాట్ కన్ఫర్మ్ అయింది" : "✅ ఆమోదించబడింది";
          acceptedBadge.classList.remove("is-hidden");
        }
      } else if (isRejected) {
        if (acceptBtn) acceptBtn.remove();
        if (acceptedBadge) {
          acceptedBadge.textContent = "❌ తిరస్కరించబడింది";
          acceptedBadge.style.background = "#fee2e2";
          acceptedBadge.style.color = "#b91c1c";
          acceptedBadge.classList.remove("is-hidden");
        }
      } else if (acceptBtn) {
        acceptBtn.textContent = "✅ ఆమోదించు";
        acceptBtn.onclick = function() {
          window.updateBookingStatusByProvider(b.id, 'ACCEPTED');
        };

        const rejectBtn = document.createElement("button");
        rejectBtn.type = "button";
        rejectBtn.className = "porders-reject-btn";
        rejectBtn.textContent = "❌ తిరస్కరించు";
        rejectBtn.style.cssText = "background:#ef4444; color:#fff; border:none; padding:8px 12px; border-radius:8px; font-weight:600; cursor:pointer; margin-left:6px;";
        rejectBtn.onclick = async function() {
          const confirmed = await agriProviderConfirm("ఈ బుకింగ్ అభ్యర్థనను తిరస్కరించాలనుకుంటున్నారా?", "warning");
          if (confirmed) {
            window.updateBookingStatusByProvider(b.id, 'REJECTED');
          }
        };
        if (actionRow) actionRow.appendChild(rejectBtn);
      }

      scrollTarget.appendChild(card);
    });

    box.replaceChildren(boxNode);
  }

  if (window.db && currentPhone) {
    window.db.collection("farmer_bookings").where("providerPhone", "==", currentPhone).onSnapshot(snap => {
      const bList = [];
      snap.forEach(doc => bList.push({ ...doc.data(), id: doc.id }));
      if (bList.length > 0) {
        safeStorageSet('agri_active_bookings', bList);
        renderUI(bList);
      } else {
        renderUI(safeStorageGet('agri_active_bookings', []));
      }
    }, () => {
      renderUI(safeStorageGet('agri_active_bookings', []));
    });
  } else {
    renderUI(safeStorageGet('agri_active_bookings', []));
  }
};

window.updateBookingStatusByProvider = async function(bookingId, newStatus) {
  const statusLabel = newStatus === 'ACCEPTED'
    ? "✅ యజమాని ఆమోదించారు (Accepted)"
    : "❌ యజమాని తిరస్కరించారు (Rejected)";

  const bookings = safeStorageGet('agri_active_bookings', []);
  const idx = bookings.findIndex(b => b.id === bookingId);
  if (idx !== -1) {
    bookings[idx].status = newStatus;
    bookings[idx].statusText = statusLabel;
    safeStorageSet('agri_active_bookings', bookings);
  }

  if (window.db && bookingId) {
    try {
      await window.db.collection("farmer_bookings").doc(bookingId).update({
        status: newStatus,
        statusText: statusLabel
      });
    } catch (e) {}
  }

  window.renderIncomingBookingsForProvider('provider-incoming-requests');
  agriProviderToast(
    newStatus === 'ACCEPTED' ? "✅ ఆర్డర్ ఆమోదించబడింది!" : "❌ ఆర్డర్ తిరస్కరించబడింది.",
    newStatus === 'ACCEPTED' ? "success" : "info"
  );
};

window.acceptBookingOrder = (id) => window.updateBookingStatusByProvider(id, 'ACCEPTED');

// 8. 🚜 🌱 🚚 రైతు ట్యాబ్‌లలో ప్రొవైడర్ ఐటమ్స్ రెండరింగ్ (5km Hyperlocal Filter + Pill Tab Filters + Distance Sort)
window.__cachedProviderItems = safeStorageGet('agri_provider_items', []);
window.__providerItemsListenerStarted = false;

function initGlobalProviderItemsSync() {
  if (window.__providerItemsListenerStarted || !window.db) return;
  window.__providerItemsListenerStarted = true;

  window.db.collection("provider_items").onSnapshot(snap => {
    const cloudItems = [];
    snap.forEach(doc => {
      const d = doc.data();
      cloudItems.push({ ...d, id: d.id || doc.id });
    });
    window.__cachedProviderItems = cloudItems;
    safeStorageSet('agri_provider_items', cloudItems);

    const activeTabs = [
      { id: 'farmer-pane-equipment', cat: 'equipment' },
      { id: 'farmer-pane-seeds', cat: 'seeds' },
      { id: 'farmer-pane-transport', cat: 'transport' }
    ];
    activeTabs.forEach(t => {
      const el = document.getElementById(t.id);
      if (el && !el.classList.contains('is-hidden')) {
        renderFarmerCategoryWidget(t.id, t.cat);
      }
    });
  }, err => console.warn("Provider live sync error:", err));
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initGlobalProviderItemsSync);
} else {
  initGlobalProviderItemsSync();
}

function renderFarmerCategoryWidget(containerId, categoryType) {
  initGlobalProviderItemsSync();

  const mount = document.getElementById(containerId);
  const itemTpl = document.getElementById("farmer-category-item-template");
  if (!mount || !itemTpl) return;

  const tabFilter = window.__farmerTabFilters?.[categoryType] || { maxKm: 5, subType: "ALL", maxPrice: 0, query: "" };
  const maxKm = Number(tabFilter.maxKm) || 5;
  const radiusLabel = maxKm >= 999 ? "అన్నీ" : `${maxKm} km`;

  const titles = {
    equipment: `🚜 సమీపంలోని పరికరాల లిస్ట్ (${radiusLabel})`,
    seeds: `🌱 సమీపంలోని విత్తనాల లిస్ట్ (${radiusLabel})`,
    transport: `🚛 సమీపంలోని రవాణా వాహనాలు (${radiusLabel})`
  };

  const farmerLoc = window.AppState?.userProfile || {};
  const itemsList = window.__cachedProviderItems.length > 0
    ? window.__cachedProviderItems
    : safeStorageGet('agri_provider_items', []);

  const filtered = itemsList
    .filter(it => String(it.type || it.category || 'equipment').toLowerCase() === categoryType)
    .map(it => {
      const geo = window.AgriGeo.matchesHyperlocal(it, farmerLoc, maxKm);
      return { ...it, _distanceKm: geo.distanceKm, _matched: maxKm >= 999 ? true : geo.matched };
    })
    .filter(it => {
      if (!it._matched) return false;
      if (typeof window.matchesFarmerTabFilters === "function") {
        return window.matchesFarmerTabFilters(categoryType, it);
      }
      const searchQuery = String(tabFilter.query || "").trim().toLowerCase();
      if (!searchQuery) return true;
      const hay = `${it.name || ''} ${it.owner || ''} ${it.village || ''} ${it.status || ''}`.toLowerCase();
      return hay.includes(searchQuery);
    })
    .sort((a, b) => (a._distanceKm ?? 999) - (b._distanceKm ?? 999));

  const box = document.createElement('div');
  box.className = 'farmer-items-box';

  const header = document.createElement('div');
  header.className = 'farmer-items-box-header';
  header.innerHTML = `
    <span style="flex:1; min-width:0;">${titles[categoryType] || '📋 లిస్ట్'} <span class="farmer-items-count">(${filtered.length})</span></span>
    <span style="font-size:11px; color:#64748b; font-weight:600; white-space:nowrap; margin-left:8px;">↕️ స్క్రోల్</span>
  `;

  const scrollArea = document.createElement('div');
  scrollArea.className = 'farmer-items-scroll';

  if (filtered.length === 0) {
    const emptyMsg = document.createElement('div');
    emptyMsg.className = 'empty-state-text';
    emptyMsg.textContent = `మీ ${radiusLabel} పరిధిలో ప్రస్తుతం అందుబాటులో వివరాలు లేవు.`;
    scrollArea.appendChild(emptyMsg);
  } else {
    filtered.forEach(item => {
      const card = itemTpl.content.cloneNode(true);
      const distTxt = item._distanceKm !== null ? ` • ${item._distanceKm} km` : "";
      card.querySelector(".market-item-name").textContent = item.name;
      card.querySelector(".market-item-owner").textContent = `👤 యజమాని: ${item.owner} (${item.village || 'సమీప ప్రాంతం'}${distTxt})`;
      card.querySelector(".market-item-meta").textContent = `లభ్యత: ${item.status || 'అందుబాటులో ఉంది'}`;
      card.querySelector(".market-item-rate").textContent = item.rate;

      card.querySelector(".market-btn-call").href = `tel:${item.phone}`;
      const wa = card.querySelector(".market-btn-wa");
      wa.href = `https://wa.me/91${item.phone}`;
      wa.rel = "noopener noreferrer";

      card.querySelector(".market-btn-book").onclick = function() {
        if (typeof window.openBookingModal === 'function') {
          window.openBookingModal(item.name, item.owner, item.rate, item.phone);
        }
      };

      scrollArea.appendChild(card);
    });
  }

  box.appendChild(header);
  box.appendChild(scrollArea);

  const existingBox = mount.querySelector('.farmer-items-box');
  if (existingBox) {
    existingBox.replaceWith(box);
  } else {
    mount.appendChild(box);
  }
}

window.renderEquipmentWidget = function(paneId) {
  renderFarmerCategoryWidget(paneId, 'equipment');
};
window.renderSeedsWidget = function(paneId) {
  renderFarmerCategoryWidget(paneId, 'seeds');
};
window.renderTransportWidget = function(paneId) {
  renderFarmerCategoryWidget(paneId, 'transport');
};
