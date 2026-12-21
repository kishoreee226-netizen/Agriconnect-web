// control/admin-hub.js - Complete Modular Admin Controller (Firebase Auth + admins/{uid} Guard)

window.AdminHub = (function() {
  const ADMIN_UNLOCK_KEY = 'agri_admin_unlocked';

  let state = {
    users: [],
    tickets: [],
    rawTickets: [],
    feedbacks: [],
    items: [],
    walletReqs: [],
    posts: [],
    bookings: [],
    spotAlerts: [],
    currentTab: 'FARMER'
  };

  let latestGlobalVersion = "";
  let unsubscribers = [];
  let globalControlUnsub = null;
  let authListenerBound = false;
  let activeAdminVerified = false;
  let isUnlocking = false;
  let authGeneration = 0;
  let syncDebounceTimer = null;

  function escapeHtml(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeMediaUrl(url) {
    const raw = String(url || '').trim();
    if (!raw) return '';
    if (
      raw.startsWith('https://') ||
      raw.startsWith('http://') ||
      raw.startsWith('data:image/')
    ) {
      return raw;
    }
    return '';
  }

  function getDB() {
    if (window.db && typeof window.db.collection === 'function') return window.db;
    if (typeof firebase !== 'undefined' && firebase.firestore) {
      window.db = firebase.firestore();
      return window.db;
    }
    return null;
  }

  function getAuth() {
    if (typeof firebase !== 'undefined' && firebase.auth) {
      return firebase.auth();
    }
    return null;
  }

  function hasSessionUnlockFlag() {
    try {
      return sessionStorage.getItem(ADMIN_UNLOCK_KEY) === '1';
    } catch (e) {
      return false;
    }
  }

  function setSessionUnlockFlag(active) {
    try {
      if (active) sessionStorage.setItem(ADMIN_UNLOCK_KEY, '1');
      else sessionStorage.removeItem(ADMIN_UNLOCK_KEY);
    } catch (e) {}
  }

  function normalizeRole(raw) {
    const r = String(raw || 'FARMER').toUpperCase().trim();
    if (r.includes('LABOUR')) return 'LABOUR';
    if (r.includes('PROVIDER') || r === 'EQUIPMENT' || r === 'TRANSPORT' || r === 'SEEDS') return 'PROVIDER';
    return 'FARMER';
  }

  function isUserOnlineRecently(u) {
    if (!u.isOnline || !u.lastSeen) return false;
    const diffMs = Date.now() - new Date(u.lastSeen).getTime();
    return diffMs >= 0 && diffMs < 3 * 60 * 1000;
  }

  function getProDaysLeft(user) {
    if (!user || !user.proExpiryDate) return null;
    const exp = new Date(user.proExpiryDate);
    if (isNaN(exp.getTime())) return null;
    const diffMs = exp.getTime() - Date.now();
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  }

  function formatShortDate(iso) {
    if (!iso) return '-';
    try {
      return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch (e) {
      return '-';
    }
  }

  function formatLastSeen(iso) {
    if (!iso) return 'తెలియదు';
    try {
      return new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return '-';
    }
  }

  function buildWhatsAppLink(phone, text) {
    const cleanPhone = String(phone || '').replace(/\D/g, '');
    if (cleanPhone.length < 10) return '#';
    const fullPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    return `https://api.whatsapp.com/send?phone=${fullPhone}&text=${encodeURIComponent(text)}`;
  }

  function setAuthError(msg) {
    const el = document.getElementById('adminAuthError');
    if (!el) return;
    if (msg) {
      el.textContent = msg;
      el.classList.remove('hidden');
    } else {
      el.textContent = '';
      el.classList.add('hidden');
    }
  }

  function setWriteButtonsEnabled(enabled) {
    document.querySelectorAll('[data-admin-write]').forEach((btn) => {
      btn.disabled = !enabled;
    });
  }

  function cleanupListeners() {
    clearTimeout(syncDebounceTimer);
    unsubscribers.forEach(fn => { try { fn(); } catch (e) {} });
    unsubscribers = [];
    if (globalControlUnsub) {
      try { globalControlUnsub(); } catch (e) {}
      globalControlUnsub = null;
    }
  }

  function applyGlobalControlConfig(cfg = {}) {
    const appBadge = document.getElementById('appStatusBadge');
    const noticeBadge = document.getElementById('noticeStatusBadge');
    const verBadge = document.getElementById('versionStatusBadge');

    if (appBadge) {
      if (cfg.isAppPaused) {
        appBadge.textContent = "⏸️ PAUSED";
        appBadge.className = "status-pill status-paused";
        const reasonEl = document.getElementById('pauseReasonInput');
        if (reasonEl && cfg.pauseMessage) reasonEl.value = cfg.pauseMessage;
      } else {
        appBadge.textContent = "● LIVE";
        appBadge.className = "status-pill status-live";
      }
    }

    if (noticeBadge) {
      if (cfg.globalNoticeActive && cfg.globalNoticeText) {
        const tgt = cfg.globalNoticeTarget || 'ALL';
        noticeBadge.textContent = `● ${tgt}`;
        noticeBadge.className = "status-pill status-live";
        const noticeInput = document.getElementById('globalNoticeInput');
        if (noticeInput) noticeInput.value = cfg.globalNoticeText;
        const sel = document.getElementById('noticeTargetSelect');
        if (sel) sel.value = tgt;
      } else {
        noticeBadge.textContent = "OFF";
        noticeBadge.className = "status-pill";
      }
    }

    const rawVer = cfg.appVersion || cfg.version || cfg.latestVersion || cfg.LatestVersion || '';
    const pushedAt = cfg.lastUpdatePushedAt || cfg.LastUpdatePushedAt || '';
    if (rawVer) {
      latestGlobalVersion = String(rawVer).trim();
      if (verBadge) {
        verBadge.textContent = pushedAt
          ? `${latestGlobalVersion} (${formatLastSeen(pushedAt)})`
          : latestGlobalVersion;
      }
      const verInput = document.getElementById('appVersionInput');
      if (verInput && document.activeElement !== verInput) {
        verInput.value = latestGlobalVersion;
      }
    }
  }

  function showLoginUI() {
    activeAdminVerified = false;
    setWriteButtonsEnabled(false);
    cleanupListeners();
    document.getElementById('adminDashboardSection')?.classList.add('hidden');
    document.getElementById('adminLoginSection')?.classList.remove('hidden');
    if (window.location.hash === '#dashboard') {
      try {
        history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch (e) {}
    }
  }

  function showDashboardUI() {
    activeAdminVerified = true;
    setWriteButtonsEnabled(true);
    setAuthError('');
    document.getElementById('adminLoginSection')?.classList.add('hidden');
    document.getElementById('adminDashboardSection')?.classList.remove('hidden');
    if (window.location.hash !== '#dashboard') {
      try {
        history.pushState({ adminUnlocked: true }, '', '#dashboard');
      } catch (e) {}
    }
    init();
  }

  async function checkAdminRecord(uid) {
    const db = getDB();
    if (!db || !uid) return false;
    const snap = await db.collection('admins').doc(uid).get();
    return snap.exists && snap.data()?.active === true;
  }

  async function ensureActiveAdmin() {
    const auth = getAuth();
    const user = auth?.currentUser;
    if (!user || !hasSessionUnlockFlag()) {
      showLoginUI();
      alert("దయచేసి ముందుగా Admin ఖాతాతో లాగిన్ అవ్వండి.");
      return false;
    }
    try {
      const ok = await checkAdminRecord(user.uid);
      if (!ok) {
        authGeneration += 1;
        setSessionUnlockFlag(false);
        try { await auth.signOut(); } catch (e) {}
        showLoginUI();
        setAuthError("ఈ ఖాతాకు active admin అనుమతి లేదు.");
        alert("మీ Admin అనుమతి నిలిపివేయబడింది.");
        return false;
      }
      activeAdminVerified = true;
      return true;
    } catch (err) {
      console.error("Admin check failed:", err);
      alert("Admin అనుమతి తనిఖీలో సమస్య ఏర్పడింది.");
      return false;
    }
  }

  async function unlock() {
    if (isUnlocking) return;
    const auth = getAuth();
    if (!auth) {
      alert("Firebase Auth SDK లోడ్ కాలేదు.");
      return;
    }
    const email = document.getElementById('adminEmailInput')?.value.trim() || '';
    const password = document.getElementById('adminPasswordInput')?.value || '';
    const btn = document.getElementById('adminLoginBtn');

    if (!email || !password) {
      setAuthError("దయచేసి Admin Email మరియు Password నమోదు చేయండి.");
      return;
    }

    isUnlocking = true;
    setAuthError('');
    const origBtnText = btn ? btn.textContent : '';
    if (btn) {
      btn.disabled = true;
      btn.textContent = "లాగిన్ అవుతోంది...";
    }
    const gen = ++authGeneration;

    try {
      const cred = await auth.signInWithEmailAndPassword(email, password);
      if (gen !== authGeneration) return;

      const ok = await checkAdminRecord(cred.user.uid);
      if (gen !== authGeneration) return;

      if (!ok) {
        authGeneration += 1;
        setSessionUnlockFlag(false);
        try { await auth.signOut(); } catch (e) {}
        showLoginUI();
        setAuthError("ఈ ఖాతాకు active admin అనుమతి లేదు.");
        return;
      }

      setSessionUnlockFlag(true);
      const passInput = document.getElementById('adminPasswordInput');
      if (passInput) passInput.value = '';
      showDashboardUI();
    } catch (err) {
      console.error("Admin login error:", err);
      if (gen === authGeneration) {
        setAuthError("లాగిన్ విఫలమైంది. దయచేసి ఇమెయిల్ మరియు పాస్‌వర్డ్ తనిఖీ చేయండి.");
      }
    } finally {
      isUnlocking = false;
      if (btn) {
        btn.disabled = false;
        btn.textContent = origBtnText || "కంట్రోల్ ప్యానెల్ తెరవండి";
      }
    }
  }

  async function lock() {
    authGeneration += 1;
    activeAdminVerified = false;
    setSessionUnlockFlag(false);
    cleanupListeners();
    showLoginUI();

    const auth = getAuth();
    if (auth?.currentUser) {
      try {
        await auth.signOut();
      } catch (e) {}
    }
  }

    function bindAuthGuard() {
    if (authListenerBound) return;
    const auth = getAuth();
    const db = getDB();
    if (!auth || !db) {
      setTimeout(bindAuthGuard, 300);
      return;
    }
    authListenerBound = true;

    window.addEventListener('popstate', () => {
      if (activeAdminVerified || hasSessionUnlockFlag()) {
        lock();
      } else {
        showLoginUI();
      }
    });

    window.addEventListener('pageshow', async (event) => {
      const currentUser = auth.currentUser;
      if (event.persisted || !hasSessionUnlockFlag() || !currentUser || !activeAdminVerified) {
        showLoginUI();
        return;
      }
      const gen = authGeneration;
      try {
        const ok = await checkAdminRecord(currentUser.uid);
        if (gen !== authGeneration) return;
        if (!ok) {
          await lock();
          setAuthError("Admin access revoked. దయచేసి మళ్ళీ లాగిన్ అవ్వండి.");
        }
      } catch (e) {
        if (gen === authGeneration) showLoginUI();
      }
    });

    window.addEventListener('pagehide', () => {
      authGeneration += 1;
      activeAdminVerified = false;
      setSessionUnlockFlag(false);
      cleanupListeners();
      if (auth.currentUser) {
        auth.signOut().catch(() => {});
      }
      showLoginUI();
    });

    const form = document.getElementById('adminAuthForm');
    if (form && !form.dataset.bound) {
      form.dataset.bound = 'true';
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        unlock();
      });
    }

    auth.onAuthStateChanged(async (user) => {
      if (isUnlocking) return;
      if (activeAdminVerified && user && auth.currentUser?.uid === user.uid && hasSessionUnlockFlag()) {
        return;
      }
      const gen = ++authGeneration;
      if (!user || !hasSessionUnlockFlag()) {
        activeAdminVerified = false;
        showLoginUI();
        return;
      }
      try {
        const ok = await checkAdminRecord(user.uid);
        if (gen !== authGeneration) return;
        if (!ok) {
          activeAdminVerified = false;
          setSessionUnlockFlag(false);
          try { await auth.signOut(); } catch (e) {}
          if (gen !== authGeneration) return;
          showLoginUI();
          setAuthError("Admin access revoked. దయచేసి మళ్ళీ లాగిన్ అవ్వండి.");
          return;
        }
        showDashboardUI();
      } catch (err) {
        console.error("Auth state verification error:", err);
        if (gen === authGeneration) {
          activeAdminVerified = false;
          showLoginUI();
        }
      }
    });
  }

  function init() {
    const db = getDB();
    if (!db || !activeAdminVerified) {
      if (!db) setTimeout(init, 400);
      return;
    }
    listenGlobalControls(db);
    db.collection('app_controls').doc('global').get()
      .then((snap) => {
        if (snap.exists) applyGlobalControlConfig(snap.data() || {});
      })
      .catch((err) => console.warn("Global controls initial fetch:", err));

    if (unsubscribers.length === 0) {
      loadAllData();
    }
  }

  function listenGlobalControls(db) {
    if (globalControlUnsub) {
      try { globalControlUnsub(); } catch (e) {}
      globalControlUnsub = null;
    }
    globalControlUnsub = db.collection('app_controls').doc('global').onSnapshot((doc) => {
      const cfg = doc.exists ? doc.data() : {};
      applyGlobalControlConfig(cfg);
    }, (err) => {
      console.error("Global controls listener:", err);
      const verBadge = document.getElementById('versionStatusBadge');
      if (verBadge) verBadge.textContent = "SYNC ERR";
    });
  }

  async function setAppPause(shouldPause) {
    if (!(await ensureActiveAdmin())) return;
    const db = getDB();
    if (!db) return;
    const reason = document.getElementById('pauseReasonInput')?.value.trim() ||
      "యాప్‌లో కొత్త అప్‌డేట్స్ జరుగుతున్నాయి. దయచేసి కొద్దిసేపటి తర్వాత మళ్ళీ ప్రయత్నించండి.";
    try {
      await db.collection('app_controls').doc('global').set({
        isAppPaused: shouldPause,
        pauseMessage: reason,
        updatedAt: new Date().toISOString()
      }, { merge: true });
      alert(shouldPause ? "⏸️ యాప్ తాత్కాలికంగా లాక్ చేయబడింది!" : "▶️ యాప్ తిరిగి ప్రారంభించబడింది (LIVE)!");
    } catch (err) {
      console.error("Set app pause error:", err);
      alert("❌ యాప్ స్టేటస్ మార్చడంలో సమస్య: " + err.message);
    }
  }

  async function updateGlobalNotice(isActive) {
    if (!(await ensureActiveAdmin())) return;
    const db = getDB();
    if (!db) return;
    const text = document.getElementById('globalNoticeInput')?.value.trim() || "";
    const target = document.getElementById('noticeTargetSelect')?.value || 'ALL';
    if (isActive && !text) {
      alert("దయచేసి నోటిఫికేషన్ సందేశం నమోదు చేయండి.");
      return;
    }
    try {
      await db.collection('app_controls').doc('global').set({
        globalNoticeActive: isActive,
        globalNoticeTarget: isActive ? target : "ALL",
        globalNoticeText: isActive ? text : "",
        updatedAt: new Date().toISOString()
      }, { merge: true });
      const msg = isActive ? `📢 నోటిఫికేషన్ (${target}) కు పంపబడింది!` : "నోటిఫికేషన్ ఆపివేయబడింది.";
      if (typeof window.showAgriToast === "function") window.showAgriToast(msg, "success");
      else alert(msg);
    } catch (err) {
      console.error("Update global notice error:", err);
      const errMsg = "❌ నోటిఫికేషన్ అప్‌డేట్ సమస్య: " + err.message;
      if (typeof window.showAgriToast === "function") window.showAgriToast(errMsg, "error");
      else alert(errMsg);
    }
  }

  async function pushAppUpdate() {
    if (!(await ensureActiveAdmin())) return;
    const db = getDB();
    if (!db) return;
    const rawInput = document.getElementById('appVersionInput')?.value.trim() || "";
    if (!rawInput) {
      alert("దయచేసి కొత్త వెర్షన్ నంబర్ (ఉదా: v3.2.0) నమోదు చేయండి.");
      return;
    }

    const ver = rawInput.startsWith('v') || rawInput.startsWith('V')
      ? `v${rawInput.slice(1)}`
      : `v${rawInput}`;

    const confirmFn = typeof window.showAgriConfirm === "function"
      ? window.showAgriConfirm
      : (msg) => Promise.resolve(window.confirm(msg));

    const confirmMsg = (latestGlobalVersion && ver === latestGlobalVersion)
      ? `ప్రస్తుత వెర్షన్ కూడా "${ver}" గానే ఉంది.\nఅయినా మళ్ళీ Force Push చేయాలా? (ముందు sw.js లో CACHE_VERSION అప్‌లోడ్ అయిందో నిర్ధారించుకోండి)`
      : `🚀 వెర్షన్ ${ver} అప్‌డేట్ అలర్ట్ అందరు యూజర్లకు పంపాలా?\n(ముందు sw.js లో CACHE_VERSION = '${ver}' అప్‌లోడ్ అయిందో నిర్ధారించుకోండి)`;

    const ok = await confirmFn(confirmMsg);
    if (!ok) return;

    const nowIso = new Date().toISOString();
    const pushId = `${ver}-${Date.now()}`;

    try {
      await db.collection('app_controls').doc('global').set({
        appVersion: ver,
        version: ver,
        latestVersion: ver,
        updatePushId: pushId,
        lastUpdatePushedAt: nowIso,
        updatedAt: nowIso
      }, { merge: true });

      latestGlobalVersion = ver;
      const verBadge = document.getElementById('versionStatusBadge');
      if (verBadge) {
        verBadge.textContent = `${ver} (${formatLastSeen(nowIso)})`;
      }

      const syncMsg = `✅ వెర్షన్ ${ver} పుష్ అయింది! (sw.js CACHE_VERSION కూడా అప్‌లోడ్ అయిందో చెక్ చేయండి)`;
      if (typeof window.showAgriToast === "function") {
        window.showAgriToast(syncMsg, "success");
      } else {
        alert(syncMsg);
      }
    } catch (err) {
      console.error("Push app update error:", err);
      const errMsg = "❌ అప్‌డేట్ Push సమస్య: " + err.message;
      if (typeof window.showAgriToast === "function") {
        window.showAgriToast(errMsg, "error");
      } else {
        alert(errMsg);
      }
    }
  }

  function loadAllData() {
    const db = getDB();
    if (!db || !activeAdminVerified) return;

    cleanupListeners();

    const runSyncNow = () => {
      if (!activeAdminVerified) return;
      const roleMap = {};
      state.users.forEach(u => {
        if (u.phone) roleMap[String(u.phone).trim()] = normalizeRole(u.roleType || u.role);
      });

      state.tickets = (state.rawTickets || []).map(t => {
        const tPhone = String(t.phone || '').trim();
        return {
          ...t,
          senderPhone: tPhone,
          senderRole: t.role ? normalizeRole(t.role) : (roleMap[tPhone] || 'FARMER'),
          ticketStatus: (t.status === 'SOLVED') ? 'SOLVED' : 'PENDING'
        };
      });

      updateKPIs();
      renderVillageStats();
      render();
    };

    const scheduleSync = () => {
      clearTimeout(syncDebounceTimer);
      syncDebounceTimer = setTimeout(runSyncNow, 60);
    };

    const unsubUsers = db.collection('users').onSnapshot((uSnap) => {
      if (!activeAdminVerified) return;
      state.users = uSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      scheduleSync();
    }, (err) => {
      console.error("Users live sync error:", err);
      const el = document.getElementById('adminContentList');
      if (el) el.innerHTML = `<p style="color:red;">డేటా లోడ్ చేయడంలో సమస్య: ${escapeHtml(err.message)}</p>`;
    });

    const unsubTickets = db.collection('support_tickets').onSnapshot((tSnap) => {
      if (!activeAdminVerified) return;
      state.rawTickets = tSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      scheduleSync();
    }, (err) => console.error("Tickets live sync error:", err));

    const unsubFeedbacks = db.collection('feedbacks').onSnapshot((fSnap) => {
      if (!activeAdminVerified) return;
      state.feedbacks = fSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      scheduleSync();
    }, (err) => console.error("Feedbacks live sync error:", err));

    const unsubItems = db.collection('provider_items').onSnapshot((iSnap) => {
      if (!activeAdminVerified) return;
      state.items = iSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      scheduleSync();
    }, (err) => console.error("Items live sync error:", err));

    const unsubWallet = db.collection('wallet_requests').onSnapshot((wSnap) => {
      if (!activeAdminVerified) return;
      state.walletReqs = wSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      scheduleSync();
    }, (err) => console.error("Wallet requests sync error:", err));

    const unsubPosts = db.collection('farmer_posted_jobs').onSnapshot((pSnap) => {
      if (!activeAdminVerified) return;
      state.posts = pSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      state.posts.sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
      scheduleSync();
    }, (err) => console.error("Farmer posts sync error:", err));

    const unsubBookings = db.collection('farmer_bookings').onSnapshot((bSnap) => {
      if (!activeAdminVerified) return;
      state.bookings = bSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      scheduleSync();
    }, (err) => console.error("Bookings sync error:", err));

    const unsubSpots = db.collection('spot_alerts').onSnapshot((snap) => {
      if (!activeAdminVerified) return;
      state.spotAlerts = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      state.spotAlerts.sort((a, b) => (b.id || '').localeCompare(a.id || ''));
      scheduleSync();
    }, (err) => console.warn("Spot alerts listener:", err));

    unsubscribers.push(unsubUsers, unsubTickets, unsubFeedbacks, unsubItems, unsubWallet, unsubPosts, unsubBookings, unsubSpots);
  }

  function updateKPIs() {
    const farmers = state.users.filter(u => normalizeRole(u.roleType || u.role) === 'FARMER');
    const labour = state.users.filter(u => normalizeRole(u.roleType || u.role) === 'LABOUR');
    const providers = state.users.filter(u => normalizeRole(u.roleType || u.role) === 'PROVIDER');
    const onlineCount = state.users.filter(isUserOnlineRecently).length;

    const solved = state.tickets.filter(t => t.ticketStatus === 'SOLVED').length;
    const pending = state.tickets.filter(t => t.ticketStatus === 'PENDING').length;

    const activeProUsers = state.users.filter(u => {
      if (!u.isPro) return false;
      const daysLeft = getProDaysLeft(u);
      return daysLeft === null || daysLeft >= 0;
    });

    const onlinePill = document.getElementById('onlineUsersPill');
    if (onlinePill) onlinePill.textContent = `🟢 ${onlineCount}`;

    const setText = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.innerText = val;
    };

    setText('statUsers', state.users.length);
    setText('statPro', activeProUsers.length);
    setText('statTicketsTotal', state.tickets.length);
    setText('statTicketsSolved', solved);
    setText('statTicketsPending', pending);
    setText('statFeedbacks', state.feedbacks.length);

    setText('cnt-FARMER', farmers.length);
    setText('cnt-LABOUR', labour.length);
    setText('cnt-PROVIDER', providers.length);
    setText('cnt-TICKETS', state.tickets.length);
    setText('cnt-FEEDBACKS', state.feedbacks.length);
    setText('cnt-ITEMS', state.items.length);
    setText('cnt-WALLET', state.walletReqs.filter(w => w.status === 'PENDING').length);
    setText('cnt-POSTS', state.posts.length);
    setText('cnt-BOOKINGS', state.bookings.length);
    setText('cnt-SPOTS', (state.spotAlerts || []).length);

    const approvedDeposits = state.walletReqs
      .filter(w => w.type === 'DEPOSIT' && w.status === 'APPROVED')
      .reduce((sum, w) => sum + (Number(w.amount) || 0), 0);

    const pendingWithdraws = state.walletReqs
      .filter(w => w.type !== 'DEPOSIT' && w.status === 'PENDING')
      .reduce((sum, w) => sum + (Number(w.amount) || 0), 0);

    const MONTHLY_PRO_PRICE = 99;
    const YEARLY_PRO_PRICE = 499;
    const subRevenue = activeProUsers.reduce((sum, u) => {
      if (u.proAmount || u.subscriptionAmount) {
        return sum + (Number(u.proAmount || u.subscriptionAmount) || 0);
      }
      const days = Number(u.proPlanDays) || 30;
      return sum + (days >= 300 ? YEARLY_PRO_PRICE : MONTHLY_PRO_PRICE);
    }, 0);

    setText('statTotalDeposits', `₹${approvedDeposits.toLocaleString('en-IN')}`);
    setText('statPendingWithdraws', `₹${pendingWithdraws.toLocaleString('en-IN')}`);
    setText('statSubRevenue', `₹${subRevenue.toLocaleString('en-IN')}`);
  }

  function renderVillageStats() {
    const strip = document.getElementById('villageStatsStrip');
    if (!strip) return;

    const counts = {};
    state.users.forEach(u => {
      const v = String(u.village || '').trim();
      if (v) {
        const key = v.charAt(0).toUpperCase() + v.slice(1).toLowerCase();
        counts[key] = (counts[key] || 0) + 1;
      }
    });

    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
    if (!sorted.length) {
      strip.innerHTML = `<span class="village-strip-title">📍 టాప్ గ్రామాలు:</span><span class="village-chip">డేటా లేదు</span>`;
      return;
    }

    strip.innerHTML = `<span class="village-strip-title">📍 టాప్ గ్రామాలు:</span>` +
      sorted.map(([village, cnt]) => `<span class="village-chip">${escapeHtml(village)} (${cnt})</span>`).join('');
  }

  function exportCSV(type = 'USERS') {
    let rows = [];
    const dateTag = new Date().toISOString().slice(0, 10);
    const fileName = `AgriConnect_${type}_${dateTag}.csv`;
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

    if (type === 'USERS') {
      rows.push(["Name", "Phone", "Role", "SubCategory", "Village", "PIN", "IsPro", "ProExpiry", "IsVerified", "IsBlocked", "LastSeen"]);
      state.users.forEach(u => {
        rows.push([
          u.name || '', u.phone || '', normalizeRole(u.roleType || u.role), u.providerType || '',
          u.village || '', u.pin || '', u.isPro ? "YES" : "NO", formatShortDate(u.proExpiryDate),
          u.isVerified ? "YES" : "NO", u.isBlocked ? "YES" : "NO", formatLastSeen(u.lastSeen)
        ]);
      });
    } else if (type === 'POSTS') {
      rows.push(["Farmer Name", "Farmer Phone", "Village", "Crop", "Work Type", "Date", "Wage", "Required", "Accepted Count"]);
      state.posts.forEach(p => {
        rows.push([
          p.farmerName || '', p.farmerPhone || '', p.village || '', p.crop || '', p.workType || '',
          p.workDate || p.date || '', p.wage || 0, p.totalRequired || p.count || 1, (p.confirmedLabours || []).length
        ]);
      });
    } else if (type === 'BOOKINGS') {
      rows.push(["Item Name", "Rate", "Farmer Name", "Farmer Phone", "Village", "Owner Name", "Owner Phone", "Date", "Duration", "Status"]);
      state.bookings.forEach(b => {
        rows.push([
          b.itemName || '', b.rate || '', b.farmerName || '', b.farmerPhone || '', b.village || '',
          b.ownerName || '', b.providerPhone || b.phone || '', b.date || '', b.duration || '', b.status || ''
        ]);
      });
    } else if (type === 'WALLET') {
      rows.push(["Type", "Name", "Phone", "Role", "Amount", "UTR / UPI ID", "Status"]);
      state.walletReqs.forEach(w => {
        rows.push([
          w.type || '', w.name || '', w.phone || '', w.role || '', w.amount || 0,
          w.type === 'DEPOSIT' ? (w.utr || '') : (w.upiId || ''), w.status || ''
        ]);
      });
    } else if (type === 'SPOTS') {
      rows.push(["Alert ID", "Service Type", "Quantity", "Wage", "Farmer Name", "Farmer Phone", "Location", "Time", "Status"]);
      (state.spotAlerts || []).forEach(s => {
        rows.push([
          s.id || '', s.roleTarget || '', s.quantity || '', s.wage || 0, s.farmerName || '',
          s.farmerPhone || '', s.location || '', s.createdAtText || s.createdAt || '', s.status || ''
        ]);
      });
    }

    if (rows.length <= 1) {
      alert("ఎక్స్‌పోర్ట్ చేయడానికి ఈ విభాగంలో డేటా లేదు.");
      return;
    }

    const csvContent = "\uFEFF" + rows.map(r => r.map(esc).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function switchTab(tab, btn) {
    state.currentTab = tab;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');

    const searchInput = document.getElementById('searchQueryInput');
    const userPlanFilter = document.getElementById('userPlanFilter');
    const ticketRoleFilter = document.getElementById('ticketRoleFilter');
    const ticketStatusFilter = document.getElementById('ticketStatusFilter');

    if (searchInput) searchInput.value = '';

    const isUserTab = (tab === 'FARMER' || tab === 'LABOUR' || tab === 'PROVIDER');
    userPlanFilter?.classList.toggle('hidden', !isUserTab);
    ticketRoleFilter?.classList.toggle('hidden', tab !== 'TICKETS');
    ticketStatusFilter?.classList.toggle('hidden', tab !== 'TICKETS');

    if (searchInput) {
      if (isUserTab) searchInput.placeholder = "🔍 పేరు, మొబైల్ నంబర్, లేదా గ్రామం ద్వారా వెతకండి...";
      else if (tab === 'TICKETS') searchInput.placeholder = "🔍 పేరు, ఫోన్ నంబర్, లేదా సమస్య ద్వారా వెతకండి...";
      else if (tab === 'FEEDBACKS') searchInput.placeholder = "🔍 అభిప్రాయాలు లేదా పేరు ద్వారా వెతకండి...";
      else if (tab === 'WALLET') searchInput.placeholder = "🔍 పేరు, ఫోన్ నంబర్, UTR లేదా UPI ID ద్వారా వెతకండి...";
      else if (tab === 'POSTS') searchInput.placeholder = "🔍 రైతు పేరు, పంట, పని రకం, గ్రామం లేదా కూలీ ద్వారా వెతకండి...";
      else if (tab === 'BOOKINGS') searchInput.placeholder = "🔍 రైతు, యజమాని, పరికరం లేదా స్టేటస్ ద్వారా వెతకండి...";
      else if (tab === 'SPOTS') searchInput.placeholder = "🔍 రైతు పేరు, ఫోన్, గ్రామం లేదా సేవ ద్వారా వెతకండి...";
      else searchInput.placeholder = "🔍 పరికరం పేరు లేదా యజమాని ఫోన్ ద్వారా వెతకండి...";
    }

    render();
  }

  function getUserAvatarAndName(phone, fallbackName) {
    const cleanPhone = String(phone || '').trim();
    const matchedUser = cleanPhone
      ? state.users.find(u => String(u.phone || '').trim() === cleanPhone)
      : null;
    const displayName = (matchedUser && matchedUser.name) ? matchedUser.name : (fallbackName || 'వినియోగదారుడు');
    const photo = sanitizeMediaUrl((matchedUser && (matchedUser.photo || matchedUser.photoUrl)) || '');
    const avatarHtml = photo
      ? `<img src="${escapeHtml(photo)}" alt="${escapeHtml(displayName)}" style="width:44px;height:44px;border-radius:50%;object-fit:cover;border:2px solid #16a34a;flex-shrink:0;">`
      : `<div style="width:44px;height:44px;border-radius:50%;background:#dcfce7;color:#166534;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:800;border:2px solid #bbf7d0;flex-shrink:0;">👤</div>`;
    return { displayName, avatarHtml };
  }

  function render() {
    const box = document.getElementById('adminContentList');
    if (!box) return;
    const query = (document.getElementById('searchQueryInput')?.value || "").toLowerCase().trim();
    const tab = state.currentTab;

    if (tab === 'FARMER' || tab === 'LABOUR' || tab === 'PROVIDER') {
      const planFilter = document.getElementById('userPlanFilter')?.value || 'ALL';
      const filtered = state.users.filter(u => {
        if (normalizeRole(u.roleType || u.role) !== tab) return false;
        const match = (u.name || "").toLowerCase().includes(query) ||
                      (u.phone || "").includes(query) ||
                      (u.village || "").toLowerCase().includes(query);
        if (!match) return false;
        if (planFilter === 'ONLINE') return isUserOnlineRecently(u);
        if (planFilter === 'VERIFIED') return Boolean(u.isVerified);
        if (planFilter === 'PRO') return Boolean(u.isPro);
        if (planFilter === 'FREE') return !u.isPro;
        if (planFilter === 'BLOCKED') return Boolean(u.isBlocked);
        if (planFilter === 'EXPIRING_SOON') {
          const daysLeft = getProDaysLeft(u);
          return Boolean(u.isPro) && daysLeft !== null && daysLeft >= 0 && daysLeft <= 7;
        }
        if (planFilter === 'EXPIRED') {
          const daysLeft = getProDaysLeft(u);
          return daysLeft !== null && daysLeft < 0;
        }
        return true;
      });

      if (!filtered.length) {
        box.innerHTML = `<p class="empty-msg">ఈ విభాగంలో యూజర్లు లేరు.</p>`;
        return;
      }

      box.innerHTML = filtered.map(u => {
        const roleClass = tab === 'LABOUR' ? 'labour' : (tab === 'PROVIDER' ? 'provider' : 'farmer');
        const subCat = tab === 'PROVIDER' && u.providerType ? ` (${escapeHtml(u.providerType)})` : '';
        const onlineNow = isUserOnlineRecently(u);
        const daysLeft = getProDaysLeft(u);
        const isExpiringSoon = u.isPro && daysLeft !== null && daysLeft >= 0 && daysLeft <= 7;
        const isExpired = daysLeft !== null && daysLeft < 0;

        const expiryInfo = u.proExpiryDate
          ? ` | ⏳ గడువు: <b style="color:${isExpired ? '#dc2626' : (isExpiringSoon ? '#d97706' : 'inherit')};">${escapeHtml(formatShortDate(u.proExpiryDate))}${isExpiringSoon ? ` (${daysLeft} రోజులే!)` : (isExpired ? ' (ముగిసింది)' : '')}</b>`
          : '';

        const waMsg = (isExpiringSoon || isExpired)
          ? `నమస్తే ${u.name || ''} గారు, AgriConnect లో మీ Pro సభ్యత్వం గడువు (${formatShortDate(u.proExpiryDate)}) ${isExpired ? 'ముగిసింది' : `ఇంకా ${daysLeft} రోజుల్లో ముగుస్తోంది`}. నిరంతర సేవల కోసం వెంటనే Renew చేసుకోగలరు.`
          : `నమస్తే ${u.name || ''} గారు, AgriConnect అడ్మిన్ బృందం నుండి సంప్రదిస్తున్నాము.`;

        const waUrl = buildWhatsAppLink(u.phone, waMsg);
        const userPhoto = sanitizeMediaUrl(u.photo || u.photoUrl || '');
        const avatarHtml = userPhoto
          ? `<img src="${escapeHtml(userPhoto)}" alt="${escapeHtml(u.name || 'User')}" style="width:44px;height:44px;border-radius:50%;object-fit:cover;border:2px solid #16a34a;flex-shrink:0;">`
          : `<div style="width:44px;height:44px;border-radius:50%;background:#dcfce7;color:#166534;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:800;border:2px solid #bbf7d0;flex-shrink:0;">👤</div>`;

        return `
          <div class="data-card ${u.isBlocked ? 'blocked-user' : ''}">
            <div style="display:flex;align-items:center;gap:12px;">
              ${avatarHtml}
              <div>
                <strong>${escapeHtml(u.name || 'పేరు లేదు')}</strong> (${escapeHtml(u.phone || '')})
                <span class="badge ${roleClass}">${tab}${subCat}</span>
                ${onlineNow ? '<span class="badge online">🟢 ONLINE</span>' : ''}
                ${u.isVerified ? '<span class="badge verified">☑️ VERIFIED</span>' : ''}
                ${u.isPro ? '<span class="badge pro">👑 PRO</span>' : ''}
                ${isExpiringSoon ? '<span class="badge pending">⏳ EXPIRING SOON</span>' : ''}
                ${isExpired ? '<span class="badge blocked">⚠️ EXPIRED</span>' : ''}
                ${u.isBlocked ? '<span class="badge blocked">⛔ BLOCKED</span>' : ''}
                <div class="card-meta">
                  📍 ${escapeHtml(u.village || '-')} &nbsp;|&nbsp; 🔑 PIN: <b>${escapeHtml(u.pin || '----')}</b>${expiryInfo}
                  <br>🕒 చివరిసారి: ${onlineNow ? 'ఇప్పుడే యాక్టివ్' : escapeHtml(formatLastSeen(u.lastSeen))}
                </div>
              </div>
            </div>
            <div class="action-btns">
              <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" class="btn-sm btn-wa">💬 WhatsApp</a>
              <button type="button" class="btn-sm btn-verify" data-admin-write onclick="AdminHub.toggleVerified('${escapeHtml(u.id)}', ${!u.isVerified})">
                ${u.isVerified ? 'Unverify' : '☑️ Verify'}
              </button>
              <button type="button" class="btn-sm btn-pro" data-admin-write onclick="AdminHub.togglePro('${escapeHtml(u.id)}', ${!u.isPro})">
                ${u.isPro ? 'Pro తొలగించు' : '👑 Pro ఇవ్వండి'}
              </button>
              <button type="button" class="btn-sm btn-pin" data-admin-write onclick="AdminHub.changePin('${escapeHtml(u.id)}', '${escapeHtml(u.pin || '')}')">
                🔑 PIN
              </button>
              <button type="button" class="btn-sm btn-block" data-admin-write onclick="AdminHub.toggleBlock('${escapeHtml(u.id)}', ${!u.isBlocked})">
                ${u.isBlocked ? 'Unblock' : '⛔ Block'}
              </button>
              <button type="button" class="btn-sm btn-del" data-admin-write onclick="AdminHub.deleteDoc('users', '${escapeHtml(u.id)}')">డిలీట్</button>
            </div>
          </div>
        `;
      }).join('');
    } else if (tab === 'TICKETS') {
      const roleFilter = document.getElementById('ticketRoleFilter')?.value || 'ALL';
      const statusFilter = document.getElementById('ticketStatusFilter')?.value || 'ALL';

      const filtered = state.tickets.filter(t => {
        if (roleFilter !== 'ALL' && t.senderRole !== roleFilter) return false;
        if (statusFilter !== 'ALL' && t.ticketStatus !== statusFilter) return false;
        const { displayName } = getUserAvatarAndName(t.senderPhone, t.name);
        return displayName.toLowerCase().includes(query) ||
               (t.name || "").toLowerCase().includes(query) ||
               (t.senderPhone || "").includes(query) ||
               (t.category || "").toLowerCase().includes(query) ||
               (t.message || "").toLowerCase().includes(query);
      });

      if (!filtered.length) {
        box.innerHTML = `<p class="empty-msg">ఎంచుకున్న ఫిల్టర్‌కు సరిపోయే Tickets లేవు.</p>`;
        return;
      }

      box.innerHTML = filtered.map(t => {
        const isSolved = t.ticketStatus === 'SOLVED';
        const rClass = t.senderRole === 'LABOUR' ? 'labour' : (t.senderRole === 'PROVIDER' ? 'provider' : 'farmer');
        const { displayName, avatarHtml } = getUserAvatarAndName(t.senderPhone, t.name);
        const waUrl = buildWhatsAppLink(t.senderPhone, `నమస్తే ${displayName} గారు, మీరు AgriConnect లో పంపిన "${t.category || 'సమస్య'}" టికెట్ గురించి మాట్లాడుతున్నాము.`);

        return `
          <div class="data-card ${isSolved ? 'ticket-solved' : 'ticket-pending'}">
            <div style="display:flex;align-items:flex-start;gap:12px;flex:1;min-width:220px;">
              ${avatarHtml}
              <div style="flex:1;">
                <strong>${escapeHtml(displayName)}</strong> (${escapeHtml(t.senderPhone || '-')})
                <span class="badge ${rClass}">${t.senderRole}</span>
                <span class="badge ${isSolved ? 'solved' : 'pending'}">${isSolved ? '✅ SOLVED' : '⏳ PENDING'}</span>
                <div class="tkt-cat">📌 ${escapeHtml(t.category || 'సమస్య')}</div>
                <p class="card-msg">${escapeHtml(t.message || '')}</p>
                ${t.adminReply ? `<div style="margin-top:6px;padding:6px 10px;background:#eff6ff;border-left:3px solid #2563eb;border-radius:6px;font-size:12.5px;color:#1e3a8a;"><b>✍️ అడ్మిన్ రిప్లై:</b> ${escapeHtml(t.adminReply)}</div>` : ''}
              </div>
            </div>
            <div class="action-btns">
              ${t.senderPhone ? `<a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" class="btn-sm btn-wa">💬 WhatsApp</a>` : ''}
              <button type="button" class="btn-sm btn-pro" data-admin-write onclick="AdminHub.replyTicket('${escapeHtml(t.id)}')">
                ✍️ రిప్లై
              </button>
              <button type="button" class="btn-sm btn-solve" data-admin-write onclick="AdminHub.toggleTicket('${escapeHtml(t.id)}', '${isSolved ? 'PENDING' : 'SOLVED'}')">
                ${isSolved ? '⏳ Re-open' : '✅ Solve చేయండి'}
              </button>
              <button type="button" class="btn-sm btn-del" data-admin-write onclick="AdminHub.deleteDoc('support_tickets', '${escapeHtml(t.id)}')">డిలీట్</button>
            </div>
          </div>
        `;
      }).join('');
    } else if (tab === 'FEEDBACKS') {
      const filtered = state.feedbacks.filter(f => {
        const { displayName } = getUserAvatarAndName(f.phone, f.name);
        return displayName.toLowerCase().includes(query) ||
               (f.name || "").toLowerCase().includes(query) ||
               (f.phone || "").includes(query) ||
               (f.message || "").toLowerCase().includes(query);
      });

      if (!filtered.length) {
        box.innerHTML = `<p class="empty-msg">ఇంకా అభిప్రాయాలు రాలేదు.</p>`;
        return;
      }

      box.innerHTML = filtered.map(f => {
        const { displayName, avatarHtml } = getUserAvatarAndName(f.phone, f.name);
        const stars = Math.max(1, Math.min(5, Number(f.rating) || 5));
        return `
          <div class="data-card">
            <div style="display:flex;align-items:flex-start;gap:12px;flex:1;">
              ${avatarHtml}
              <div>
                <strong>${escapeHtml(displayName)}</strong>${f.phone ? ` (${escapeHtml(f.phone)})` : ''} — <span>${'⭐'.repeat(stars)}</span>
                <p class="card-msg">${escapeHtml(f.message || '')}</p>
              </div>
            </div>
            <button type="button" class="btn-sm btn-del" data-admin-write onclick="AdminHub.deleteDoc('feedbacks', '${escapeHtml(f.id)}')">డిలీట్</button>
          </div>
        `;
      }).join('');
    } else if (tab === 'WALLET') {
      const filtered = state.walletReqs.filter(w => {
        const { displayName } = getUserAvatarAndName(w.phone, w.name);
        return displayName.toLowerCase().includes(query) ||
               (w.name || "").toLowerCase().includes(query) ||
               (w.phone || "").includes(query) ||
               (w.utr || "").toLowerCase().includes(query) ||
               (w.upiId || "").toLowerCase().includes(query);
      });

      if (!filtered.length) {
        box.innerHTML = `<p class="empty-msg">వాలెట్ డిపాజిట్ / విత్‌డ్రా రిక్వెస్ట్‌లు లేవు.</p>`;
        return;
      }

      filtered.sort((a, b) => (a.status === 'PENDING' ? -1 : 1) - (b.status === 'PENDING' ? -1 : 1));

      box.innerHTML = filtered.map(w => {
        const isDep = w.type === 'DEPOSIT';
        const isDone = w.status === 'APPROVED' || w.status === 'PAID' || w.status === 'REJECTED';
        const { displayName, avatarHtml } = getUserAvatarAndName(w.phone, w.name);
        const waUrl = buildWhatsAppLink(
          w.phone,
          `నమస్తే ${displayName} గారు, AgriConnect లో మీ ₹${w.amount} వాలెట్ ${isDep ? 'డిపాజిట్' : 'విత్‌డ్రాయల్'} (${w.status}) అప్‌డేట్ చేయబడింది.`
        );
        return `
          <div class="data-card ${isDone ? 'ticket-solved' : 'ticket-pending'}">
            <div style="display:flex;align-items:flex-start;gap:12px;flex:1;min-width:220px;">
              ${avatarHtml}
              <div>
                <strong>${isDep ? '🟢 DEPOSIT' : '🔴 WITHDRAW'} — ₹${escapeHtml(w.amount)}</strong> (${escapeHtml(displayName)} - ${escapeHtml(w.phone || '')})
                <span class="badge ${isDone ? 'solved' : 'pending'}">${escapeHtml(w.status || '')}</span>
                <div class="card-meta">
                  ${isDep ? `🧾 UTR: <b>${escapeHtml(w.utr || '-')}</b>` : `📲 UPI ID: <b>${escapeHtml(w.upiId || '-')}</b>`} &nbsp;|&nbsp; రోల్: <b>${escapeHtml(w.role || 'FARMER')}</b>
                </div>
              </div>
            </div>
            <div class="action-btns">
              <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" class="btn-sm btn-wa">💬 WhatsApp</a>
              ${!isDone ? `<button type="button" class="btn-sm btn-solve" data-admin-write onclick="AdminHub.approveWalletReq('${escapeHtml(w.id)}')">${isDep ? '✅ Approve జమ' : '💸 Paid (UPI)'}</button>` : ''}
              ${!isDone ? `<button type="button" class="btn-sm btn-block" data-admin-write onclick="AdminHub.rejectWalletReq('${escapeHtml(w.id)}')">↩️ Reject</button>` : ''}
              <button type="button" class="btn-sm btn-del" data-admin-write onclick="AdminHub.deleteDoc('wallet_requests', '${escapeHtml(w.id)}')">డిలీట్</button>
            </div>
          </div>
        `;
      }).join('');
    } else if (tab === 'ITEMS') {
      const filtered = state.items.filter(it => {
        const { displayName } = getUserAvatarAndName(it.phone, it.owner);
        return (it.name || "").toLowerCase().includes(query) ||
               displayName.toLowerCase().includes(query) ||
               (it.owner || "").toLowerCase().includes(query) ||
               (it.phone || "").includes(query);
      });

      if (!filtered.length) {
        box.innerHTML = `<p class="empty-msg">పరికరాలు/సేవలు కనుగొనబడలేదు.</p>`;
        return;
      }

      box.innerHTML = filtered.map(it => {
        const { displayName, avatarHtml } = getUserAvatarAndName(it.phone, it.owner);
        const waUrl = buildWhatsAppLink(it.phone, `నమస్తే ${displayName} గారు, AgriConnect లో మీ "${it.name}" లిస్టింగ్ గురించి సంప్రదిస్తున్నాము.`);
        return `
          <div class="data-card">
            <div style="display:flex;align-items:center;gap:12px;">
              ${avatarHtml}
              <div>
                <strong>${escapeHtml(it.name || '')}</strong> — <span class="item-rate">${escapeHtml(it.rate || '')}</span>
                <div class="card-meta">👤 ${escapeHtml(displayName)} (${escapeHtml(it.phone || '')}) | 📍 ${escapeHtml(it.village || '-')}</div>
              </div>
            </div>
            <div class="action-btns">
              ${it.phone ? `<a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" class="btn-sm btn-wa">💬 WhatsApp</a>` : ''}
              <button type="button" class="btn-sm btn-del" data-admin-write onclick="AdminHub.deleteDoc('provider_items', '${escapeHtml(it.id)}')">తొలగించు</button>
            </div>
          </div>
        `;
      }).join('');
    } else if (tab === 'POSTS') {
      const filtered = state.posts.filter(p => {
        const { displayName } = getUserAvatarAndName(p.farmerPhone, p.farmerName);
        const confirmedNames = (p.confirmedLabours || []).map(c => `${c.name || ''} ${c.phone || ''}`).join(' ').toLowerCase();
        return displayName.toLowerCase().includes(query) ||
               (p.farmerName || "").toLowerCase().includes(query) ||
               (p.farmerPhone || "").includes(query) ||
               (p.crop || "").toLowerCase().includes(query) ||
               (p.workType || "").toLowerCase().includes(query) ||
               (p.village || "").toLowerCase().includes(query) ||
               confirmedNames.includes(query);
      });

      if (!filtered.length) {
        box.innerHTML = `<p class="empty-msg">రైతులు పోస్ట్ చేసిన పనులు ఏవీ లేవు.</p>`;
        return;
      }

      box.innerHTML = filtered.map(p => {
        const { displayName, avatarHtml } = getUserAvatarAndName(p.farmerPhone, p.farmerName);
        const confirmed = p.confirmedLabours || [];
        const reqCount = parseInt(p.totalRequired || p.count || 1, 10) || 1;
        const isFull = confirmed.length >= reqCount;
        const waUrl = buildWhatsAppLink(
          p.farmerPhone,
          `నమస్తే ${displayName} గారు, AgriConnect లో మీరు పెట్టిన "${p.crop} - ${p.workType}" పని పోస్ట్ గురించి మాట్లాడుతున్నాము.`
        );

        const acceptedHtml = confirmed.length > 0
          ? `<div style="margin-top:8px;padding:8px 10px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;font-size:12.5px;">
              <b style="color:#166534;">✅ Accept చేసిన కూలీలు (${confirmed.length}/${reqCount}):</b>
              ${confirmed.map(c => {
                const cWa = buildWhatsAppLink(c.phone, `నమస్తే ${c.name || ''} గారు, మీరు AgriConnect లో అంగీకరించిన "${p.crop} - ${p.workType}" పని గురించి మాట్లాడుతున్నాము.`);
                return `<div style="margin-top:4px;display:flex;align-items:center;justify-content:space-between;gap:8px;">
                  <span>👷 <b>${escapeHtml(c.name || 'కూలీ')}</b> (${escapeHtml(c.phone || '-')})</span>
                  ${c.phone ? `<a href="${escapeHtml(cWa)}" target="_blank" rel="noopener noreferrer" style="color:#15803d;font-weight:700;text-decoration:none;">💬 WhatsApp</a>` : ''}
                </div>`;
              }).join('')}
            </div>`
          : `<div style="margin-top:6px;font-size:12px;color:#b45309;">⏳ ఇంకా కూలీలు Accept చేయలేదు (0/${reqCount})</div>`;

        return `
          <div class="data-card ${isFull ? 'ticket-solved' : 'ticket-pending'}">
            <div style="display:flex;align-items:flex-start;gap:12px;flex:1;min-width:230px;">
              ${avatarHtml}
              <div style="flex:1;">
                <strong>🌾 ${escapeHtml(p.crop || 'పంట')} — ${escapeHtml(p.workType || 'పని')}</strong>
                <span class="badge ${isFull ? 'solved' : 'pending'}">${isFull ? `✅ కోటా పూర్తి (${confirmed.length}/${reqCount})` : `⏳ ${confirmed.length}/${reqCount} మంది`}</span>
                <div class="card-meta">
                  👨‍🌾 రైతు: <b>${escapeHtml(displayName)}</b> (${escapeHtml(p.farmerPhone || '-')}) &nbsp;|&nbsp; 📍 ${escapeHtml(p.village || '-')}
                  <br>📅 తేదీ: <b>${escapeHtml(p.workDate || p.date || '-')}</b> &nbsp;|&nbsp; 💰 రోజు కూలీ: <b>₹${escapeHtml(p.wage || 0)}</b>
                </div>
                ${acceptedHtml}
              </div>
            </div>
            <div class="action-btns">
              ${p.farmerPhone ? `<a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" class="btn-sm btn-wa">💬 రైతు WA</a>` : ''}
              <button type="button" class="btn-sm btn-del" data-admin-write onclick="AdminHub.deleteDoc('farmer_posted_jobs', '${escapeHtml(p.id)}')">డిలీట్</button>
            </div>
          </div>
        `;
      }).join('');
    } else if (tab === 'BOOKINGS') {
      const filtered = state.bookings.filter(b => {
        const { displayName } = getUserAvatarAndName(b.farmerPhone, b.farmerName);
        return displayName.toLowerCase().includes(query) ||
               (b.farmerName || "").toLowerCase().includes(query) ||
               (b.farmerPhone || "").includes(query) ||
               (b.ownerName || "").toLowerCase().includes(query) ||
               (b.providerPhone || b.phone || "").includes(query) ||
               (b.itemName || "").toLowerCase().includes(query) ||
               (b.status || "").toLowerCase().includes(query);
      });

      if (!filtered.length) {
        box.innerHTML = `<p class="empty-msg">యంత్రాలు / విత్తనాలు / రవాణా బుకింగ్‌లు ఏవీ లేవు.</p>`;
        return;
      }

      box.innerHTML = filtered.map(b => {
        const { displayName: farmerDisp, avatarHtml } = getUserAvatarAndName(b.farmerPhone, b.farmerName);
        const pPhone = b.providerPhone || b.phone || '';
        const { displayName: providerDisp } = getUserAvatarAndName(pPhone, b.ownerName);

        const isAccepted = b.status === 'ACCEPTED' || b.escrowLocked || (b.status && b.status.includes('Escrow'));
        const isRejected = b.status === 'REJECTED';
        const statusBadge = isRejected
          ? `<span class="badge blocked">❌ REJECTED</span>`
          : isAccepted
            ? `<span class="badge solved">✅ ${b.escrowLocked ? 'ACCEPTED + ESCROW 🔒' : 'ACCEPTED'}</span>`
            : `<span class="badge pending">⏳ PENDING</span>`;

        const farmerWa = buildWhatsAppLink(b.farmerPhone, `నమస్తే ${farmerDisp} గారు, మీరు బుక్ చేసిన "${b.itemName}" గురించి AgriConnect అడ్మిన్ నుండి సంప్రదిస్తున్నాము.`);
        const provWa = buildWhatsAppLink(pPhone, `నమస్తే ${providerDisp} గారు, మీ "${b.itemName}" బుకింగ్ గురించి AgriConnect అడ్మిన్ నుండి సంప్రదిస్తున్నాము.`);

        return `
          <div class="data-card ${isAccepted ? 'ticket-solved' : 'ticket-pending'}">
            <div style="display:flex;align-items:flex-start;gap:12px;flex:1;min-width:230px;">
              ${avatarHtml}
              <div>
                <strong>🚜 ${escapeHtml(b.itemName || 'పరికరం')}</strong> — <span class="item-rate">${escapeHtml(b.rate || '-')}</span>
                ${statusBadge}
                <div class="card-meta">
                  👨‍🌾 రైతు: <b>${escapeHtml(farmerDisp)}</b> (${escapeHtml(b.farmerPhone || '-')}) &nbsp;|&nbsp; 📍 ${escapeHtml(b.village || '-')}
                  <br>🤝 యజమాని: <b>${escapeHtml(providerDisp)}</b> (${escapeHtml(pPhone || '-')})
                  <br>📅 తేదీ: <b>${escapeHtml(b.date || '-')}</b> &nbsp;|&nbsp; ⏱️ పరిమాణం: <b>${escapeHtml(b.duration || '-')}</b>
                </div>
              </div>
            </div>
            <div class="action-btns">
              ${b.farmerPhone ? `<a href="${escapeHtml(farmerWa)}" target="_blank" rel="noopener noreferrer" class="btn-sm btn-wa">💬 రైతు</a>` : ''}
              ${pPhone ? `<a href="${escapeHtml(provWa)}" target="_blank" rel="noopener noreferrer" class="btn-sm btn-pro">💬 యజమాని</a>` : ''}
              <button type="button" class="btn-sm btn-del" data-admin-write onclick="AdminHub.deleteDoc('farmer_bookings', '${escapeHtml(b.id)}')">డిలీట్</button>
            </div>
          </div>
        `;
      }).join('');
    } else if (tab === 'SPOTS') {
      const filtered = (state.spotAlerts || []).filter(s => {
        const { displayName } = getUserAvatarAndName(s.farmerPhone, s.farmerName);
        return displayName.toLowerCase().includes(query) ||
               (s.farmerName || "").toLowerCase().includes(query) ||
               (s.farmerPhone || "").includes(query) ||
               (s.location || "").toLowerCase().includes(query) ||
               (s.roleTarget || "").toLowerCase().includes(query);
      });

      if (!filtered.length) {
        box.innerHTML = `<p class="empty-msg">🚨 ప్రస్తుతం అత్యవసర స్పాట్ అలర్ట్‌లు లేవు.</p>`;
        return;
      }

      box.innerHTML = filtered.map(s => {
        const { displayName, avatarHtml } = getUserAvatarAndName(s.farmerPhone, s.farmerName);
        const isResolved = s.status === 'RESOLVED';
        const typeLabel = s.roleTarget === 'LABOUR' ? 'కూలీలు' : (s.roleTarget === 'TRACTOR' ? 'ట్రాక్టర్' : 'రవాణా');
        const waUrl = buildWhatsAppLink(s.farmerPhone, `నమస్తే ${displayName} గారు, మీరు AgriConnect లో పంపిన అత్యవసర "${typeLabel}" స్పాట్ అలర్ట్ గురించి సంప్రదిస్తున్నాము.`);

        return `
          <div class="data-card ${isResolved ? 'ticket-solved' : 'ticket-pending'}">
            <div style="display:flex;align-items:flex-start;gap:12px;flex:1;min-width:230px;">
              ${avatarHtml}
              <div>
                <strong>🚨 ${typeLabel} (${escapeHtml(s.quantity || '-')})</strong> — <span class="item-rate">₹${escapeHtml(s.wage || 0)}</span>
                <span class="badge ${isResolved ? 'solved' : 'pending'}">${isResolved ? '✅ RESOLVED' : '⚡ URGENT'}</span>
                <div class="card-meta">
                  👨‍🌾 రైతు: <b>${escapeHtml(displayName)}</b> (${escapeHtml(s.farmerPhone || '-')}) &nbsp;|&nbsp; 📍 ${escapeHtml(s.location || '-')}
                  ${s.createdAtText ? `<br>🕒 సమయం: <b>${escapeHtml(s.createdAtText)}</b>` : ''}
                </div>
              </div>
            </div>
            <div class="action-btns">
              ${s.farmerPhone ? `<a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" class="btn-sm btn-wa">💬 రైతు WA</a>` : ''}
              ${!isResolved ? `<button type="button" class="btn-sm btn-solve" data-admin-write onclick="AdminHub.resolveSpotAlert('${escapeHtml(s.id)}')">✅ పూర్తి అయింది</button>` : ''}
              <button type="button" class="btn-sm btn-del" data-admin-write onclick="AdminHub.deleteDoc('spot_alerts', '${escapeHtml(s.id)}')">డిలీట్</button>
            </div>
          </div>
        `;
      }).join('');
    }
  }

  async function approveWalletReq(reqId) {
    if (!(await ensureActiveAdmin())) return;
    const db = getDB();
    if (!db) return;
    const req = state.walletReqs.find(w => w.id === reqId);
    if (!req) return;
    const isDep = req.type === 'DEPOSIT';

    const confirmFn = typeof window.showAgriConfirm === "function"
      ? window.showAgriConfirm
      : (msg) => Promise.resolve(window.confirm(msg));

    const ok = await confirmFn(
      isDep
        ? `మీ బ్యాంక్ ఖాతాలో ₹${req.amount} (UTR: ${req.utr}) జమ అయిందా?`
        : `💸 యూజర్ UPI (${req.upiId}) కు ₹${req.amount} పంపించారా?`
    );
    if (!ok) return;

    try {
      await db.collection('wallet_requests').doc(reqId).update({
        status: isDep ? 'APPROVED' : 'PAID',
        approvedAt: new Date().toISOString()
      });
      alert(isDep ? "✅ డిపాజిట్ ఆమోదించబడింది!" : "💸 చెల్లింపు (PAID) నమోదు చేయబడింది!");
    } catch (err) {
      console.error("Wallet status update error:", err);
      alert("❌ అప్‌డేట్ సమస్య: " + err.message);
    }
  }

  async function rejectWalletReq(reqId) {
    if (!(await ensureActiveAdmin())) return;
    const db = getDB();
    if (!db) return;

    const confirmFn = typeof window.showAgriConfirm === "function"
      ? window.showAgriConfirm
      : (msg) => Promise.resolve(window.confirm(msg));

    const ok = await confirmFn(
      "❌ ఈ రిక్వెస్ట్‌ను రద్దు (Reject) చేయమంటారా? విత్‌డ్రాయల్ అయితే డబ్బు మళ్ళీ యూజర్ వాలెట్‌లోకి వెనక్కి వెళ్తుంది."
    );
    if (!ok) return;

    await db.collection('wallet_requests').doc(reqId).update({
      status: 'REJECTED',
      rejectedAt: new Date().toISOString()
    });
    alert("↩️ రిక్వెస్ట్ రద్దు చేయబడింది.");
  }

  async function toggleVerified(phoneId, newStatus) {
    if (!(await ensureActiveAdmin())) return;
    const db = getDB();
    if (!db) return;
    await db.collection('users').doc(phoneId).update({ isVerified: newStatus });
    alert(newStatus ? "☑️ Verified బ్యాడ్జ్ యాక్టివేట్ చేయబడింది!" : "Verified బ్యాడ్జ్ తొలగించబడింది.");
  }

  async function togglePro(phoneId, newStatus) {
    if (!(await ensureActiveAdmin())) return;
    const db = getDB();
    if (!db) return;

    if (newStatus) {
      const promptFn = typeof window.showAgriPrompt === "function"
        ? (msg, def) => window.showAgriPrompt(msg, def, "number", "30")
        : (msg, def) => Promise.resolve(window.prompt(msg, def));

      const daysInput = await promptFn(
        "Pro ప్లాన్ గడువు ఎన్ని రోజులు ఇవ్వాలి?\n• నెలవారీ ప్లాన్ కోసం 30 అని రాయండి\n• వార్షిక ప్లాన్ కోసం 365 అని రాయండి",
        "30"
      );
      if (daysInput === null) return;
      const days = parseInt(String(daysInput).trim(), 10);
      if (isNaN(days) || days <= 0) {
        alert("దయచేసి సరైన రోజుల సంఖ్య (ఉదా: 30 లేదా 365) ఇవ్వండి.");
        return;
      }
      const expiryDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
      await db.collection('users').doc(phoneId).update({
        isPro: true,
        proPlanDays: days,
        proExpiryDate: expiryDate
      });
      alert(`👑 ${days} రోజుల Pro సభ్యత్వం యాక్టివేట్ చేయబడింది! (గడువు: ${formatShortDate(expiryDate)})`);
    } else {
      await db.collection('users').doc(phoneId).update({
        isPro: false,
        proExpiryDate: null
      });
      alert("Pro సభ్యత్వం తొలగించబడింది.");
    }
  }

  async function changePin(phoneId, oldPin) {
    if (!(await ensureActiveAdmin())) return;
    const db = getDB();
    if (!db) return;
    const promptFn = typeof window.showAgriPrompt === "function"
      ? (msg, def) => window.showAgriPrompt(msg, def, "tel", "4-digit PIN")
      : (msg, def) => Promise.resolve(window.prompt(msg, def));

    const newPin = await promptFn(`యూజర్ (${phoneId}) కొత్త 4-అంకెల PIN నమోదు చేయండి (పాత PIN: ${oldPin}):`, "");
    if (newPin === null) return;
    const cleanPin = String(newPin).trim();
    if (!/^[0-9]{4}$/.test(cleanPin)) {
      alert("దయచేసి ఖచ్చితంగా 4 అంకెల సంఖ్యను మాత్రమే ఇవ్వండి.");
      return;
    }
    await db.collection('users').doc(phoneId).update({ pin: cleanPin });
    alert(`🔑 కొత్త PIN (${cleanPin}) అప్‌డేట్ చేయబడింది!`);
  }

  async function toggleBlock(phoneId, shouldBlock) {
    if (!(await ensureActiveAdmin())) return;
    const db = getDB();
    if (!db) return;
    await db.collection('users').doc(phoneId).update({ isBlocked: shouldBlock });
    alert(shouldBlock ? "⛔ యూజర్ ఖాతా బ్లాక్ చేయబడింది!" : "✅ యూజర్ ఖాతా అన్‌బ్లాక్ చేయబడింది.");
  }

  async function replyTicket(ticketId) {
    if (!(await ensureActiveAdmin())) return;
    const db = getDB();
    if (!db) return;
    const existing = state.tickets.find(t => t.id === ticketId)?.adminReply || '';
    const replyText = typeof window.showAgriPrompt === "function"
      ? await window.showAgriPrompt("రైతు/యూజర్‌కు పంపవలసిన సమాధానం (Admin Reply) రాయండి:", existing)
      : window.prompt("రైతు/యూజర్‌కు పంపవలసిన సమాధానం (Admin Reply) రాయండి:", existing);
    if (replyText === null) return;
    try {
      await db.collection('support_tickets').doc(ticketId).update({
        adminReply: String(replyText).trim(),
        status: 'SOLVED',
        resolvedAt: new Date().toISOString()
      });
      alert("✅ మీ సమాధానం (Reply) సేవ్ చేయబడింది!");
    } catch (e) {
      alert("❌ రిప్లై సేవ్ సమస్య: " + e.message);
    }
  }

  async function toggleTicket(ticketId, nextStatus) {
    if (!(await ensureActiveAdmin())) return;
    const db = getDB();
    if (!db) return;
    await db.collection('support_tickets').doc(ticketId).update({
      status: nextStatus,
      resolvedAt: nextStatus === 'SOLVED' ? new Date().toISOString() : null
    });
  }

  async function deleteDoc(col, docId) {
    if (!(await ensureActiveAdmin())) return;
    const db = getDB();
    if (!db) return;
    const confirmFn = typeof window.showAgriConfirm === "function"
      ? window.showAgriConfirm
      : (msg) => Promise.resolve(window.confirm(msg));
    const ok = await confirmFn("ఖచ్చితంగా డిలీట్ చేయాలనుకుంటున్నారా?", "error");
    if (!ok) return;
    await db.collection(col).doc(docId).delete();
  }

  async function resolveSpotAlert(id) {
    if (!(await ensureActiveAdmin())) return;
    const db = getDB();
    if (!db) return;
    try {
      await db.collection('spot_alerts').doc(id).update({ status: 'RESOLVED' });
      if (typeof showToast === 'function') {
        showToast('✅ స్పాట్ అలర్ట్ పూర్తయినట్లు మార్చబడింది');
      } else {
        alert('✅ స్పాట్ అలర్ట్ పూర్తయినట్లు మార్చబడింది');
      }
    } catch (e) {
      alert('Error: ' + e.message);
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && activeAdminVerified && unsubscribers.length === 0) {
      loadAllData();
    }
  });

  window.addEventListener('focus', () => {
    if (activeAdminVerified && unsubscribers.length === 0) {
      loadAllData();
    }
  });

  window.addEventListener('DOMContentLoaded', () => {
    showLoginUI();
    bindAuthGuard();
  });

  return {
    unlock,
    lock,
    exportCSV,
    switchTab,
    render,
    setAppPause,
    updateGlobalNotice,
    pushAppUpdate,
    approveWalletReq,
    rejectWalletReq,
    toggleVerified,
    togglePro,
    changePin,
    toggleBlock,
    replyTicket,
    toggleTicket,
    deleteDoc,
    resolveSpotAlert
  };
})();