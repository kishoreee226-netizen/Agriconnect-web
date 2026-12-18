// labour/labour.js - Complete Pure Logic Controller (Hyperlocal Radius + Alias Work/Wage/Search Filters + Firestore Sync + Spot Transactions)

function agriLabourToast(message, type = "info") {
  if (typeof window.showAgriToast === "function") {
    window.showAgriToast(message, type);
  }
}

function agriLabourAlert(message, title = "AgriConnect", variant = null) {
  if (typeof window.showAgriAlert === "function") {
    window.showAgriAlert(message, title, variant);
    return;
  }
  agriLabourToast(message, variant === "error" ? "error" : "info");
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

function setBoldLabel(el, prefix, boldValue, suffix = "") {
  if (!el) return;
  el.textContent = prefix;
  const b = document.createElement("b");
  b.textContent = String(boldValue ?? "");
  el.appendChild(b);
  if (suffix) el.appendChild(document.createTextNode(suffix));
}

const LABOUR_WORK_ALIASES = {
  "పత్తి": ["పత్తి", "పతి", "pathi", "patti", "ఏరడం", "ఎరడం", "eradam", "cotton"],
  "నాట్లు": ["నాట్లు", "నాటు", "natu", "natlu", "వరి", "vari", "paddy"],
  "కలుపు": ["కలుపు", "kalupu", "weeding"],
  "కోత": ["కోత", "kotha", "kota", "harvest"],
  "స్ప్రే": ["స్ప్రే", "spray", "మందు"]
};

function normalizeAgriText(text) {
  let s = String(text || "").toLowerCase().trim();
  s = s.replace(/[-_]+/g, " ").replace(/\s+/g, " ");
  Object.entries(LABOUR_WORK_ALIASES).forEach(([canon, variants]) => {
    if (variants.some(v => s.includes(v))) {
      s += ` ${canon} ${variants.join(" ")}`;
    }
  });
  return s;
}

function matchesLabourFilterText(job, filterState) {
  const hay = normalizeAgriText(
    `${job.farmerName || ""} ${job.village || ""} ${job.crop || ""} ${job.workType || ""}`
  );

  if (filterState.workType && filterState.workType !== "ALL") {
    const workKey = String(filterState.workType).toLowerCase().trim();
    const workNorm = normalizeAgriText(workKey);
    const tokens = workNorm.split(" ").filter(Boolean);
    const hasWorkMatch = hay.includes(workKey) || tokens.some(t => t.length > 2 && hay.includes(t));
    if (!hasWorkMatch) return false;
  }

  if (filterState.query) {
    const qNorm = normalizeAgriText(filterState.query);
    const qTokens = String(filterState.query).toLowerCase().trim().split(/\s+/).filter(Boolean);
    const allTokensMatch = qTokens.every(tok => {
      const tokAliases = LABOUR_WORK_ALIASES[tok] || [tok];
      return hay.includes(tok) || qNorm.includes(tok) || tokAliases.some(a => hay.includes(a));
    });
    if (!allTokensMatch) return false;
  }

  return true;
}

let postedFarmerJobs = safeStorageGet("agri_farmer_posted_jobs", []);
if (!Array.isArray(postedFarmerJobs)) postedFarmerJobs = [];
let isJobsListenerActive = false;

let liveSpotAlerts = safeStorageGet("agri_spot_alerts", []);
if (!Array.isArray(liveSpotAlerts)) liveSpotAlerts = [];
let isSpotListenerActive = false;

let rejectedJobIds = safeStorageGet("agri_labour_rejected_jobs", []);
if (!Array.isArray(rejectedJobIds)) rejectedJobIds = [];

let rejectedSpotIds = safeStorageGet("agri_labour_rejected_spots", []);
if (!Array.isArray(rejectedSpotIds)) rejectedSpotIds = [];

let labourCoordsAttempted = false;
let labourShowAllJobs = false;

let labourJobFilters = {
  workType: "ALL",
  minWage: 0,
  query: ""
};

// Radius Scope Toggle (2 km / 5 km / 10 km / అన్నీ)
window.toggleLabourRadiusScope = function(radiusKm) {
  const prof = window.getLabourProfile();
  if (radiusKm === "ALL") {
    labourShowAllJobs = true;
  } else {
    labourShowAllJobs = false;
    prof.radiusKm = Number(radiusKm) || 5;
    safeStorageSet("agri_labour_current_profile", prof);
  }
  window.renderLabourWidget();
};

function syncLabourRadiusBar(myProf) {
  const bar = document.getElementById("labour-radius-bar");
  if (!bar) return;
  const activeKm = Number(myProf.radiusKm || 5);
  bar.querySelectorAll(".labour-radius-btn").forEach(btn => {
    const val = btn.getAttribute("data-radius");
    const isActive = labourShowAllJobs ? val === "ALL" : Number(val) === activeKm;
    btn.classList.toggle("active", isActive);
  });
}

// Work / Wage / Radius Dropdown / Search Filters
window.setLabourJobFilters = function() {
  const workEl = document.getElementById("labour-work-filter");
  const wageEl = document.getElementById("labour-min-wage-filter");
  const radiusEl = document.getElementById("labour-radius-filter");
  const searchEl = document.getElementById("labour-job-search");

  if (radiusEl) {
    const prof = window.getLabourProfile();
    if (radiusEl.value === "ALL") {
      labourShowAllJobs = true;
    } else {
      labourShowAllJobs = false;
      prof.radiusKm = Number(radiusEl.value) || 5;
      safeStorageSet("agri_labour_current_profile", prof);
    }
  }

  labourJobFilters = {
    workType: workEl ? workEl.value : "ALL",
    minWage: wageEl && wageEl.value ? Number(wageEl.value) : 0,
    query: searchEl ? searchEl.value.trim().toLowerCase() : ""
  };
  window.renderLabourWidget();
};

window.resetLabourJobFilters = function() {
  labourShowAllJobs = false;
  const prof = window.getLabourProfile();
  prof.radiusKm = 5;
  safeStorageSet("agri_labour_current_profile", prof);

  labourJobFilters = { workType: "ALL", minWage: 0, query: "" };
  const workEl = document.getElementById("labour-work-filter");
  const wageEl = document.getElementById("labour-min-wage-filter");
  const radiusEl = document.getElementById("labour-radius-filter");
  const searchEl = document.getElementById("labour-job-search");
  if (workEl) workEl.value = "ALL";
  if (wageEl) wageEl.value = "";
  if (radiusEl) radiusEl.value = "5";
  if (searchEl) searchEl.value = "";

  window.renderLabourWidget();
  agriLabourToast("🔄 ఫిల్టర్లు Reset అయ్యాయి", "info");
};

function syncLabourJobFiltersUI() {
  const prof = window.getLabourProfile();
  const workEl = document.getElementById("labour-work-filter");
  const wageEl = document.getElementById("labour-min-wage-filter");
  const radiusEl = document.getElementById("labour-radius-filter");
  const searchEl = document.getElementById("labour-job-search");

  if (workEl && workEl.value !== labourJobFilters.workType) {
    workEl.value = labourJobFilters.workType;
  }
  if (wageEl && document.activeElement !== wageEl) {
    wageEl.value = labourJobFilters.minWage > 0 ? String(labourJobFilters.minWage) : "";
  }
  if (radiusEl) {
    const expected = labourShowAllJobs ? "ALL" : String(Number(prof.radiusKm || 5));
    if (radiusEl.value !== expected) radiusEl.value = expected;
  }
  if (searchEl && document.activeElement !== searchEl) {
    searchEl.value = labourJobFilters.query;
  }
}

function dedupeLabourFilterBars(container) {
  if (!container) return;
  const bars = container.querySelectorAll("#labour-job-filters-bar, .labour-job-filters-bar");
  bars.forEach((bar, idx) => {
    if (idx > 0) bar.remove();
  });
}

// 1. Landing Card Render (Guest View)
window.renderLabourLandingCard = function() {
  const mount = document.getElementById("labour-jobs-container");
  const tpl = document.getElementById("labour-landing-template");
  if (!mount || !tpl) return;

  mount.replaceChildren(tpl.content.cloneNode(true));
  mount.classList.remove("is-hidden");
};

// 2. Profile Helper
window.getLabourProfile = function() {
  const appProf = window.AppState?.userProfile;
  const stored = safeStorageGet("agri_labour_current_profile", null);

  const activePhone = (typeof window.getActiveUserPhone === "function")
    ? window.getActiveUserPhone()
    : (appProf?.phone || stored?.phone || "");

  const baseName = appProf?.name || stored?.name || "కూలీ";
  const baseVillage = appProf?.village || stored?.village || "స్థానిక పరిధి";

  let dutyStatus = true;
  try {
    const savedDuty = localStorage.getItem("agri_labour_duty_status");
    if (savedDuty !== null) {
      dutyStatus = (savedDuty === "true");
    } else if (stored && stored.isDutyOn !== undefined) {
      dutyStatus = stored.isDutyOn;
    }
  } catch (e) {}

  return {
    name: baseName,
    phone: activePhone,
    village: baseVillage,
    lat: appProf?.lat ?? stored?.lat ?? null,
    lng: appProf?.lng ?? stored?.lng ?? null,
    radiusKm: stored?.radiusKm || 5,
    gangCount: stored?.gangCount || 1,
    wage: stored?.wage || 450,
    ownTransport: stored?.ownTransport !== undefined ? stored.ownTransport : true,
    isDutyOn: dutyStatus,
    skills: stored?.skills || ["వరి నాట్లు", "కలుపు తీత", "పంట కోత"]
  };
};

window.saveLabourProfile = function(profile) {
  safeStorageSet("agri_labour_current_profile", profile);
  safeStorageSet("agri_labour_duty_status", String(profile.isDutyOn));

  if (window.AppState && window.AppState.userProfile) {
    window.AppState.userProfile.name = profile.name;
    window.AppState.userProfile.phone = profile.phone;
    window.AppState.userProfile.village = profile.village;
    if (profile.lat != null) window.AppState.userProfile.lat = profile.lat;
    if (profile.lng != null) window.AppState.userProfile.lng = profile.lng;
    safeStorageSet("agri_user_profile", window.AppState.userProfile);
  }

  if (window.db && profile.phone) {
    const docId = "profile_" + profile.phone;
    window.db.collection("labour_profiles").doc(docId).set({
      ...profile,
      status: profile.isDutyOn ? "Available" : "Offline",
      updatedAt: Date.now()
    }, { merge: true }).catch(err => console.warn("Labour profile sync notice:", err));
  }

  window.renderLabourWidget();
  if (typeof window.RoleController?.renderUserProfileBanner === "function") {
    window.RoleController.renderUserProfileBanner();
  }
  if (typeof window.switchFarmerTab === "function") {
    const labourPane = document.getElementById("farmer-pane-labour");
    if (labourPane && !labourPane.classList.contains("is-hidden")) {
      window.switchFarmerTab("labour");
    }
  }
};

function ensureLabourLocation() {
  if (labourCoordsAttempted || !navigator.geolocation) return;
  labourCoordsAttempted = true;
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const prof = window.getLabourProfile();
      prof.lat = pos.coords.latitude;
      prof.lng = pos.coords.longitude;
      safeStorageSet("agri_labour_current_profile", prof);
      if (window.AppState?.userProfile) {
        window.AppState.userProfile.lat = prof.lat;
        window.AppState.userProfile.lng = prof.lng;
      }
      window.renderLabourWidget();
    },
    () => {},
    { enableHighAccuracy: true, timeout: 7000, maximumAge: 300000 }
  );
}

// 3. Duty Toggle
window.toggleLabourDutyStatus = function() {
  const prof = window.getLabourProfile();
  prof.isDutyOn = !prof.isDutyOn;
  window.saveLabourProfile(prof);

  const msg = prof.isDutyOn
    ? "మీరు ఇప్పుడు లైవ్ డ్యూటీలో ఉన్నారు. 5 కిలోమీటర్ల పరిధిలోని పనుల అలర్ట్స్ లైవ్‌లో ఉన్నాయి."
    : "డ్యూటీ ఆఫ్ చేయబడింది. పనుల అలర్ట్స్ నిలిపివేయబడ్డాయి.";

  if (typeof speakTeluguText === "function") {
    speakTeluguText(msg);
  }
  agriLabourToast(
    prof.isDutyOn ? "🟢 డ్యూటీ ON అయింది! పనుల అలర్ట్స్ లైవ్‌లో ఉన్నాయి." : "🔴 డ్యూటీ OFF చేయబడింది.",
    prof.isDutyOn ? "success" : "info"
  );
};

// 4. Cloud Listeners (Jobs + Spot Alerts)
function initJobsListener() {
  if (isJobsListenerActive) return;

  if (window.AgriDB && typeof window.AgriDB.listenToLabourJobs === "function") {
    isJobsListenerActive = true;
    window.AgriDB.listenToLabourJobs((list) => {
      postedFarmerJobs = (list || []).map(item => ({
        ...item,
        docId: item.docId || item.id
      }));
      safeStorageSet("agri_farmer_posted_jobs", postedFarmerJobs);
      window.renderLabourWidget();
    });
  } else if (window.db) {
    isJobsListenerActive = true;
    window.db.collection("farmer_posted_jobs").onSnapshot(snapshot => {
      const list = [];
      snapshot.forEach(doc => {
        list.push({ ...doc.data(), docId: doc.id, id: doc.id });
      });
      postedFarmerJobs = list;
      safeStorageSet("agri_farmer_posted_jobs", list);
      window.renderLabourWidget();
    }, err => console.warn("Labour jobs sync notice:", err));
  } else {
    postedFarmerJobs = safeStorageGet("agri_farmer_posted_jobs", []);
    window.renderLabourWidget();
  }
}

function initSpotAlertsListener() {
  if (isSpotListenerActive || !window.db) return;
  isSpotListenerActive = true;

  window.db.collection("spot_alerts").onSnapshot(snapshot => {
    const list = [];
    snapshot.forEach(doc => {
      const d = doc.data() || {};
      list.push({ ...d, id: d.id || doc.id, docId: doc.id });
    });
    liveSpotAlerts = list;
    safeStorageSet("agri_spot_alerts", list);
    window.renderLabourWidget();
  }, err => console.warn("Spot alerts sync notice:", err));
}

// 5. Main Dashboard Renderer
window.renderLabourWidget = function() {
  const container = document.getElementById("labour-jobs-container");
  if (!container) return;

  if (window.db) {
    if (!isJobsListenerActive) initJobsListener();
    if (!isSpotListenerActive) initSpotAlertsListener();
  }

  const dashboard = container.querySelector(".labour-card");
  if (!dashboard) {
    const tpl = document.getElementById("labour-dashboard-template");
    if (!tpl) return;
    container.replaceChildren(tpl.content.cloneNode(true));
  }

  dedupeLabourFilterBars(container);

  const myProf = window.getLabourProfile();

  const dutyBtn = document.getElementById("btn-duty-toggle");
  const dutyText = document.getElementById("duty-toggle-text");
  if (dutyBtn && dutyText) {
    dutyBtn.className = `btn-duty-toggle ${myProf.isDutyOn ? "on" : "off"}`;
    dutyText.textContent = myProf.isDutyOn ? "🟢 డ్యూటీ ON (లైవ్)" : "🔴 డ్యూటీ OFF";
  }

  const dutyOffBox = document.getElementById("labour-duty-off-box");
  const emptyJobsBox = document.getElementById("labour-empty-jobs-box");
  const openJobsList = document.getElementById("labour-open-jobs-list");
  const alertsBadge = document.getElementById("labour-alerts-badge");
  const spotWrapper = document.getElementById("labour-spot-alerts-container");

  if (!myProf.isDutyOn) {
    if (dutyOffBox) dutyOffBox.classList.remove("is-hidden");
    if (emptyJobsBox) emptyJobsBox.classList.add("is-hidden");
    if (openJobsList) openJobsList.replaceChildren();
    if (spotWrapper) spotWrapper.classList.add("is-hidden");
    if (alertsBadge) alertsBadge.textContent = "0 పనులు";
    return;
  }

  ensureLabourLocation();
  if (dutyOffBox) dutyOffBox.classList.add("is-hidden");

  const activeRadius = Number(myProf.radiusKm || 5);
  syncLabourRadiusBar(myProf);
  syncLabourJobFiltersUI();

  // ⚡ A. స్పాట్ అలర్ట్స్ రెండరింగ్
  renderLabourSpotAlerts(spotWrapper, myProf, activeRadius);

  // B. సాధారణ ఓపెన్ పనులు
  const openJobs = postedFarmerJobs
    .map(j => {
      const geo = window.AgriGeo.matchesHyperlocal(j, myProf, activeRadius);
      return { ...j, _distanceKm: geo.distanceKm, _matched: geo.matched };
    })
    .filter(j => {
      const jobKey = j.docId || j.id;
      const radiusOk = labourShowAllJobs ? true : j._matched;
      if (!(j.status === "Open" && !rejectedJobIds.includes(jobKey) && radiusOk)) return false;

      if (labourJobFilters.minWage > 0 && Number(j.wage || 0) < labourJobFilters.minWage) {
        return false;
      }

      return matchesLabourFilterText(j, labourJobFilters);
    })
    .sort((a, b) => (a._distanceKm ?? 999) - (b._distanceKm ?? 999));

  if (alertsBadge) {
    alertsBadge.textContent = labourShowAllJobs
      ? `${openJobs.length} అన్ని పనులు`
      : `${openJobs.length} సమీప పనులు (${activeRadius} km)`;
  }

  const jobCardTpl = document.getElementById("labour-job-card-template");
  if (openJobsList && jobCardTpl) {
    openJobsList.replaceChildren();

    if (openJobs.length === 0) {
      if (emptyJobsBox) emptyJobsBox.classList.remove("is-hidden");
    } else {
      if (emptyJobsBox) emptyJobsBox.classList.add("is-hidden");

      openJobs.forEach(job => {
        const cardNode = jobCardTpl.content.cloneNode(true);
        const card = cardNode.querySelector(".labour-job-card");
        const jobKey = job.docId || job.id;
        const filledCount = job.confirmedLabours ? job.confirmedLabours.length : 0;
        const reqCount = parseInt(job.totalRequired || job.count || 1, 10) || 1;
        const isAlreadyAccepted = Boolean(
          myProf.phone &&
          job.confirmedLabours &&
          job.confirmedLabours.some(l => l.phone === myProf.phone)
        );
        const distBadge = job._distanceKm !== null ? ` (${job._distanceKm} km దూరంలో)` : "";

        card.setAttribute("data-village", job.village || "");
        card.classList.add("job-card-highlight");
        card.querySelector(".labour-job-title").textContent = `🌾 ${job.crop} - ${job.workType}`;
        setBoldLabel(
          card.querySelector(".labour-job-farmer-info"),
          "రైతు: ",
          job.farmerName,
          ` | 📍 గ్రామం: ${job.village || "సమీప గ్రామం"}${distBadge}`
        );
        card.querySelector(".labour-job-schedule").textContent =
          `📅 పని తేదీ: ${job.workDate || job.date || "ఈ రోజు"} | 🛵 ${job.transportNote || "రవాణా కలదు"}`;
        setBoldLabel(
          card.querySelector(".labour-job-quota"),
          "👥 కూలీల కోటా: ",
          `${filledCount} / ${reqCount} భర్తీ అయ్యారు`
        );
        card.querySelector(".labour-job-wage").textContent = `₹${job.wage}/రోజు`;

        const btnAccept = card.querySelector(".btn-job-accept");
        const btnReject = card.querySelector(".btn-job-reject");
        const btnDisabled = card.querySelector(".btn-job-accepted-disabled");

        if (isAlreadyAccepted) {
          if (btnAccept) btnAccept.remove();
          if (btnReject) btnReject.remove();
          if (btnDisabled) btnDisabled.classList.remove("is-hidden");
        } else {
          if (btnAccept) btnAccept.onclick = () => window.acceptFarmerJob(jobKey);
          if (btnReject) btnReject.onclick = () => window.rejectFarmerJob(jobKey);
        }

        openJobsList.appendChild(card);
      });
    }
  }

  // C. ఖరారైన పనులు (Confirmed List)
  renderLabourConfirmedList(myProf);
};

// ⚡ స్పాట్ అలర్ట్స్ లాజిక్ (Transaction Accept + Individual Reject + Auto-hide)
function isSpotHiddenForLabour(spot, myPhone) {
  if (!spot || spot.status !== "URGENT_BROADCAST") return true;
  const key = spot.docId || spot.id;
  if (rejectedSpotIds.includes(key) || rejectedSpotIds.includes(spot.id)) return true;
  if (myPhone && Array.isArray(spot.rejectedBy) && spot.rejectedBy.includes(String(myPhone))) {
    return true;
  }
  return false;
}

window.rejectSpotAlert = async function(spotId) {
  if (!spotId) return;
  if (!rejectedSpotIds.includes(spotId)) {
    rejectedSpotIds.push(spotId);
    safeStorageSet("agri_labour_rejected_spots", rejectedSpotIds);
  }

  const myProf = window.getLabourProfile();
  const phone = String(myProf.phone || "").trim();
  if (window.db && phone && window.firebase?.firestore?.FieldValue) {
    try {
      await window.db.collection("spot_alerts").doc(String(spotId)).update({
        rejectedBy: window.firebase.firestore.FieldValue.arrayUnion(phone)
      });
    } catch (err) {
      console.warn("Spot reject cloud sync notice:", err);
    }
  }

  window.renderLabourWidget();
  agriLabourToast("🚫 స్పాట్ అలర్ట్ తిరస్కరించబడింది.", "info");
};

window.acceptSpotAlert = async function(spot) {
  if (!spot) return;
  const spotId = spot.docId || spot.id;
  const myProf = window.getLabourProfile();
  const phone = String(myProf.phone || "").trim();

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
          acceptedBy: myProf.name || "కూలీ",
          acceptedByPhone: phone || "LABOUR_USER",
          acceptedAt: Date.now()
        });
        return "OK";
      });

      if (outcome === "ALREADY_BOOKED") {
        agriLabourAlert("ఈ అత్యవసర పనిని ఇప్పటికే వేరే కూలీ స్వీకరించారు!", "AgriConnect", "warning");
        liveSpotAlerts = liveSpotAlerts.map(x => (x.docId || x.id) === spotId ? { ...x, status: "ACCEPTED" } : x);
        safeStorageSet("agri_spot_alerts", liveSpotAlerts);
        window.renderLabourWidget();
        return;
      }
    } catch (err) {
      console.warn("Spot transaction error:", err);
    }
  }

  liveSpotAlerts = liveSpotAlerts.map(x =>
    (x.docId || x.id) === spotId ? { ...x, status: "ACCEPTED", acceptedByPhone: phone } : x
  );
  safeStorageSet("agri_spot_alerts", liveSpotAlerts);
  agriLabourToast(`🎉 రైతు ${spot.farmerName} స్పాట్ బుకింగ్ ఖరారైంది!`, "success");
  window.renderLabourWidget();
};

function renderLabourSpotAlerts(wrapper, myProf, activeRadius = 5) {
  if (!wrapper) return;
  const spotTpl = document.getElementById("labour-spot-card-template");
  if (!spotTpl) return;

  const sourceAlerts = (Array.isArray(liveSpotAlerts) && liveSpotAlerts.length > 0)
    ? liveSpotAlerts
    : safeStorageGet("agri_spot_alerts", []);
  const prof = myProf || window.getLabourProfile();
  const myPhone = String(prof.phone || "").trim();
  const radiusKm = Number(activeRadius || prof.radiusKm || 5);

  const labourSpots = (Array.isArray(sourceAlerts) ? sourceAlerts : [])
    .map(a => {
      const geo = window.AgriGeo.matchesHyperlocal(a, prof, radiusKm);
      return { ...a, _distanceKm: geo.distanceKm, _matched: geo.matched };
    })
    .filter(a => {
      if (a.roleTarget !== "LABOUR") return false;
      if (isSpotHiddenForLabour(a, myPhone)) return false;
      return labourShowAllJobs ? true : a._matched;
    });

  if (labourSpots.length === 0) {
    wrapper.classList.add("is-hidden");
    wrapper.replaceChildren();
    return;
  }

  wrapper.classList.remove("is-hidden");
  wrapper.replaceChildren();

  labourSpots.forEach(spot => {
    const card = spotTpl.content.cloneNode(true);
    const spotKey = spot.docId || spot.id;
    const distTxt = spot._distanceKm !== null ? ` • ${spot._distanceKm} km` : "";
    const timeTxt = spot.createdAt || spot.createdAtText || "ఇప్పుడే";

    card.querySelector(".labour-spot-title").textContent = `⚡ అత్యవసర కూలీల అవసరం (${spot.quantity})`;
    card.querySelector(".labour-spot-farmer-info").textContent =
      `రైతు: ${spot.farmerName} (${spot.location}${distTxt}) | సమయం: ${timeTxt}`;
    card.querySelector(".labour-spot-desc").textContent = "📢 తక్షణమే పొలానికి చేరుకోవాలి!";
    card.querySelector(".labour-spot-wage").textContent = `₹${spot.wage}`;

    const acceptBtn = card.querySelector(".btn-spot-accept");
    if (acceptBtn) acceptBtn.onclick = () => window.acceptSpotAlert(spot);

    const actionsEl = card.querySelector(".labour-spot-actions");
    let rejectBtn = card.querySelector(".btn-spot-reject");
    if (!rejectBtn && actionsEl) {
      rejectBtn = document.createElement("button");
      rejectBtn.type = "button";
      rejectBtn.className = "btn-spot-reject";
      rejectBtn.textContent = "❌ తిరస్కరించు";
      actionsEl.appendChild(rejectBtn);
    }
    if (rejectBtn) rejectBtn.onclick = () => window.rejectSpotAlert(spotKey);

    wrapper.appendChild(card);
  });
}

// ఖరారైన పనుల రెండరింగ్ (Regular Confirmed Jobs + Accepted Spot Alerts)
function renderLabourConfirmedList(myProf) {
  const confSec = document.getElementById("labour-confirmed-section");
  const confList = document.getElementById("labour-confirmed-list");
  const confCardTpl = document.getElementById("labour-confirmed-card-template");
  if (!confSec || !confList || !confCardTpl) return;

  const myPhone = String(myProf?.phone || "").trim();

  const myConfirmedJobs = postedFarmerJobs.filter(j =>
    myPhone && j.confirmedLabours && j.confirmedLabours.some(l => String(l.phone || "").trim() === myPhone)
  );

  const spotSource = (typeof liveSpotAlerts !== "undefined" && Array.isArray(liveSpotAlerts) && liveSpotAlerts.length > 0)
    ? liveSpotAlerts
    : safeStorageGet("agri_spot_alerts", []);

  const myAcceptedSpots = (Array.isArray(spotSource) ? spotSource : []).filter(s =>
    s &&
    s.roleTarget === "LABOUR" &&
    s.status === "ACCEPTED" &&
    myPhone &&
    String(s.acceptedByPhone || "").trim() === myPhone
  );

  const totalCount = myConfirmedJobs.length + myAcceptedSpots.length;

  if (totalCount > 0) {
    confSec.classList.remove("is-hidden");
    confList.replaceChildren();

    // 1. Accepted Spot Bookings first
    myAcceptedSpots.forEach(s => {
      const card = confCardTpl.content.cloneNode(true);
      const destQuery = (s.lat && s.lng)
        ? `${s.lat},${s.lng}`
        : encodeURIComponent(s.village || s.location || myProf.village || "");

      card.querySelector(".labour-confirmed-title").textContent =
        `⚡ స్పాట్ బుకింగ్ - ${s.quantity || "అత్యవసర పని"} (ఖరారైంది)`;
      setBoldLabel(
        card.querySelector(".labour-confirmed-sub"),
        "రైతు: ",
        s.farmerName || "రైతు",
        ` (${s.village || s.location || "స్థానిక పరిధి"}) | వేతనం: ₹${s.wage || 0}`
      );
      card.querySelector(".labour-cbtn-call").href = `tel:${s.farmerPhone || ""}`;
      card.querySelector(".labour-cbtn-wa").href = `https://wa.me/91${s.farmerPhone || ""}`;
      card.querySelector(".labour-cbtn-map").href = `https://www.google.com/maps/dir/?api=1&destination=${destQuery}`;

      confList.appendChild(card);
    });

    // 2. Regular Confirmed Jobs
    myConfirmedJobs.forEach(c => {
      const card = confCardTpl.content.cloneNode(true);
      const destQuery = (c.lat && c.lng) ? `${c.lat},${c.lng}` : encodeURIComponent(c.village || myProf.village || "");
      card.querySelector(".labour-confirmed-title").textContent = `${c.crop} - ${c.workType} (📅 ${c.workDate || c.date})`;
      setBoldLabel(
        card.querySelector(".labour-confirmed-sub"),
        "రైతు: ",
        c.farmerName,
        ` (${c.village || "స్థానిక పరిధి"}) | వేతనం: ₹${c.wage}/రోజు`
      );
      card.querySelector(".labour-cbtn-call").href = `tel:${c.farmerPhone}`;
      card.querySelector(".labour-cbtn-wa").href = `https://wa.me/91${c.farmerPhone}`;
      card.querySelector(".labour-cbtn-map").href = `https://www.google.com/maps/dir/?api=1&destination=${destQuery}`;

      confList.appendChild(card);
    });
  } else {
    confSec.classList.add("is-hidden");
    confList.replaceChildren();
  }
}

// 6. Accept / Reject Handlers
window.acceptFarmerJob = async function(jobId) {
  const myProf = window.getLabourProfile();
  if (!myProf.phone) {
    agriLabourAlert("దయచేసి ముందుగా మొబైల్ నంబర్‌తో లాగిన్ అవ్వండి.", "AgriConnect", "warning");
    return;
  }

  const targetJob = postedFarmerJobs.find(j => (j.docId || j.id) === jobId || j.id === jobId);
  if (!targetJob) return;

  const currentList = Array.isArray(targetJob.confirmedLabours) ? [...targetJob.confirmedLabours] : [];
  if (currentList.some(l => l.phone === myProf.phone)) {
    agriLabourAlert("మీరు ఇప్పటికే ఈ పనిని ఒప్పుకున్నారు.", "AgriConnect", "info");
    return;
  }

  currentList.push({
    name: myProf.name,
    phone: myProf.phone,
    acceptedAt: Date.now()
  });

  const reqCount = parseInt(targetJob.totalRequired || targetJob.count || 1, 10) || 1;
  const isFull = currentList.length >= reqCount;
  const updatePayload = {
    confirmedLabours: currentList,
    status: isFull ? "Filled" : "Open"
  };

  const firestoreDocId = targetJob.docId || targetJob.id;
  if (window.db && firestoreDocId && !firestoreDocId.startsWith("job_") && !firestoreDocId.startsWith("JOB-")) {
    try {
      await window.db.collection("farmer_posted_jobs").doc(firestoreDocId).update(updatePayload);
    } catch (err) {
      console.warn("Firestore job accept update error:", err);
    }
  }

  Object.assign(targetJob, updatePayload);
  safeStorageSet("agri_farmer_posted_jobs", postedFarmerJobs);

  window.renderLabourWidget();
  if (typeof window.renderFarmerWidget === "function") window.renderFarmerWidget();

  if (typeof speakTeluguText === "function") {
    speakTeluguText("పని ఖరారైంది! రైతు వివరాలు మీ స్క్రీన్‌లో చేర్చబడ్డాయి.");
  }
  agriLabourToast("🎉 పని ఖరారైంది! రైతు వివరాలు చేర్చబడ్డాయి.", "success");
};

window.rejectFarmerJob = function(jobId) {
  if (!rejectedJobIds.includes(jobId)) {
    rejectedJobIds.push(jobId);
    safeStorageSet("agri_labour_rejected_jobs", rejectedJobIds);
  }
  window.renderLabourWidget();
  agriLabourToast("⏭️ పని దాటవేయబడింది.", "info");
};

window.filterLabourJobsByLocation = function() {
  window.renderLabourWidget();
};

// 7. Profile Modal Handlers
window.openLabourProfileModal = function() {
  let modal = document.getElementById("labourProfileModal");
  if (!modal) {
    const tpl = document.getElementById("labour-profile-modal-template");
    if (tpl) {
      document.body.appendChild(tpl.content.cloneNode(true));
      modal = document.getElementById("labourProfileModal");
    }
  }

  const prof = window.getLabourProfile();
  document.getElementById("lpf_name").value = prof.name;
  document.getElementById("lpf_phone").value = prof.phone;
  document.getElementById("lpf_village").value = prof.village;
  document.getElementById("lpf_count").value = prof.gangCount || 1;
  document.getElementById("lpf_wage").value = prof.wage || 450;
  document.getElementById("lpf_trans").value = prof.ownTransport ? "yes" : "no";

  const allSkills = ["వరి నాట్లు", "కలుపు తీత", "పంట కోత", "మందు స్ప్రేయింగ్", "పత్తి ఏరడం", "మొక్కజొన్న పనులు"];
  const skillsBox = document.getElementById("lpm-skills-box");
  if (skillsBox) {
    skillsBox.replaceChildren();
    allSkills.forEach(s => {
      const label = document.createElement("label");
      label.className = "lpm-skill-item";

      const input = document.createElement("input");
      input.type = "checkbox";
      input.name = "labour_skills";
      input.value = s;
      if (prof.skills && prof.skills.includes(s)) input.checked = true;

      label.appendChild(input);
      label.appendChild(document.createTextNode(s));
      skillsBox.appendChild(label);
    });
  }

  if (modal) modal.classList.remove("is-hidden");
};

window.closeLabourProfileModal = function() {
  const modal = document.getElementById("labourProfileModal");
  if (modal) modal.classList.add("is-hidden");
};

window.handleLabourProfileSubmit = function(e) {
  e.preventDefault();

  const checkboxes = document.querySelectorAll('input[name="labour_skills"]:checked');
  const selectedSkills = Array.from(checkboxes).map(cb => cb.value);

  const prev = window.getLabourProfile();
  const updated = {
    ...prev,
    name: document.getElementById("lpf_name").value.trim(),
    phone: document.getElementById("lpf_phone").value.trim(),
    village: document.getElementById("lpf_village").value.trim(),
    gangCount: parseInt(document.getElementById("lpf_count").value, 10) || 1,
    wage: parseFloat(document.getElementById("lpf_wage").value) || 450,
    ownTransport: document.getElementById("lpf_trans").value === "yes",
    skills: selectedSkills.length ? selectedSkills : ["వ్యవసాయ పనులు"]
  };

  window.saveLabourProfile(updated);
  window.closeLabourProfileModal();

  if (typeof speakTeluguText === "function") {
    speakTeluguText("మీ కూలీ వివరాలు అప్‌డేట్ అయ్యాయి.");
  }
  agriLabourToast("✅ కూలీ ప్రొఫైల్ అప్‌డేట్ అయింది!", "success");
};
