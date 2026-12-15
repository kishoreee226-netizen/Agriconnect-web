// control/app-control.js - Zero-Touch Global Control, Pro, Notifications & App Lock Engine

(function initAgriControlEngine() {
  // 1. UI Styles ఇంజెక్ట్ చేయడం (పాత CSS ఫైల్స్ మార్చనవసరం లేదు)
  const style = document.createElement('style');
  style.textContent = `
    #agri-global-notice-bar {
      background: linear-gradient(90deg, #1b5e20, #2e7d32);
      color: #fff; padding: 8px 14px; font-size: 13px; font-weight: 700;
      display: none; align-items: center; justify-content: space-between;
      gap: 10px; position: sticky; top: 0; z-index: 9990;
      box-shadow: 0 2px 8px rgba(0,0,0,0.15);
    }
    #agri-app-pause-overlay {
      position: fixed; inset: 0; background: rgba(15, 23, 42, 0.96);
      color: #fff; z-index: 999999; display: none; flex-direction: column;
      align-items: center; justify-content: center; text-align: center; padding: 24px;
    }
    .agri-pro-pill {
      background: linear-gradient(135deg, #f59e0b, #d97706);
      color: #fff; font-size: 11px; font-weight: 800;
      padding: 2px 8px; border-radius: 10px; margin-left: 6px;
      display: inline-block; vertical-align: middle;
    }
    .agri-upgrade-mini-btn {
      background: #fef3c7; color: #92400e; border: 1px solid #f59e0b;
      font-size: 10.5px; font-weight: 800; padding: 2px 7px;
      border-radius: 8px; margin-left: 6px; cursor: pointer;
    }
  `;
  document.head.appendChild(style);

  // 2. Global Notification Banner & App Pause Overlay DOM లో జతచేయడం
  function ensureControlElements() {
    if (!document.getElementById('agri-global-notice-bar')) {
      const noticeBar = document.createElement('div');
      noticeBar.id = 'agri-global-notice-bar';
      noticeBar.innerHTML = `
        <span id="agri-global-notice-text"></span>
        <button type="button" onclick="this.parentElement.style.display='none'" style="background:none;border:none;color:#fff;font-weight:bold;cursor:pointer;">✕</button>
      `;
      document.body.prepend(noticeBar);
    }

    if (!document.getElementById('agri-app-pause-overlay')) {
      const pauseOverlay = document.createElement('div');
      pauseOverlay.id = 'agri-app-pause-overlay';
      pauseOverlay.innerHTML = `
        <div style="font-size:52px; margin-bottom:12px;">⏸️</div>
        <h2 style="margin:0 0 8px; color:#fbbf24;">AgriConnect తాత్కాలిక విరామం</h2>
        <p id="agri-pause-reason" style="max-width:340px; font-size:15px; line-height:1.5; color:#e2e8f0;">
          యాప్‌లో కొత్త అప్‌డేట్స్ జరుగుతున్నాయి. దయచేసి కొద్దిసేపటి తర్వాత మళ్ళీ ప్రయత్నించండి.
        </p>
      `;
      document.body.appendChild(pauseOverlay);
    }
  }

  // 3. Firestore నుండి Global App Controls (Lock/Pause & Global Notification) వినడం
  function startGlobalControlListener() {
    if (!window.db || !window.db.collection) {
      setTimeout(startGlobalControlListener, 1000);
      return;
    }

    ensureControlElements();

    // A. Global Settings Listener (app_controls/global)
    window.db.collection('app_controls').doc('global').onSnapshot((doc) => {
      if (!doc.exists) return;
      const cfg = doc.data();

      // App Lock / Pause / Resume Control
      const pauseEl = document.getElementById('agri-app-pause-overlay');
      const reasonEl = document.getElementById('agri-pause-reason');
      if (pauseEl) {
        if (cfg.isAppPaused === true) {
          if (reasonEl && cfg.pauseMessage) reasonEl.textContent = cfg.pauseMessage;
          pauseEl.style.display = 'flex';
        } else {
          pauseEl.style.display = 'none';
        }
      }

      // Global Notification Banner Control
      const noticeBar = document.getElementById('agri-global-notice-bar');
      const noticeText = document.getElementById('agri-global-notice-text');
      if (noticeBar && noticeText) {
        if (cfg.globalNoticeActive && cfg.globalNoticeText) {
          noticeText.textContent = `📢 ${cfg.globalNoticeText}`;
          noticeBar.style.display = 'flex';
        } else {
          noticeBar.style.display = 'none';
        }
      }
    }, (err) => console.warn("Global control listener:", err));

    // B. Logged-in User Live Pro & Block Status Listener
    watchCurrentUserControls();
  }

  let unsubUser = null;
  let lastWatchedPhone = "";

  function watchCurrentUserControls() {
    setInterval(() => {
      let phone = "";
      try {
        const saved = JSON.parse(localStorage.getItem("agri_user_profile") || "{}");
        phone = (window.AppState?.userProfile?.phone || saved.phone || "").trim();
      } catch (e) {}

      if (!phone) {
        lastWatchedPhone = "";
        if (unsubUser) { unsubUser(); unsubUser = null; }
        return;
      }

      // ప్రొఫైల్ బ్యానర్‌లో Pro బ్యాడ్జ్ ఎల్లప్పుడూ అప్‌డేట్‌గా ఉంచడం
      injectProBadgeIntoBanner();

      if (phone !== lastWatchedPhone && window.db) {
        lastWatchedPhone = phone;
        if (unsubUser) unsubUser();

        unsubUser = window.db.collection('users').doc(phone).onSnapshot((doc) => {
          if (!doc.exists) return;
          const userData = doc.data();

          // ఒకవేళ Admin యూజర్‌ను బ్లాక్ చేస్తే వెంటనే లాగౌట్ చేయడం
          if (userData.isBlocked === true) {
            alert("⛔ మీ ఖాతా తాత్కాలికంగా నిలిపివేయబడింది. దయచేసి AgriConnect సపోర్ట్‌ను సంప్రదించండి.");
            if (typeof window.logoutUser === 'function') window.logoutUser();
            return;
          }

          // Pro స్టేటస్ మరియు అప్‌డేట్ అయిన PIN ను సింక్ చేయడం
          if (window.AppState && window.AppState.userProfile) {
            window.AppState.userProfile.isPro = Boolean(userData.isPro);
            if (userData.pin) window.AppState.userProfile.pin = userData.pin;
            try {
              localStorage.setItem("agri_user_profile", JSON.stringify(window.AppState.userProfile));
            } catch (e) {}
          }
          injectProBadgeIntoBanner();
        });
      }
    }, 1500);
  }

  // పాత role.js కోడ్ మార్చకుండానే ప్రొఫైల్ బ్యానర్‌లో PRO బ్యాడ్జ్ చూపించడం
  function injectProBadgeIntoBanner() {
    const banner = document.getElementById("user-profile-banner");
    if (!banner) return;
    const nameEl = banner.querySelector(".user-name-text");
    if (!nameEl) return;

    const isPro = Boolean(window.AppState?.userProfile?.isPro);
    const existingTag = banner.querySelector(".agri-pro-dynamic-tag");
    if (existingTag) existingTag.remove();

    const tag = document.createElement("span");
    tag.className = "agri-pro-dynamic-tag";
    if (isPro) {
      tag.innerHTML = `<span class="agri-pro-pill">👑 PRO</span>`;
    } else {
      tag.innerHTML = `<button type="button" class="agri-upgrade-mini-btn" onclick="if(window.openMenuBottomPopup) openMenuBottomPopup('subscription')">👑 Pro పొందండి</button>`;
    }
    nameEl.appendChild(tag);
  }

  document.addEventListener("DOMContentLoaded", startGlobalControlListener);
})();
