// farmer/farmer.js - Pure Logic & Template Orchestration (With Hyperlocal 5km Geo + Tab-Specific Filters + Separate Confirmed/Slot Cards + Spot Confirmations)

function agriFarmerToast(message, type = "info") {
  if (typeof window.showAgriToast === "function") {
    window.showAgriToast(message, type);
  }
}

function agriFarmerAlert(message, title = "AgriConnect", variant = null) {
  if (typeof window.showAgriAlert === "function") {
    window.showAgriAlert(message, title, variant);
    return;
  }
  if (typeof window.showAgriToast === "function") {
    window.showAgriToast(message, variant === "error" ? "error" : "info");
  }
}

async function agriFarmerConfirm(message, variant = "warning") {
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

window.__farmerTabFilters = window.__farmerTabFilters || {
  labour: { maxKm: 5, subType: "ALL", workType: "ALL", minWage: 0, maxPrice: 0, query: "" },
  equipment: { maxKm: 5, subType: "ALL", maxPrice: 0, query: "" },
  seeds: { maxKm: 5, subType: "ALL", maxPrice: 0, query: "" },
  transport: { maxKm: 5, subType: "ALL", maxPrice: 0, query: "" }
};

const FARMER_TAB_FILTER_CONFIG = {
  labour: {
    placeholder: "పని / కూలీ పేరు / గ్రామం...",
    pricePlaceholder: "కనీస ₹",
    priceMode: "min",
    options: [
      { v: "ALL", t: "🌾 అన్ని పనులు" },
      { v: "నాట్లు", t: "వరి నాట్లు" },
      { v: "కలుపు", t: "కలుపు తీత" },
      { v: "కోత", t: "పంట కోత" },
      { v: "స్ప్రే", t: "మందు స్ప్రేయింగ్" },
      { v: "పత్తి", t: "పత్తి ఏరడం" }
    ]
  },
  equipment: {
    placeholder: "యంత్రం / యజమాని / గ్రామం...",
    pricePlaceholder: "గరిష్ట ₹",
    priceMode: "max",
    options: [
      { v: "ALL", t: "🚜 అన్ని పరికరాలు" },
      { v: "ట్రాక్టర్", t: "ట్రాక్టర్" },
      { v: "హార్వెస్టర్", t: "హార్వెస్టర్" },
      { v: "రోటవేటర్", t: "రోటవేటర్" },
      { v: "స్ప్రేయర్", t: "స్ప్రేయర్" },
      { v: "విత్తన", t: "విత్తన యంత్రం" }
    ]
  },
  seeds: {
    placeholder: "విత్తనం / రకం / షాప్ / గ్రామం...",
    pricePlaceholder: "గరిష్ట ₹",
    priceMode: "max",
    options: [
      { v: "ALL", t: "🌱 అన్ని విత్తనాలు" },
      { v: "వరి", t: "వరి విత్తనాలు" },
      { v: "పత్తి", t: "పత్తి విత్తనాలు" },
      { v: "మొక్కజొన్న", t: "మొక్కజొన్న" },
      { v: "మిర్చి", t: "మిర్చి" },
      { v: "పప్పు", t: "పప్పుధాన్యాలు / కూరగాయలు" }
    ]
  },
  transport: {
    placeholder: "వాహనం / డ్రైవర్ / గ్రామం...",
    pricePlaceholder: "గరిష్ట ₹",
    priceMode: "max",
    options: [
      { v: "ALL", t: "🚛 అన్ని వాహనాలు" },
      { v: "ట్రాలీ", t: "ట్రాలీ ట్రాక్టర్" },
      { v: "ఆటో", t: "ఆటో / టాటా ఏస్" },
      { v: "డీసీఎం", t: "డీసీఎం / లారీ" },
      { v: "పికప్", t: "పికప్ వ్యాన్" }
    ]
  }
};

// Shared helper for equipment / seeds / transport filtering
window.matchesFarmerTabFilters = function(tabKey, item) {
  const st = window.__farmerTabFilters[tabKey] || { maxKm: 5, subType: "ALL", maxPrice: 0, query: "" };
  const hay = `${item?.name || ""} ${item?.itemName || ""} ${item?.title || ""} ${item?.category || ""} ${item?.type || ""} ${item?.crop || ""} ${item?.ownerName || ""} ${item?.village || ""} ${item?.location || ""}`.toLowerCase();

  if (st.subType && st.subType !== "ALL" && !hay.includes(String(st.subType).toLowerCase())) {
    return false;
  }

  const numericRate = Number(String(item?.rate ?? item?.price ?? item?.wage ?? "").replace(/[^\d.]/g, "")) || 0;
  if (Number(st.maxPrice || 0) > 0 && numericRate > 0 && numericRate > Number(st.maxPrice)) {
    return false;
  }

  if (st.query && !hay.includes(String(st.query).toLowerCase())) {
    return false;
  }
  return true;
};

window.mountFarmerTabFilterBar = function(tabKey, targetContainerId, onChangeCallback) {
  const host = document.getElementById(targetContainerId);
  if (!host) return;

  let bar = host.querySelector(`.farmer-tab-filter-bar[data-tab="${tabKey}"]`);
  const cfg = FARMER_TAB_FILTER_CONFIG[tabKey] || FARMER_TAB_FILTER_CONFIG.equipment;
  const state = window.__farmerTabFilters[tabKey] || { maxKm: 5, subType: "ALL", workType: "ALL", minWage: 0, maxPrice: 0, query: "" };

  if (!bar) {
    bar = document.createElement("div");
    bar.className = "farmer-tab-filter-bar";
    bar.setAttribute("data-tab", tabKey);

    const radiusSel = document.createElement("select");
    radiusSel.className = "ftf-radius";
    [
      { v: "2", t: "📍 2 km" },
      { v: "5", t: "📍 5 km" },
      { v: "10", t: "📍 10 km" },
      { v: "999", t: "🌐 అన్నీ" }
    ].forEach(o => {
      const opt = document.createElement("option");
      opt.value = o.v;
      opt.textContent = o.t;
      if (Number(state.maxKm) === Number(o.v)) opt.selected = true;
      radiusSel.appendChild(opt);
    });

    const typeSel = document.createElement("select");
    typeSel.className = "ftf-work-type";
    const activeSubType = state.subType || state.workType || "ALL";
    cfg.options.forEach(o => {
      const opt = document.createElement("option");
      opt.value = o.v;
      opt.textContent = o.t;
      if (activeSubType === o.v) opt.selected = true;
      typeSel.appendChild(opt);
    });

    const priceInp = document.createElement("input");
    priceInp.type = "number";
    priceInp.min = "0";
    priceInp.step = "50";
    priceInp.className = "ftf-wage";
    priceInp.placeholder = cfg.pricePlaceholder;
    const savedPrice = cfg.priceMode === "min" ? state.minWage : state.maxPrice;
    priceInp.value = Number(savedPrice || 0) > 0 ? String(savedPrice) : "";

    const searchInp = document.createElement("input");
    searchInp.type = "search";
    searchInp.className = "ftf-search";
    searchInp.placeholder = cfg.placeholder;
    searchInp.value = state.query || "";

    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "ftf-reset-btn";
    resetBtn.textContent = "🔄 Reset";

    const applyChange = () => {
      const priceVal = priceInp.value ? Number(priceInp.value) : 0;
      window.__farmerTabFilters[tabKey] = {
        ...window.__farmerTabFilters[tabKey],
        maxKm: Number(radiusSel.value) || 5,
        subType: typeSel.value,
        workType: typeSel.value,
        minWage: cfg.priceMode === "min" ? priceVal : 0,
        maxPrice: cfg.priceMode === "max" ? priceVal : 0,
        query: searchInp.value.trim().toLowerCase()
      };
      if (typeof onChangeCallback === "function") onChangeCallback();
    };

    resetBtn.addEventListener("click", () => {
      window.__farmerTabFilters[tabKey] = {
        ...window.__farmerTabFilters[tabKey],
        maxKm: 5,
        subType: "ALL",
        workType: "ALL",
        minWage: 0,
        maxPrice: 0,
        query: ""
      };
      radiusSel.value = "5";
      typeSel.value = "ALL";
      priceInp.value = "";
      searchInp.value = "";
      if (typeof onChangeCallback === "function") onChangeCallback();
      agriFarmerToast("🔄 ఫిల్టర్లు Reset అయ్యాయి", "info");
    });

    radiusSel.addEventListener("change", applyChange);
    typeSel.addEventListener("change", applyChange);
    priceInp.addEventListener("input", applyChange);
    searchInp.addEventListener("input", applyChange);

    bar.appendChild(radiusSel);
    bar.appendChild(typeSel);
    bar.appendChild(priceInp);
    bar.appendChild(searchInp);
    bar.appendChild(resetBtn);
    host.prepend(bar);
  }
};

function renderFarmerLabourFilterList() {
  const pane = document.getElementById("farmer-pane-labour");
  if (!pane) return;

  let listBox = document.getElementById("farmer-labour-filter-results");
  if (!listBox) {
    listBox = document.createElement("div");
    listBox.id = "farmer-labour-filter-results";
    listBox.className = "farmer-labour-filter-results";
    const bar = pane.querySelector('.farmer-tab-filter-bar[data-tab="labour"]');
    if (bar && bar.nextSibling) {
      pane.insertBefore(listBox, bar.nextSibling);
    } else {
      pane.prepend(listBox);
    }
  }

  const filterState = window.__farmerTabFilters.labour || { maxKm: 5, subType: "ALL", workType: "ALL", minWage: 0, query: "" };
  const activeWork = filterState.subType || filterState.workType || "ALL";
  const userLoc = window.AppState?.userProfile || {};

  let labourPool = [];
  try {
    const prof = JSON.parse(localStorage.getItem("agri_labour_current_profile") || "null");
    if (prof && prof.isDutyOn !== false) labourPool.push(prof);
  } catch (e) {}

  try {
    const jobs = JSON.parse(localStorage.getItem("agri_farmer_posted_jobs") || "[]");
    jobs.forEach(j => {
      (j.confirmedLabours || []).forEach(c => {
        labourPool.push({
          name: c.name || "కూలీ",
          phone: c.phone || "",
          village: j.village || "స్థానిక పరిధి",
          lat: j.lat,
          lng: j.lng,
          wage: j.wage || 450,
          skills: [j.workType || j.crop || "వ్యవసాయ పనులు"]
        });
      });
    });
  } catch (e) {}

  const filtered = labourPool
    .map(item => {
      const geo = window.AgriGeo.matchesHyperlocal(item, userLoc, filterState.maxKm);
      return { ...item, _distanceKm: geo.distanceKm, _matched: geo.matched };
    })
    .filter(item => {
      if (Number(filterState.maxKm) < 999 && !item._matched) return false;
      if (activeWork && activeWork !== "ALL") {
        const skillsText = Array.isArray(item.skills) ? item.skills.join(" ") : String(item.skills || "");
        if (!skillsText.toLowerCase().includes(String(activeWork).toLowerCase())) return false;
      }
      if (Number(filterState.minWage || 0) > 0 && Number(item.wage || 0) < Number(filterState.minWage)) {
        return false;
      }
      if (filterState.query) {
        const hay = `${item.name || ""} ${item.village || ""} ${Array.isArray(item.skills) ? item.skills.join(" ") : ""}`.toLowerCase();
        if (!hay.includes(filterState.query)) return false;
      }
      return true;
    });

  listBox.replaceChildren();

  const header = document.createElement("div");
  header.className = "flf-summary";
  header.textContent = `👷 సరిపోయే కూలీలు: ${filtered.length} (${Number(filterState.maxKm) >= 999 ? "అన్నీ" : filterState.maxKm + " km"})`;
  listBox.appendChild(header);

  if (filtered.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state-text";
    empty.textContent = "ఈ ఫిల్టర్లకు సరిపోయే కూలీలు ప్రస్తుతం లేరు. Reset నొక్కండి.";
    listBox.appendChild(empty);
    return;
  }

  filtered.forEach(item => {
    const card = document.createElement("div");
    card.className = "flf-card";
    const distTxt = item._distanceKm !== null ? ` • ${item._distanceKm} km` : "";
    const skillsTxt = Array.isArray(item.skills) ? item.skills.join(", ") : (item.skills || "వ్యవసాయ పనులు");
    card.innerHTML = `
      <div><b>👷 ${item.name || "కూలీ"}</b> — ₹${item.wage || 450}/రోజు</div>
      <div>📍 ${item.village || "స్థానిక పరిధి"}${distTxt} | 🌾 ${skillsTxt}</div>
      ${item.phone ? `<div><a href="tel:${item.phone}">📞 కాల్</a> · <a target="_blank" rel="noopener noreferrer" href="https://wa.me/91${item.phone}">💬 WhatsApp</a></div>` : ""}
    `;
    listBox.appendChild(card);
  });
}

window.renderFarmerLandingCard = function() {
  const mount = document.getElementById("farmer-post-container");
  const tpl = document.getElementById("farmer-landing-template");
  if (!mount || !tpl) return;

  mount.innerHTML = "";
  mount.appendChild(tpl.content.cloneNode(true));

  mount.classList.remove("is-hidden");
  mount.style.display = "block";
};

// 1. Tab Switcher (Clean & Error-Free)
window.switchFarmerTab = function(tab) {
  const panes = ['labour', 'equipment', 'seeds', 'transport'];

  panes.forEach(t => {
    const pane = document.getElementById(`farmer-pane-${t}`);
    const btn = document.getElementById(`tab-btn-${t}`);

    if (pane) {
      if (t === tab) {
        pane.classList.remove('is-hidden');
      } else {
        pane.classList.add('is-hidden');
      }
    }
    if (btn) {
      btn.classList.toggle('active', t === tab);
    }
  });

  if (tab === 'labour') {
    window.mountFarmerTabFilterBar('labour', 'farmer-pane-labour', renderFarmerLabourFilterList);
    renderFarmerLabourFilterList();
    if (typeof renderFarmerAcceptedList === 'function') renderFarmerAcceptedList();
    if (typeof window.renderBookingRecords === 'function') window.renderBookingRecords();
  } else if (tab === 'equipment' && typeof window.renderEquipmentWidget === 'function') {
    window.mountFarmerTabFilterBar('equipment', 'farmer-pane-equipment', () => window.renderEquipmentWidget('farmer-pane-equipment'));
    window.renderEquipmentWidget('farmer-pane-equipment');
  } else if (tab === 'seeds' && typeof window.renderSeedsWidget === 'function') {
    window.mountFarmerTabFilterBar('seeds', 'farmer-pane-seeds', () => window.renderSeedsWidget('farmer-pane-seeds'));
    window.renderSeedsWidget('farmer-pane-seeds');
  } else if (tab === 'transport' && typeof window.renderTransportWidget === 'function') {
    window.mountFarmerTabFilterBar('transport', 'farmer-pane-transport', () => window.renderTransportWidget('farmer-pane-transport'));
    window.renderTransportWidget('farmer-pane-transport');
  }
};

// 2. శాశ్వత మోడ్ స్విచర్ మౌంట్ మరియు యాక్టివ్ స్టేట్ అప్‌డేట్
window.mountFarmerPersistentSwitchBar = function() {
  let switchBar = document.getElementById("persistent-role-switch-bar");

  if (!switchBar) {
    const tpl = document.getElementById("farmer-persistent-switch-template");
    if (!tpl) return;

    const clone = tpl.content.cloneNode(true);
    switchBar = clone.querySelector("#persistent-role-switch-bar");

    const banner = document.getElementById("user-profile-banner");
    const farmerContainer = document.getElementById("farmer-post-container");

    if (banner && banner.parentNode) {
      banner.parentNode.insertBefore(switchBar, banner.nextSibling);
    } else if (farmerContainer && farmerContainer.parentNode) {
      farmerContainer.parentNode.insertBefore(switchBar, farmerContainer);
    }
  }

  const current = String(window.AppState?.currentRole || 'FARMER').toUpperCase();
  const fBtn = document.getElementById("f-btn-farmer");
  const lBtn = document.getElementById("f-btn-labour");
  const pBtn = document.getElementById("f-btn-provider");

  if (fBtn) {
    const isActive = (current === "FARMER");
    fBtn.classList.toggle("active", isActive);
    fBtn.classList.toggle("active-farmer", isActive);
  }
  if (lBtn) {
    const isActive = (current === "LABOUR");
    lBtn.classList.toggle("active", isActive);
    lBtn.classList.toggle("active-labour", isActive);
  }
  if (pBtn) {
    const isActive = (current === "PROVIDER");
    pBtn.classList.toggle("active", isActive);
    pBtn.classList.toggle("active-provider", isActive);
  }
};

window.updateFarmerSwitchBarActiveState = window.mountFarmerPersistentSwitchBar;

// 3. Main Farmer Widget Renderer
window.renderFarmerWidget = function() {
  const container = document.getElementById("farmer-post-container");
  const tpl = document.getElementById("farmer-dashboard-template");
  if (!container || !tpl) return;

  container.replaceChildren(tpl.content.cloneNode(true));

  const formWrap = document.getElementById("farmer-labour-form-wrapper");
  const formTpl = document.getElementById("farmer-labour-form-template");
  if (formWrap && formTpl) {
    formWrap.replaceChildren(formTpl.content.cloneNode(true));
  }

  window.AgriGeo.captureCoords();
  window.mountFarmerTabFilterBar('labour', 'farmer-pane-labour', renderFarmerLabourFilterList);
  renderFarmerLabourFilterList();
  renderFarmerAcceptedList();
  renderFarmerSpotConfirmations();

  if (typeof window.renderBookingRecords === 'function') {
    window.renderBookingRecords();
  }

  prefillFarmerFormDefaults();
  bindFarmerFormEvents();

  if (typeof window.mountFarmerPersistentSwitchBar === "function") {
    window.mountFarmerPersistentSwitchBar();
  }
};

window.renderFarmerLabourPane = window.renderFarmerWidget;

// 4. Accepted List, Spot Confirmations & Slot Tracking (Instant Preload + Live Firestore Sync)
window.__farmerPostedJobsListenerStarted = false;
window.__farmerSpotAlertsListenerStarted = false;

function initFarmerPostedJobsLiveSync() {
  if (window.__farmerPostedJobsListenerStarted || !window.db) return;
  window.__farmerPostedJobsListenerStarted = true;

  window.db.collection("farmer_posted_jobs")
    .orderBy("createdAt", "desc")
    .onSnapshot(snap => {
      if (!snap.empty) {
        const cloudJobs = [];
        snap.forEach(doc => {
          const d = doc.data();
          cloudJobs.push({ ...d, docId: doc.id });
        });
        localStorage.setItem("agri_farmer_posted_jobs", JSON.stringify(cloudJobs));

        const labourPane = document.getElementById("farmer-pane-labour");
        if (labourPane && !labourPane.classList.contains("is-hidden")) {
          renderFarmerLabourFilterList();
          renderFarmerAcceptedList();
        }
      }
    }, err => console.warn("Farmer posted jobs live sync error:", err));
}

function initFarmerSpotAlertsLiveSync() {
  if (window.__farmerSpotAlertsListenerStarted || !window.db) return;
  window.__farmerSpotAlertsListenerStarted = true;

  window.db.collection("spot_alerts").onSnapshot(snap => {
    const cloudSpots = [];
    snap.forEach(doc => {
      const d = doc.data() || {};
      cloudSpots.push({ ...d, id: d.id || doc.id, docId: doc.id });
    });
    localStorage.setItem("agri_spot_alerts", JSON.stringify(cloudSpots));
    renderFarmerSpotConfirmations();
  }, err => console.warn("Farmer spot alerts live sync error:", err));
}

const CLEARED_SPOT_IDS_KEY = "agri_farmer_cleared_spots";

function getClearedSpotIds() {
  try {
    const raw = JSON.parse(localStorage.getItem(CLEARED_SPOT_IDS_KEY) || "[]");
    return Array.isArray(raw) ? raw.map(String) : [];
  } catch (e) {
    return [];
  }
}

function addClearedSpotIds(ids) {
  const merged = Array.from(new Set([...getClearedSpotIds(), ...(ids || []).map(String).filter(Boolean)]));
  try {
    localStorage.setItem(CLEARED_SPOT_IDS_KEY, JSON.stringify(merged));
  } catch (e) {}
}

function renderFarmerSpotConfirmations() {
  initFarmerSpotAlertsLiveSync();

  const confWrap = document.getElementById("farmer-confirmed-section-wrapper");
  const slotWrap = document.getElementById("farmer-accepted-section-wrapper");
  const anchorParent = confWrap?.parentNode || slotWrap?.parentNode;
  if (!anchorParent) return;

  let box = document.getElementById("farmer-spot-confirmations-box");
  if (!box) {
    box = document.createElement("div");
    box.id = "farmer-spot-confirmations-box";
    box.className = "confirmed-labours-box farmer-spot-confirm-box";
    if (confWrap && confWrap.parentNode) {
      confWrap.parentNode.insertBefore(box, confWrap.nextSibling);
    } else if (slotWrap && slotWrap.parentNode) {
      slotWrap.parentNode.insertBefore(box, slotWrap);
    } else {
      anchorParent.appendChild(box);
    }
  }

  let allSpots = [];
  try {
    allSpots = JSON.parse(localStorage.getItem("agri_spot_alerts") || "[]");
  } catch (e) {
    allSpots = [];
  }

  const clearedIds = new Set(getClearedSpotIds());
  const myPhone = String(window.AppState?.userProfile?.phone || "").trim();
  const acceptedSpots = (Array.isArray(allSpots) ? allSpots : []).filter(s => {
    if (s.status !== "ACCEPTED") return false;
    const spotKey = String(s.docId || s.id || "");
    if (spotKey && clearedIds.has(spotKey)) return false;
    return !myPhone || !s.farmerPhone || String(s.farmerPhone).trim() === myPhone;
  });

  if (acceptedSpots.length === 0) {
    box.classList.add("is-hidden");
    box.replaceChildren();
    return;
  }

  box.classList.remove("is-hidden");
  box.replaceChildren();

  const headerRow = document.createElement("div");
  headerRow.className = "farmer-spot-confirm-header";

  const title = document.createElement("h4");
  title.className = "confirmed-title";
  title.style.margin = "0";
  title.textContent = `⚡ స్పాట్ బుకింగ్ ఖరారైనవి (${acceptedSpots.length})`;

  const clearBtn = document.createElement("button");
  clearBtn.type = "button";
  clearBtn.className = "farmer-spot-clear-btn";
  clearBtn.textContent = "🗑️ Clear";
  clearBtn.onclick = async function() {
    if (acceptedSpots.length === 0) {
      agriFarmerAlert("క్లియర్ చేయడానికి స్పాట్ బుకింగ్ రికార్డులు లేవు.", "AgriConnect", "info");
      return;
    }

    const confirmed = await agriFarmerConfirm("ఖరారైన స్పాట్ బుకింగ్ రికార్డులను క్లియర్ చేయాలా?", "warning");
    if (!confirmed) return;

    const toClearIds = acceptedSpots.map(s => String(s.docId || s.id || "")).filter(Boolean);
    addClearedSpotIds(toClearIds);

    const clearedSet = new Set(getClearedSpotIds());
    const remaining = (Array.isArray(allSpots) ? allSpots : []).filter(s => {
      const key = String(s.docId || s.id || "");
      return !clearedSet.has(key);
    });
    localStorage.setItem("agri_spot_alerts", JSON.stringify(remaining));

    if (window.db && toClearIds.length > 0) {
      await Promise.all(toClearIds.map(docId =>
        window.db.collection("spot_alerts").doc(docId)
          .update({ status: "RESOLVED", resolvedAt: Date.now() })
          .catch(() => {})
      ));
    }

    renderFarmerSpotConfirmations();
    agriFarmerToast("🗑️ స్పాట్ బుకింగ్ రికార్డులు క్లియర్ అయ్యాయి.", "info");
  };

  headerRow.appendChild(title);
  headerRow.appendChild(clearBtn);
  box.appendChild(headerRow);

  acceptedSpots.forEach(s => {
    const card = document.createElement("div");
    card.className = "confirmed-labour-card";

    const roleLabel = s.roleTarget === "TRANSPORT"
      ? "🚚 రవాణా"
      : (s.roleTarget === "TRACTOR" ? "🚜 పరికరాలు" : "👷 కూలీ");
    const acceptorName = s.acceptedBy || "సేవకుడు";
    const acceptorPhone = String(s.acceptedByPhone || "").trim();

    const top = document.createElement("div");
    top.className = "confirmed-header-row";
    const nameEl = document.createElement("strong");
    nameEl.textContent = `${roleLabel}: ${acceptorName}`;
    const wageEl = document.createElement("span");
    wageEl.className = "badge-wage";
    wageEl.textContent = `₹${s.wage || 0}`;
    top.appendChild(nameEl);
    top.appendChild(wageEl);

    const infoEl = document.createElement("div");
    infoEl.className = "labour-work-info";
    infoEl.textContent = `అవసరం: ${s.quantity || ""} | గ్రామం: ${s.village || s.location || "స్థానిక ప్రాంతం"}${acceptorPhone ? ` | ఫోన్: ${acceptorPhone}` : ""}`;

    card.appendChild(top);
    card.appendChild(infoEl);

    if (acceptorPhone && acceptorPhone !== "LABOUR_USER" && acceptorPhone !== "PROVIDER_USER") {
      const actions = document.createElement("div");
      actions.className = "contact-actions slot-btn-group";

      const callLink = document.createElement("a");
      callLink.className = "slot-btn-call";
      callLink.href = `tel:${acceptorPhone}`;
      callLink.textContent = "📞 కాల్";

      const waLink = document.createElement("a");
      waLink.className = "slot-btn-whatsapp";
      waLink.href = `https://wa.me/91${acceptorPhone}`;
      waLink.target = "_blank";
      waLink.rel = "noopener noreferrer";
      waLink.textContent = "💬 WhatsApp";

      actions.appendChild(callLink);
      actions.appendChild(waLink);
      card.appendChild(actions);
    }

    box.appendChild(card);
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    initFarmerPostedJobsLiveSync();
    initFarmerSpotAlertsLiveSync();
  });
} else {
  initFarmerPostedJobsLiveSync();
  initFarmerSpotAlertsLiveSync();
}

function renderFarmerAcceptedList() {
  initFarmerPostedJobsLiveSync();

  const confWrap = document.getElementById("farmer-confirmed-section-wrapper");
  const slotWrap = document.getElementById("farmer-accepted-section-wrapper");
  const slotTpl = document.getElementById("farmer-accepted-template");
  if (!slotWrap || !slotTpl) return;

  slotWrap.replaceChildren(slotTpl.content.cloneNode(true));

  const confTpl = document.getElementById("farmer-confirmed-template");
  let confHost = slotWrap;
  if (confWrap) {
    if (confTpl) {
      confWrap.replaceChildren(confTpl.content.cloneNode(true));
    } else {
      const existingBox = slotWrap.querySelector(".confirmed-labours-box");
      if (existingBox) confWrap.replaceChildren(existingBox);
    }
    confHost = confWrap;
  }

  let allPostedJobs = [];
  try {
    allPostedJobs = JSON.parse(localStorage.getItem("agri_farmer_posted_jobs") || "[]");
  } catch (e) {
    allPostedJobs = [];
  }

  const myPhone = String(window.AppState?.userProfile?.phone || "").trim();
  const postedJobs = allPostedJobs.filter(j => !myPhone || !j.farmerPhone || String(j.farmerPhone).trim() === myPhone);

  const trackerBox = slotWrap.querySelector("#slot-tracker-container");
  const acceptedList = confHost.querySelector("#accepted-list") || slotWrap.querySelector("#accepted-list");
  const countEl = confHost.querySelector("#confirmed-count") || slotWrap.querySelector("#confirmed-count");

  const jobCardTpl = document.getElementById("slot-job-card-template");
  const labourRowTpl = document.getElementById("slot-labour-row-template");

  if (trackerBox) {
    trackerBox.replaceChildren();
    if (postedJobs.length === 0) {
      const emptyEl = document.createElement("div");
      emptyEl.className = "empty-state-text";
      emptyEl.textContent = "మీరు ఇంకా ఎలాంటి పనులు పోస్ట్ చేయలేదు.";
      trackerBox.appendChild(emptyEl);
    } else {
      postedJobs.forEach(j => {
        if (!jobCardTpl) return;
        const card = jobCardTpl.content.cloneNode(true);
        const confirmed = j.confirmedLabours || [];
        const reqCount = parseInt(j.totalRequired || j.count || 1, 10) || 1;
        const isFull = confirmed.length >= reqCount;

        const cardRoot = card.querySelector(".slot-job-card");
        if (isFull && cardRoot) cardRoot.classList.add("is-full");

        card.querySelector(".slot-job-title").textContent = `🌾 ${j.crop} - ${j.workType}`;

        const badge = card.querySelector(".slot-status-badge");
        badge.textContent = isFull ? "✅ కోటా పూర్తయింది" : "⏳ కూలీల కోసం చూస్తున్నారు";
        if (isFull) badge.classList.add("is-full");

        card.querySelector(".slot-job-details").textContent =
          `📅 తేదీ: ${j.workDate || j.date || 'ఈ రోజు'} | కోటా: ${confirmed.length} / ${reqCount} మంది | రేటు: ₹${j.wage}`;

        const laboursWrap = card.querySelector(".slot-labours-wrapper");
        if (confirmed.length > 0 && labourRowTpl) {
          confirmed.forEach(c => {
            const row = labourRowTpl.content.cloneNode(true);
            row.querySelector(".slot-labour-info").textContent = `👷 ${c.name} (${c.phone})`;
            row.querySelector(".slot-btn-call").href = `tel:${c.phone}`;
            const wa = row.querySelector(".slot-btn-whatsapp");
            wa.href = `https://wa.me/91${c.phone}`;
            wa.rel = "noopener noreferrer";
            laboursWrap.appendChild(row);
          });
        } else if (laboursWrap) {
          laboursWrap.remove();
        }

        trackerBox.appendChild(card);
      });
    }
  }

  const allConfirmed = [];
  postedJobs.forEach(pj => {
    (pj.confirmedLabours || []).forEach(c => {
      allConfirmed.push({
        labourName: c.name || "కూలీ",
        labourPhone: c.phone || "",
        crop: pj.crop,
        workType: pj.workType,
        wage: pj.wage
      });
    });
  });

  if (countEl) countEl.textContent = allConfirmed.length;

  const confCardTpl = document.getElementById("confirmed-labour-card-template");
  if (acceptedList) {
    acceptedList.replaceChildren();
    if (allConfirmed.length === 0) {
      const emptyEl = document.createElement("div");
      emptyEl.className = "empty-state-text";
      emptyEl.textContent = "కూలీలు పనిని accept చేయగానే వారి వివరాలు ఇక్కడ కనిపిస్తాయి.";
      acceptedList.appendChild(emptyEl);
    } else {
      allConfirmed.forEach(j => {
        if (!confCardTpl) return;
        const cCard = confCardTpl.content.cloneNode(true);
        cCard.querySelector(".labour-name-text").textContent = `👷 ${j.labourName}`;
        cCard.querySelector(".badge-wage").textContent = `₹${j.wage}`;
        cCard.querySelector(".labour-work-info").textContent = `పని: ${j.crop} (${j.workType})`;
        cCard.querySelector(".slot-btn-call").href = `tel:${j.labourPhone}`;
        const wa = cCard.querySelector(".slot-btn-whatsapp");
        wa.href = `https://wa.me/91${j.labourPhone}`;
        wa.rel = "noopener noreferrer";
        acceptedList.appendChild(cCard);
      });
    }
  }

  renderFarmerSpotConfirmations();
}

// 5. Form Events & Submit
function bindFarmerFormEvents() {
  const prof = window.AppState?.userProfile || {};
  let farmCoords = (prof.lat && prof.lng) ? { lat: prof.lat, lng: prof.lng } : null;

  document.getElementById("loc-btn")?.addEventListener("click", () => {
    const s = document.getElementById("loc-status");
    if (navigator.geolocation) {
      if (s) s.textContent = "GPS వెతుకుతోంది...";
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          farmCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          if (window.AppState?.userProfile) {
            window.AppState.userProfile.lat = farmCoords.lat;
            window.AppState.userProfile.lng = farmCoords.lng;
          }
          if (s) s.textContent = "✅ GPS set అయింది (5 km పరిధి)";
          agriFarmerToast("✅ పొలం GPS లొకేషన్ సెట్ అయింది!", "success");
        },
        () => {
          if (s) s.textContent = "స్థానిక గ్రామం వర్తిస్తుంది.";
          agriFarmerToast("⚠️ GPS రాలేదు. స్థానిక గ్రామం వర్తిస్తుంది.", "warning");
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    }
  });

  document.getElementById("farmer-form")?.addEventListener("submit", (e) => {
    e.preventDefault();

    const latestProf = window.AppState?.userProfile || {};
    const activeCoords = farmCoords || ((latestProf.lat && latestProf.lng) ? { lat: latestProf.lat, lng: latestProf.lng } : null);
    const villageText = document.getElementById("f-village-btn")?.textContent?.replace(/[🏛️🏘️\s]/g, '') ||
                        latestProf.village || "స్థానిక పరిధి";
    const radiusInput = document.getElementById("f-radius");
    const radiusKm = radiusInput ? (Number(radiusInput.value) || 5) : 5;

    const countVal = parseInt(document.getElementById("f-count").value, 10) || 1;
    const dateVal = document.getElementById("f-date").value;

    const newJob = {
      id: "JOB-" + Date.now(),
      farmerName: document.getElementById("f-name").value.trim(),
      farmerPhone: document.getElementById("f-phone").value.trim(),
      crop: document.getElementById("f-crop").value.trim(),
      workType: document.getElementById("f-work").value.trim(),
      count: countVal,
      totalRequired: countVal,
      confirmedLabours: [],
      wage: parseFloat(document.getElementById("f-wage").value) || 450,
      date: dateVal,
      workDate: dateVal,
      village: villageText,
      lat: activeCoords ? activeCoords.lat : null,
      lng: activeCoords ? activeCoords.lng : null,
      radiusKm: radiusKm,
      status: "Open",
      transportNote: "రైతు రవాణా ఏర్పాటు చేస్తారు",
      createdAt: Date.now()
    };

    if (window.db) {
      window.db.collection("farmer_posted_jobs").add(newJob).catch(err => {
        console.warn("Cloud save error:", err);
        agriFarmerAlert("⚠️ క్లౌడ్‌లో సేవ్ అవ్వడంలో సమస్య వచ్చింది. లోకల్‌గా సేవ్ అయింది.", "AgriConnect", "warning");
      });
    }

    const farmerPostedList = JSON.parse(localStorage.getItem("agri_farmer_posted_jobs") || "[]");
    farmerPostedList.unshift(newJob);
    localStorage.setItem("agri_farmer_posted_jobs", JSON.stringify(farmerPostedList));

    window.renderFarmerWidget();
    if (typeof window.renderLabourWidget === "function") window.renderLabourWidget();

    if (typeof speakTeluguText === "function") {
      speakTeluguText(`పని వివరాలు ${radiusKm} కిలోమీటర్ల పరిధిలోని కూలీలకు పోస్ట్ చేయబడ్డాయి.`);
    }
    agriFarmerToast(`📢 పని ${radiusKm} km పరిధిలోని కూలీలకు పోస్ట్ అయింది!`, "success");
  });
}

function prefillFarmerFormDefaults() {
  const profile = window.AppState?.userProfile;
  if (!profile) return;

  const nameInput = document.getElementById("f-name");
  const phoneInput = document.getElementById("f-phone");
  const villageBtn = document.getElementById("f-village-btn");

  if (nameInput && !nameInput.value) nameInput.value = profile.name || '';
  if (phoneInput && !phoneInput.value) phoneInput.value = profile.phone || '';
  if (villageBtn && profile.village) villageBtn.textContent = "🏛️ " + profile.village;
}

// 6. Job Posting Modal
window.openFarmerJobModal = function() {
  let modal = document.getElementById("farmerJobModal");
  if (!modal) {
    const tpl = document.getElementById("farmer-job-modal-template");
    if (tpl) {
      document.body.appendChild(tpl.content.cloneNode(true));
      modal = document.getElementById("farmerJobModal");
    }
  }

  window.AgriGeo.captureCoords();

  const prof = window.AppState?.userProfile;
  if (prof) {
    const n = document.getElementById("fjm_name");
    const p = document.getElementById("fjm_phone");
    const v = document.getElementById("fjm_village");
    if (n && !n.value) n.value = prof.name || "";
    if (p && !p.value) p.value = prof.phone || "";
    if (v && !v.value) v.value = prof.village || "";
  }

  const today = new Date().toISOString().split('T')[0];
  const dateInp = document.getElementById("fjm_date");
  if (dateInp && !dateInp.value) dateInp.value = today;

  if (modal) {
    modal.classList.remove("is-hidden");
  } else {
    agriFarmerAlert("Job modal HTML లో కనుగొనబడలేదు.", "AgriConnect", "error");
  }
};

window.closeFarmerJobModal = function() {
  const modal = document.getElementById("farmerJobModal");
  if (modal) modal.classList.add("is-hidden");
};

window.handleFarmerJobSubmit = function(e) {
  e.preventDefault();

  const prof = window.AppState?.userProfile || {};
  const countVal = parseInt(document.getElementById("fjm_required").value, 10) || 1;
  const dateVal = document.getElementById("fjm_date").value;

  const newJob = {
    id: "job_" + Date.now(),
    farmerName: document.getElementById("fjm_name").value.trim(),
    farmerPhone: document.getElementById("fjm_phone").value.trim(),
    crop: document.getElementById("fjm_crop").value,
    workType: document.getElementById("fjm_work").value,
    count: countVal,
    totalRequired: countVal,
    confirmedLabours: [],
    wage: parseFloat(document.getElementById("fjm_wage").value) || 450,
    workDate: dateVal,
    date: dateVal,
    village: document.getElementById("fjm_village").value.trim(),
    lat: prof.lat ?? null,
    lng: prof.lng ?? null,
    radiusKm: 5,
    transportNote: document.getElementById("fjm_trans").value === "own" ? "కూలీల సొంత బండి ఉండాలి" : "రైతు రవాణా ఏర్పాటు చేస్తారు",
    status: "Open",
    createdAt: Date.now()
  };

  if (window.db) {
    window.db.collection("farmer_posted_jobs").add(newJob).catch(err => console.warn(err));
  }

  const list = JSON.parse(localStorage.getItem("agri_farmer_posted_jobs") || "[]");
  list.unshift(newJob);
  localStorage.setItem("agri_farmer_posted_jobs", JSON.stringify(list));

  window.closeFarmerJobModal();
  if (typeof window.renderFarmerWidget === "function") window.renderFarmerWidget();
  if (typeof window.renderLabourWidget === "function") window.renderLabourWidget();

  agriFarmerToast("🎉 పని 5 km పరిధిలోని కూలీలకు పోస్ట్ చేయబడింది!", "success");
};

// 7. Booking Modal & Escrow Logic (Synced with Provider Inbox)
window.openBookingModal = function(itemName, ownerName, rate, providerPhone) {
  let modal = document.getElementById("booking-modal");
  if (!modal) {
    const tpl = document.getElementById("farmer-booking-modal-template");
    if (tpl) {
      document.body.appendChild(tpl.content.cloneNode(true));
      modal = document.getElementById("booking-modal");
    }
  }

  if (!modal) {
    agriFarmerAlert("బుకింగ్ మోడల్ అందుబాటులో లేదు.", "AgriConnect", "error");
    return;
  }

  document.getElementById("b-item-name").textContent = itemName;
  document.getElementById("b-item-rate").textContent = rate;

  const form = document.getElementById("booking-request-form");
  form.onsubmit = async function(e) {
    e.preventDefault();
    const prof = window.AppState?.userProfile || {};
    const bookingId = "BK-" + Date.now();
    const dateVal = document.getElementById('book-date').value;
    const durationVal = document.getElementById('book-duration').value;

    const newBooking = {
      id: bookingId,
      type: "ADVANCE",
      itemName: itemName,
      vehicleType: itemName,
      ownerName: ownerName,
      providerPhone: String(providerPhone || "").trim(),
      phone: String(providerPhone || "").trim(),
      farmerName: prof.name || "రైతు",
      farmerPhone: String(prof.phone || "").trim(),
      village: prof.village || "స్థానిక ప్రాంతం",
      lat: prof.lat ?? null,
      lng: prof.lng ?? null,
      rate: rate,
      date: dateVal,
      schedule: dateVal,
      duration: durationVal,
      workSize: durationVal,
      status: "PENDING",
      statusText: "⏳ యజమాని ఆమోదం కోసం వేచి ఉంది",
      escrowLocked: false,
      createdAt: new Date().toLocaleTimeString('te-IN', { hour: '2-digit', minute: '2-digit' })
    };

    const saved = JSON.parse(localStorage.getItem("agri_active_bookings") || "[]");
    saved.unshift(newBooking);
    localStorage.setItem("agri_active_bookings", JSON.stringify(saved));

    if (window.db) {
      try {
        await window.db.collection("farmer_bookings").doc(bookingId).set(newBooking);
      } catch (err) {
        console.warn("Booking cloud save error:", err);
      }
    }

    window.closeBookingModal();
    agriFarmerToast(`✅ ${itemName} బుకింగ్ అభ్యర్థన ${ownerName} కి పంపబడింది!`, "success");
    window.renderBookingRecords();
  };

  modal.classList.remove("is-hidden");
};

window.closeBookingModal = function() {
  const modal = document.getElementById("booking-modal");
  if (modal) modal.classList.add("is-hidden");
};

// 8. పరికరాల బుకింగ్ రికార్డులు
window.renderBookingRecords = function() {
  const container = document.getElementById("farmer-booking-records");
  const shellTpl = document.getElementById("farmer-booking-records-template");
  const itemTpl = document.getElementById("booking-record-item-template");
  if (!container || !shellTpl || !itemTpl) return;

  container.replaceChildren(shellTpl.content.cloneNode(true));

  const myPhone = String(window.AppState?.userProfile?.phone || "").trim();
  const allBookings = JSON.parse(localStorage.getItem("agri_active_bookings") || "[]");

  const bookings = allBookings.filter(b => !myPhone || !b.farmerPhone || b.farmerPhone === myPhone);

  const countEl = container.querySelector("#booking-count");
  const listEl = container.querySelector("#booking-records-list");
  const clearBtn = container.querySelector("#btn-clear-bookings");

  if (countEl) countEl.textContent = bookings.length;
  if (clearBtn) {
    clearBtn.removeAttribute("onclick");
    clearBtn.onclick = function(e) {
      e.preventDefault();
      window.clearFarmerBookings();
    };
    if (bookings.length === 0) clearBtn.classList.add("is-hidden");
  }

  if (bookings.length === 0) {
    const emptyEl = document.createElement("div");
    emptyEl.className = "empty-state-text";
    emptyEl.textContent = "మీరు ఇంకా ఎలాంటి పరికరాలు లేదా వాహనాలు బుక్ చేసుకోలేదు.";
    listEl.appendChild(emptyEl);
    return;
  }

  bookings.forEach(b => {
    const card = itemTpl.content.cloneNode(true);
    const isLocked = b.escrowLocked || (b.status && b.status.includes("Escrow"));
    const pPhone = b.providerPhone || b.phone || "";

    card.querySelector(".booking-item-title").textContent = `🚜 ${b.itemName}`;

    let displayStatus = b.statusText || "⏳ యజమాని ఆమోదం కోసం వేచి ఉంది";
    if (b.status === "ACCEPTED") {
      displayStatus = "✅ యజమాని ఆమోదించారు (Accepted)";
    } else if (b.status === "REJECTED") {
      displayStatus = "❌ యజమాని తిరస్కరించారు (Rejected)";
    } else if (isLocked) {
      displayStatus = b.status;
    }

    const tag = card.querySelector(".booking-status-tag");
    tag.textContent = displayStatus;
    tag.classList.add(b.status === "ACCEPTED" || isLocked ? "locked" : "pending");
    if (b.status === "REJECTED") {
      tag.style.background = "#fee2e2";
      tag.style.color = "#b91c1c";
    }

    card.querySelector(".booking-record-details").textContent =
      `👤 యజమాని: ${b.ownerName} (${pPhone}) | 📅 తేదీ: ${b.date} | ⏱️ పరిమాణం: ${b.duration} | 💰 ధర: ${b.rate}`;

    card.querySelector(".slot-btn-call").href = `tel:${pPhone}`;
    const wa = card.querySelector(".slot-btn-whatsapp");
    wa.href = `https://wa.me/91${pPhone}`;
    wa.rel = "noopener noreferrer";

    const lockBtn = card.querySelector(".btn-escrow");
    const lockTxt = card.querySelector(".txt-escrow-locked");

    if (b.status === "REJECTED") {
      if (lockBtn) lockBtn.remove();
    } else if (isLocked) {
      if (lockBtn) lockBtn.remove();
      if (lockTxt) lockTxt.classList.remove("is-hidden");
    } else if (lockBtn) {
      lockBtn.onclick = function() {
        window.lockBookingEscrow(b.id, 500, b.itemName);
      };
    }

    listEl.appendChild(card);
  });
};

window.clearFarmerBookings = async function() {
  const existing = JSON.parse(localStorage.getItem("agri_active_bookings") || "[]");
  if (!Array.isArray(existing) || existing.length === 0) {
    agriFarmerAlert("తొలగించడానికి బుకింగ్ రికార్డులు లేవు.", "AgriConnect", "info");
    return;
  }

  const confirmed = await agriFarmerConfirm("బుకింగ్ రికార్డులన్నింటినీ తీసివేయాలా?", "warning");
  if (!confirmed) return;

  localStorage.removeItem("agri_active_bookings");
  window.renderBookingRecords();
  agriFarmerToast("🗑️ బుకింగ్ రికార్డులు తొలగించబడ్డాయి.", "info");
};

window.lockBookingEscrow = async function(bookingId, amount, itemName) {
  const bookings = JSON.parse(localStorage.getItem("agri_active_bookings") || "[]");
  const b = bookings.find(x => x.id === bookingId);
  if (!b) {
    agriFarmerAlert("బుకింగ్ రికార్డు కనుగొనబడలేదు.", "AgriConnect", "error");
    return;
  }

  b.escrowLocked = true;
  b.status = `₹${amount} Escrow Lock Aindi (Secure)`;
  b.statusText = b.status;
  localStorage.setItem("agri_active_bookings", JSON.stringify(bookings));

  if (window.db && bookingId) {
    try {
      await window.db.collection("farmer_bookings").doc(bookingId).update({
        escrowLocked: true,
        status: b.status,
        statusText: b.status
      });
    } catch (e) {}
  }

  window.renderBookingRecords();
  if (window.renderWalletWidget) window.renderWalletWidget();
  agriFarmerToast(`🔒 ₹${amount} ఎస్క్రో లాక్ అయింది (${itemName})!`, "success");
};

// 9. ⚡ స్పాట్ బుకింగ్ ఫంక్షన్స్ (5km Hyperlocal Geo Tagged)
window.openSpotModal = function() {
  let modal = document.getElementById("spot-booking-modal");
  if (!modal) {
    const tpl = document.getElementById("spot-booking-modal-template") || document.getElementById("farmer-spot-modal-template");
    if (tpl) {
      document.body.appendChild(tpl.content.cloneNode(true));
      modal = document.getElementById("spot-booking-modal");
    }
  }
  window.AgriGeo.captureCoords();
  if (modal) {
    modal.classList.remove("is-hidden");
    modal.style.display = "flex";
  } else {
    agriFarmerAlert("spot-booking-modal HTML లో కనుగొనబడలేదు!", "AgriConnect", "error");
  }
};

window.closeSpotModal = function() {
  const modal = document.getElementById("spot-booking-modal");
  if (modal) {
    modal.style.display = "none";
    modal.classList.add("is-hidden");
  }
};

window.submitSpotAlert = function() {
  const typeSelect = document.getElementById("spot-service-type");
  const qtyInput = document.getElementById("spot-quantity");
  const wageInput = document.getElementById("spot-wage");

  const selectedType = typeSelect ? typeSelect.value : "LABOUR";
  const qty = qtyInput ? qtyInput.value.trim() : "";
  const wage = wageInput ? wageInput.value.trim() : "";

  if (!qty || !wage) {
    agriFarmerAlert("దయచేసి అవసరమైన పరిమాణం మరియు వేతనం వివరాలను నమోదు చేయండి!", "AgriConnect", "warning");
    return;
  }

  const prof = window.AppState?.userProfile || {};
  const farmerName = prof.name || "రైతు";
  const farmerPhone = prof.phone || prof.mobile || "";
  const farmerVillage = prof.village || "స్థానిక ప్రాంతం";
  const nowTime = new Date().toLocaleTimeString('te-IN');

  const spotAlertData = {
    id: "SPOT-" + Date.now(),
    roleTarget: selectedType,
    farmerName: farmerName,
    farmerPhone: farmerPhone,
    village: farmerVillage,
    location: farmerVillage,
    lat: prof.lat ?? null,
    lng: prof.lng ?? null,
    radiusKm: 5,
    quantity: qty,
    wage: Number(wage),
    status: "URGENT_BROADCAST",
    acceptedBy: null,
    acceptedByPhone: "",
    acceptedAt: null,
    rejectedBy: [],
    createdAt: nowTime,
    createdAtText: nowTime
  };

  const alerts = JSON.parse(localStorage.getItem("agri_spot_alerts") || "[]");
  alerts.unshift(spotAlertData);
  localStorage.setItem("agri_spot_alerts", JSON.stringify(alerts));

  const fsDb = window.db || (typeof db !== 'undefined' ? db : null);
  if (fsDb) {
    fsDb.collection("spot_alerts").doc(spotAlertData.id).set(spotAlertData)
      .catch(err => console.warn("Spot alert cloud sync error:", err));
  }

  window.closeSpotModal();
  if (qtyInput) qtyInput.value = "";
  if (wageInput) wageInput.value = "";

  const categoryName = selectedType === "LABOUR" ? "కూలీలకు" : (selectedType === "TRACTOR" ? "ట్రాక్టర్ యజమానులకు" : "రవాణా డ్రైవర్లకు");
  agriFarmerToast(`🚨 స్పాట్ అభ్యర్థన 5 km పరిధిలోని ${categoryName} పంపబడింది!`, "success");
};

// 10. మాడ్యూల్ ఎక్స్‌పోర్ట్
window.FarmerModule = window.FarmerModule || {};
window.FarmerModule.openSpotModal = window.openSpotModal;
window.FarmerModule.closeSpotModal = window.closeSpotModal;
window.FarmerModule.submitSpotAlert = window.submitSpotAlert;
window.FarmerModule.switchFarmerTab = window.switchFarmerTab;
window.FarmerModule.renderFarmerWidget = window.renderFarmerWidget;
window.FarmerModule.mountFarmerPersistentSwitchBar = window.mountFarmerPersistentSwitchBar;
