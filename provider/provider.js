// provider/provider.js - 100% Pure Architecture & Real-Time Sync Controller

let selectedProviderType = 'equipment';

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

  // ⚡ అత్యవసర స్పాట్ అలర్ట్స్ రెండర్
  renderProviderSpotAlerts(pType);

  window.renderProviderItemsList(pType);
  window.renderIncomingBookingsForProvider('provider-incoming-requests');
};

// డ్యాష్‌బోర్డ్ లోపల కేటగిరీ మార్చుకునే హెల్పర్ (Equipment / Transport / Seeds)
window.switchProviderCategory = function(type) {
  selectedProviderType = type || 'equipment';
  if (!window.AppState) window.AppState = {};
  window.AppState.providerType = selectedProviderType;

  if (window.AppState.userProfile) {
    window.AppState.userProfile.providerType = selectedProviderType;
    try {
      localStorage.setItem("agri_user_profile", JSON.stringify(window.AppState.userProfile));
    } catch (e) {}
  }

  window.renderProviderDashboardView(null, selectedProviderType);
};

// ⚡ రైతు పంపిన అత్యవసర స్పాట్ బుకింగ్‌లు
function renderProviderSpotAlerts(currentPType) {
  const wrapper = document.getElementById("provider-spot-alerts-container");
  const spotTpl = document.getElementById("provider-spot-card-template");
  if (!wrapper || !spotTpl) return;

  let allSpotAlerts = [];
  try {
    allSpotAlerts = JSON.parse(localStorage.getItem("agri_spot_alerts") || "[]");
  } catch (e) { allSpotAlerts = []; }

  const targetRole = currentPType === 'transport' ? 'TRANSPORT' : 'TRACTOR';
  const matchingSpots = allSpotAlerts.filter(a => a.roleTarget === targetRole && a.status === "URGENT_BROADCAST");

  if (matchingSpots.length === 0) {
    wrapper.classList.add("is-hidden");
    wrapper.replaceChildren();
    return;
  }

  wrapper.classList.remove("is-hidden");
  wrapper.replaceChildren();

  matchingSpots.forEach(spot => {
    const card = spotTpl.content.cloneNode(true);
    card.querySelector(".provider-spot-title").textContent = `⚡ అత్యవసర అవసరం: ${spot.quantity}`;
    card.querySelector(".provider-spot-farmer").textContent = `రైతు: ${spot.farmerName} (${spot.location}) | సమయం: ${spot.createdAt}`;
    card.querySelector(".provider-spot-wage").textContent = `₹${spot.wage}`;

    card.querySelector(".btn-spot-accept-provider").onclick = function() {
      spot.status = "ACCEPTED";
      localStorage.setItem("agri_spot_alerts", JSON.stringify(allSpotAlerts));
      alert(`🎉 మీరు రైతు ${spot.farmerName} అత్యవసర ఆర్డర్‌ను స్వీకరించారు!`);
      window.renderProviderDashboardView(null, currentPType);
    };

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

// 4. Add Service Item Modal (Pure Template Cloning)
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
    alert("దయచేసి సరైన మొబైల్ నంబర్‌తో లాగిన్ అవ్వండి.");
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
    createdAt: new Date().toISOString()
  };

  if (window.db) {
    window.db.collection("provider_items").doc(autoId).set(newItem).catch(err => console.warn("Firebase save error:", err));
  }

  // గ్లోబల్ లిస్ట్ మరియు పర్సనల్ లిస్ట్ రెండింటిలోనూ జోడించడం
  let allItems = JSON.parse(localStorage.getItem('agri_provider_items') || '[]');
  allItems.unshift(newItem);
  localStorage.setItem('agri_provider_items', JSON.stringify(allItems));

  let myItems = JSON.parse(localStorage.getItem('agri_my_provider_items') || '[]');
  myItems.unshift(newItem);
  localStorage.setItem('agri_my_provider_items', JSON.stringify(myItems));

  window.closeAddServiceModal();
  window.renderProviderItemsList(type);

  if (window.switchFarmerTab) {
    window.switchFarmerTab(type);
  }

  alert("🎉 విజయవంతంగా చేర్చబడింది!");
};

// 5. Render Provider Saved Items (Isolated Storage - Does Not Overwrite Global List)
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
        // గ్లోబల్ 'agri_provider_items' ను చెడగొట్టకుండా ప్రత్యేక కీ లో సేవ్ చేస్తున్నాము
        localStorage.setItem('agri_my_provider_items', JSON.stringify(rawItems));
      }
    } catch (e) {
      console.warn("Firebase fallback to local:", e);
    }
  }

  if (rawItems.length === 0) {
    try {
      rawItems = JSON.parse(localStorage.getItem('agri_my_provider_items') || localStorage.getItem('agri_provider_items') || '[]');
    } catch (err) {}
  }

  const items = rawItems.filter(it => {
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
  if (!confirm("ఖచ్చితంగా తొలగించాలనుకుంటున్నారా?")) return;

  if (window.db && id && !id.startsWith("idx_")) {
    try {
      await window.db.collection("provider_items").doc(id).delete();
    } catch (err) {}
  }

  const filterFn = item => {
    if (item.id && id && !id.startsWith("idx_")) return item.id !== id;
    return item.name !== itemName;
  };

  let localItems = JSON.parse(localStorage.getItem('agri_provider_items') || '[]').filter(filterFn);
  localStorage.setItem('agri_provider_items', JSON.stringify(localItems));

  let myItems = JSON.parse(localStorage.getItem('agri_my_provider_items') || '[]').filter(filterFn);
  localStorage.setItem('agri_my_provider_items', JSON.stringify(myItems));

  window.renderProviderItemsList(type);
};

// 7. Incoming Orders Inbox (Accept & Reject for Provider Only)
window.renderIncomingBookingsForProvider = function(containerId) {
  const box = document.getElementById(containerId);
  const boxTpl = document.getElementById('provider-orders-box-template');
  const cardTpl = document.getElementById('provider-order-card-template');
  if (!box || !boxTpl || !cardTpl) return;

  const currentPhone = String(window.AppState?.userProfile?.phone || "").trim();

  function renderUI(raw) {
    const bookings = (raw || []).filter(b => {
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
      const isAccepted = b.status === 'ACCEPTED' || (b.status && b.status.includes("Escrow"));
      const isRejected = b.status === 'REJECTED';
      const rootCard = card.querySelector(".porders-card");
      if (isAccepted) rootCard.classList.add("accepted");

      const typeTag = card.querySelector(".porders-type-tag");
      typeTag.textContent = b.type === 'SPOT' ? '⚡ SPOT (వెంటనే)' : '📅 ADVANCE బుకింగ్';
      typeTag.classList.add(b.type === 'SPOT' ? 'spot' : 'advance');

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
          acceptedBadge.textContent = "✅ ఆమోదించబడింది";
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
        rejectBtn.onclick = function() {
          if (confirm("ఈ బుకింగ్ అభ్యర్థనను తిరస్కరించాలనుకుంటున్నారా?")) {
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
      let bList = [];
      snap.forEach(doc => bList.push({ ...doc.data(), id: doc.id }));
      if (bList.length > 0) {
        localStorage.setItem('agri_active_bookings', JSON.stringify(bList));
        renderUI(bList);
      } else {
        renderUI(JSON.parse(localStorage.getItem('agri_active_bookings') || '[]'));
      }
    }, () => {
      renderUI(JSON.parse(localStorage.getItem('agri_active_bookings') || '[]'));
    });
  } else {
    renderUI(JSON.parse(localStorage.getItem('agri_active_bookings') || '[]'));
  }
};

window.updateBookingStatusByProvider = async function(bookingId, newStatus) {
  const statusLabel = newStatus === 'ACCEPTED'
    ? "✅ యజమాని ఆమోదించారు (Accepted)"
    : "❌ యజమాని తిరస్కరించారు (Rejected)";

  let bookings = JSON.parse(localStorage.getItem('agri_active_bookings') || '[]');
  const idx = bookings.findIndex(b => b.id === bookingId);
  if (idx !== -1) {
    bookings[idx].status = newStatus;
    bookings[idx].statusText = statusLabel;
    localStorage.setItem('agri_active_bookings', JSON.stringify(bookings));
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
  alert(newStatus === 'ACCEPTED' ? "✅ ఆర్డర్ ఆమోదించబడింది!" : "❌ ఆర్డర్ తిరస్కరించబడింది.");
};

window.acceptBookingOrder = (id) => window.updateBookingStatusByProvider(id, 'ACCEPTED');

// 8. 🚜 🌱 🚚 రైతు ట్యాబ్‌లలో ప్రొవైడర్ ఐటమ్స్ రెండరింగ్ (Instant Preload + Live Count Header)
window.__cachedProviderItems = JSON.parse(localStorage.getItem('agri_provider_items') || '[]');
window.__providerItemsListenerStarted = false;

function initGlobalProviderItemsSync() {
  if (window.__providerItemsListenerStarted || !window.db) return;
  window.__providerItemsListenerStarted = true;

  // యాప్ ఓపెన్ అయిన వెంటనే బ్యాక్‌గ్రౌండ్‌లో లైవ్ డేటా తెచ్చుకుంటుంది
  window.db.collection("provider_items").onSnapshot(snap => {
    let cloudItems = [];
    snap.forEach(doc => {
      const d = doc.data();
      cloudItems.push({ ...d, id: d.id || doc.id });
    });
    window.__cachedProviderItems = cloudItems;
    localStorage.setItem('agri_provider_items', JSON.stringify(cloudItems));

    // ఏదైనా ట్యాబ్ ప్రస్తుతం ఓపెన్ అయి ఉంటే వెంటనే అప్‌డేట్ చేస్తుంది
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

// పేజీ లోడ్ అవ్వగానే బ్యాక్‌గ్రౌండ్ సింక్ మొదలుపెట్టండి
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

  const titles = {
    equipment: '🚜 అందుబాటులో ఉన్న పరికరాల లిస్ట్',
    seeds: '🌱 అందుబాటులో ఉన్న విత్తనాల లిస్ట్',
    transport: '🚛 అందుబాటులో ఉన్న రవాణా వాహనాల లిస్ట్'
  };

  const itemsList = window.__cachedProviderItems.length > 0
    ? window.__cachedProviderItems
    : JSON.parse(localStorage.getItem('agri_provider_items') || '[]');

  const filtered = itemsList.filter(it =>
    String(it.type || it.category || 'equipment').toLowerCase() === categoryType
  );

  // హెడ్డింగ్ + కౌంట్ + స్క్రోల్ బాక్స్ నిర్మాణం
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
    emptyMsg.textContent = 'ప్రస్తుతం అందుబాటులో వివరాలు లేవు.';
    scrollArea.appendChild(emptyMsg);
  } else {
    filtered.forEach(item => {
      const card = itemTpl.content.cloneNode(true);
      card.querySelector(".market-item-name").textContent = item.name;
      card.querySelector(".market-item-owner").textContent = `👤 యజమాని: ${item.owner} (${item.village || 'సమీప ప్రాంతం'})`;
      card.querySelector(".market-item-meta").textContent = `లభ్యత: ${item.status || 'అందుబాటులో ఉంది'}`;
      card.querySelector(".market-item-rate").textContent = item.rate;

      card.querySelector(".market-btn-call").href = `tel:${item.phone}`;
      card.querySelector(".market-btn-wa").href = `https://wa.me/91${item.phone}`;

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
  mount.replaceChildren(box);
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
