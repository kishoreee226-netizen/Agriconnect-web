// control/app-control.js - Complete Zero-Touch Global Control, Role-Targeted Notice, Mobile Push Bar, Pro Expiry, Verified Badge, Branded Center Update, Ticket Alert & Live Presence & Global Branded Alert & Smart Toast Engine

// ==================== GLOBAL 3-COLOUR BRANDED ALERT, TOAST, PROMPT & CONFIRM ENGINE ====================
(function () {
  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // కామన్ 3-రంగుల థీమ్ ఇంజిన్ (Error -> Red, Warning -> Yellow/Amber, Info/Success -> Green)
  function getAgriTheme(message, explicitVariant) {
    const text = String(message ?? "");
    let variant = explicitVariant || null;

    if (!variant) {
      if (
        text.startsWith("❌") ||
        text.startsWith("⛔") ||
        text.includes("సమస్య") ||
        text.includes("తప్పు") ||
        text.includes("విఫలమైంది") ||
        text.includes("క్షమించండి") ||
        text.includes("డిలీట్") ||
        text.includes("తొలగించ") ||
        text.includes("రద్దు")
      ) {
        variant = "error";
      } else if (
        text.startsWith("⚠️") ||
        text.startsWith("⏳") ||
        text.startsWith("💸") ||
        text.includes("సరైన") ||
        text.includes("దయచేసి") ||
        text.includes("విత్‌డ్రా") ||
        text.includes("కట్")
      ) {
        variant = "warning";
      } else {
        variant = "info";
      }
    }

    if (variant === "error" || variant === true) {
      return { accent: "#dc2626", title: "#991b1b" }; // Red
    }
    if (variant === "warning") {
      return { accent: "#d97706", title: "#92400e" }; // Yellow / Amber
    }
    return { accent: "#16a34a", title: "#14532d" }; // Green
  }

  // 1. Smart Toast Notification (3.2 సెకన్లలో ఆటోమేటిక్‌గా మాయమవుతుంది)
  window.showAgriToast = function (message, type = "success") {
    let toast = document.getElementById("agri-smart-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "agri-smart-toast";
      toast.style.cssText =
        "position:fixed;bottom:82px;left:50%;transform:translateX(-50%) translateY(20px);color:#fff;padding:11px 18px;border-radius:14px;font-size:13.5px;font-weight:700;z-index:9999998;opacity:0;pointer-events:none;transition:all 0.25s ease;box-shadow:0 8px 22px rgba(0,0,0,0.25);max-width:90%;text-align:center;line-height:1.4;";
      document.body.appendChild(toast);
    }

    toast.style.background = type === "error" ? "#b91c1c" : type === "warning" ? "#b45309" : "#15803d";
    toast.textContent = String(message ?? "");
    toast.style.opacity = "1";
    toast.style.transform = "translateX(-50%) translateY(0)";

    clearTimeout(window._agriToastTimer);
    window._agriToastTimer = setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateX(-50%) translateY(20px)";
    }, 3200);
  };

  if (typeof window.showToast !== "function") {
    window.showToast = window.showAgriToast;
  }

  // 2. Branded 3-Colour Modal Alert
  window.showAgriAlert = function (message, title = "AgriConnect", variant = null) {
    let modal = document.getElementById("agri-custom-alert-overlay");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "agri-custom-alert-overlay";
      modal.style.cssText =
        "position:fixed;inset:0;background:rgba(15,23,42,0.68);z-index:9999999;display:flex;align-items:center;justify-content:center;padding:20px;backdrop-filter:blur(2px);";
      modal.innerHTML = `
        <div id="agri-custom-alert-card" style="background:#ffffff;border-radius:20px;max-width:340px;width:100%;padding:20px;box-shadow:0 18px 38px rgba(0,0,0,0.28);border-top:6px solid #16a34a;">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
            <img src="logo.png" alt="AgriConnect" style="width:28px;height:28px;border-radius:6px;object-fit:cover;" onerror="this.style.display='none'">
            <span id="agri-custom-alert-title" style="font-size:16.5px;font-weight:800;color:#14532d;">AgriConnect</span>
          </div>
          <div id="agri-custom-alert-msg" style="font-size:14.5px;color:#1e293b;line-height:1.55;margin-bottom:18px;white-space:pre-line;"></div>
          <div style="text-align:right;">
            <button type="button" id="agri-custom-alert-ok" style="background:#16a34a;color:#ffffff;border:none;padding:10px 26px;border-radius:10px;font-weight:800;font-size:14px;cursor:pointer;">OK</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      document.getElementById("agri-custom-alert-ok").onclick = function () {
        modal.style.display = "none";
      };
      modal.onclick = function (e) {
        if (e.target === modal) modal.style.display = "none";
      };
    }

    const theme = getAgriTheme(message, variant);
    const card = document.getElementById("agri-custom-alert-card");
    const titleEl = document.getElementById("agri-custom-alert-title");
    const okBtn = document.getElementById("agri-custom-alert-ok");

    if (card) card.style.borderTopColor = theme.accent;
    if (titleEl) {
      titleEl.style.color = theme.title;
      titleEl.textContent = title;
    }
    if (okBtn) okBtn.style.background = theme.accent;

    document.getElementById("agri-custom-alert-msg").textContent = String(message ?? "");
    modal.style.display = "flex";
  };

  // 3. Smart Auto-Router for native window.alert()
  window.alert = function (msg) {
    const text = String(msg ?? "");
    const isQuickSuccess =
      text.startsWith("✅") ||
      text.startsWith("🔔") ||
      text.includes("విజయవంతంగా") ||
      text.includes("ధన్యవాదాలు");

    if (isQuickSuccess) {
      window.showAgriToast(text, "success");
      return;
    }

    window.showAgriAlert(text, "AgriConnect", null);
  };

  // 4. AgriConnect 3-Colour Branded Prompt
  window.showAgriPrompt = function (message, defaultValue = "", inputType = "text", placeholder = "", variant = null) {
    return new Promise((resolve) => {
      const old = document.getElementById("agri-custom-dialog");
      if (old) old.remove();

      const theme = getAgriTheme(message, variant);
      const overlay = document.createElement("div");
      overlay.id = "agri-custom-dialog";
      overlay.style.cssText =
        "position:fixed;inset:0;background:rgba(15,23,42,0.7);z-index:9999999;display:flex;align-items:center;justify-content:center;padding:20px;backdrop-filter:blur(2px);";

      overlay.innerHTML = `
        <div style="background:#fff;border-radius:20px;max-width:340px;width:100%;padding:20px;box-shadow:0 20px 40px rgba(0,0,0,0.3);border-top:6px solid ${theme.accent};">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
            <img src="logo.png" alt="AgriConnect" style="width:28px;height:28px;border-radius:6px;object-fit:cover;" onerror="this.style.display='none'">
            <strong style="color:${theme.title};font-size:16.5px;">AgriConnect</strong>
          </div>
          <p id="agri-prompt-msg" style="margin:0 0 12px;font-size:14.5px;color:#1e293b;line-height:1.5;white-space:pre-line;"></p>
          <input id="agri-prompt-input" type="${escapeHtml(inputType)}" placeholder="${escapeHtml(placeholder)}"
            style="width:100%;box-sizing:border-box;padding:11px 12px;border:2px solid #cbd5e1;border-radius:10px;font-size:16px;font-weight:700;color:#0f172a;outline:none;margin-bottom:16px;">
          <div style="display:flex;gap:10px;justify-content:flex-end;">
            <button type="button" id="agri-dlg-cancel" style="flex:1;padding:10px;border-radius:10px;border:1px solid #cbd5e1;background:#f8fafc;color:#475569;font-weight:700;font-size:14px;cursor:pointer;">రద్దు</button>
            <button type="button" id="agri-dlg-ok" style="flex:1;padding:10px;border-radius:10px;border:none;background:${theme.accent};color:#fff;font-weight:800;font-size:14px;cursor:pointer;">సరే (OK)</button>
          </div>
        </div>
      `;

      document.body.appendChild(overlay);
      const msgEl = document.getElementById("agri-prompt-msg");
      const inp = document.getElementById("agri-prompt-input");
      if (msgEl) msgEl.textContent = String(message ?? "");
      inp.value = String(defaultValue ?? "");
      inp.focus();
      inp.select();

      const finish = (val) => {
        overlay.remove();
        resolve(val);
      };

      document.getElementById("agri-dlg-cancel").onclick = () => finish(null);
      document.getElementById("agri-dlg-ok").onclick = () => finish(inp.value);
      inp.addEventListener("keydown", (e) => {
        if (e.key === "Enter") finish(inp.value);
        if (e.key === "Escape") finish(null);
      });
    });
  };

  // 5. AgriConnect 3-Colour Branded Confirm
  window.showAgriConfirm = function (message, variant = null) {
    return new Promise((resolve) => {
      const old = document.getElementById("agri-custom-dialog");
      if (old) old.remove();

      const theme = getAgriTheme(message, variant);
      const overlay = document.createElement("div");
      overlay.id = "agri-custom-dialog";
      overlay.style.cssText =
        "position:fixed;inset:0;background:rgba(15,23,42,0.7);z-index:9999999;display:flex;align-items:center;justify-content:center;padding:20px;backdrop-filter:blur(2px);";

      overlay.innerHTML = `
        <div style="background:#fff;border-radius:20px;max-width:340px;width:100%;padding:20px;box-shadow:0 20px 40px rgba(0,0,0,0.3);border-top:6px solid ${theme.accent};">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
            <img src="logo.png" alt="AgriConnect" style="width:28px;height:28px;border-radius:6px;object-fit:cover;" onerror="this.style.display='none'">
            <strong style="color:${theme.title};font-size:16.5px;">AgriConnect</strong>
          </div>
          <p id="agri-cfm-msg" style="margin:0 0 18px;font-size:14.5px;color:#1e293b;line-height:1.5;white-space:pre-line;"></p>
          <div style="display:flex;gap:10px;">
            <button type="button" id="agri-cfm-no" style="flex:1;padding:10px;border-radius:10px;border:1px solid #cbd5e1;background:#f8fafc;color:#475569;font-weight:700;font-size:14px;cursor:pointer;">కాదు</button>
            <button type="button" id="agri-cfm-yes" style="flex:1;padding:10px;border-radius:10px;border:none;background:${theme.accent};color:#fff;font-weight:800;font-size:14px;cursor:pointer;">అవును</button>
          </div>
        </div>
      `;

      document.body.appendChild(overlay);
      const msgEl = document.getElementById("agri-cfm-msg");
      if (msgEl) msgEl.textContent = String(message ?? "");

      document.getElementById("agri-cfm-no").onclick = () => {
        overlay.remove();
        resolve(false);
      };
      document.getElementById("agri-cfm-yes").onclick = () => {
        overlay.remove();
        resolve(true);
      };
    });
  };
})();

// ==================== Zero-Touch Global Control, Role-Targeted Notice, Mobile Push Bar, Pro Expiry, Verified Badge, Branded Center Update, Ticket Alert & Live Presence Engine ====================
(function initAgriControlEngine() {
  const LOCAL_APP_VERSION_KEY = "agri_client_app_version";
  const APPLIED_PUSH_ID_KEY = "agri_applied_update_push_id";
  const DISMISSED_PUSH_KEY = "agri_dismissed_update_push_id";
  const SW_RELOAD_GUARD_KEY = "agri_sw_reloaded_once";
  const APP_BASE_SCOPE = "/Agriconnect-web/";

  // Semver/numeric comparison: serverVer > localVer అయితేనే true
  function parseVersionParts(ver) {
    const cleaned = String(ver || "")
      .trim()
      .replace(/^v/i, "")
      .split("-")[0];
    if (!cleaned) return [];
    return cleaned.split(".").map((n) => {
      const num = parseInt(n.replace(/\D/g, ""), 10);
      return Number.isFinite(num) ? num : 0;
    });
  }

  function isNewerVersion(serverVer, localVer) {
    const sParts = parseVersionParts(serverVer);
    const lParts = parseVersionParts(localVer);
    if (!sParts.length) return false;
    if (!lParts.length) return true;

    const maxLen = Math.max(sParts.length, lParts.length);
    for (let i = 0; i < maxLen; i++) {
      const s = sParts[i] || 0;
      const l = lParts[i] || 0;
      if (s > l) return true;
      if (s < l) return false;
    }
    return false;
  }

  // 1. UI Styles ఇంజెక్ట్ చేయడం
  const style = document.createElement("style");
  style.textContent = `
    #agri-global-notice-bar {
      background: linear-gradient(90deg, #1b5e20, #2e7d32);
      color: #fff; padding: 8px 14px; font-size: 13px; font-weight: 700;
      display: none; align-items: center; justify-content: space-between;
      gap: 10px; position: sticky; top: 0; z-index: 9990;
      box-shadow: 0 2px 8px rgba(0,0,0,0.15);
    }
    #agri-force-update-overlay {
      position: fixed; inset: 0; background: rgba(15, 23, 42, 0.78);
      backdrop-filter: blur(5px); z-index: 9999995;
      display: none; align-items: center; justify-content: center; padding: 20px;
    }
    .agri-force-update-card {
      position: relative;
      background: #ffffff; width: 100%; max-width: 350px; border-radius: 22px;
      border-top: 6px solid #16a34a; padding: 24px 20px; text-align: center;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.35);
      animation: agriPopScale 0.25s ease-out;
    }
    .agri-update-close-btn {
      position: absolute; top: 12px; right: 12px; width: 32px; height: 32px;
      border-radius: 50%; border: 1px solid #e2e8f0; background: #f8fafc;
      color: #475569; font-size: 16px; font-weight: 800; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
    }
    .agri-update-btn-row {
      display: flex; gap: 10px; align-items: center;
    }
    .agri-later-update-btn {
      flex: 1; padding: 12px 10px; border: 1px solid #cbd5e1; border-radius: 14px;
      background: #f8fafc; color: #334155; font-size: 14px; font-weight: 700;
      cursor: pointer;
    }
    @keyframes agriPopScale {
      from { transform: scale(0.9); opacity: 0; }
      to { transform: scale(1); opacity: 1; }
    }
    .agri-force-update-btn {
      flex: 1.5; padding: 13px 12px; border: none; border-radius: 14px;
      background: linear-gradient(135deg, #16a34a, #15803d); color: #ffffff;
      font-size: 14.5px; font-weight: 800; cursor: pointer;
      box-shadow: 0 4px 14px rgba(22, 163, 74, 0.35);
    }
    .agri-force-update-btn:disabled {
      opacity: 0.75;
      cursor: wait;
    }
    #agri-ticket-toast {
      position: fixed; bottom: 76px; left: 50%; transform: translateX(-50%);
      background: #14532d; color: #fff; padding: 11px 16px; border-radius: 12px;
      font-size: 13px; font-weight: 700; z-index: 9995; display: none;
      align-items: center; gap: 10px; box-shadow: 0 8px 20px rgba(0,0,0,0.25);
      max-width: 92%;
    }
    #agri-app-pause-overlay {
      position: fixed; inset: 0; background: rgba(15, 23, 42, 0.96);
      color: #fff; z-index: 999999; display: none; flex-direction: column;
      align-items: center; justify-content: center; text-align: center; padding: 24px;
    }
    .agri-pro-pill {
      background: linear-gradient(135deg, #f59e0b, #d97706);
      color: #fff; font-size: 11px; font-weight: 800;
      padding: 2px 8px; border-radius: 10px; margin-left: 5px;
      display: inline-block; vertical-align: middle;
    }
    .agri-verified-pill {
      background: #0284c7; color: #fff; font-size: 10.5px; font-weight: 800;
      padding: 2px 7px; border-radius: 10px; margin-left: 5px;
      display: inline-block; vertical-align: middle;
    }
    .agri-upgrade-mini-btn {
      background: #fef3c7; color: #92400e; border: 1px solid #f59e0b;
      font-size: 10.5px; font-weight: 800; padding: 2px 7px;
      border-radius: 8px; margin-left: 6px; cursor: pointer;
    }
  `;
  document.head.appendChild(style);

  let latestServerVersion = "";
  let latestPushId = "";
  let isReloadingForUpdate = false;

  // పేజీ లోడ్ అయిన తర్వాత reload guard క్లియర్ చేయడం
  try {
    sessionStorage.removeItem(SW_RELOAD_GUARD_KEY);
  } catch (e) {}

  window.dismissAgriUpdateModal = function () {
    const updateOverlay = document.getElementById("agri-force-update-overlay");
    if (updateOverlay) updateOverlay.style.display = "none";
    const keyToSave = latestPushId || latestServerVersion;
    if (keyToSave) {
      sessionStorage.setItem(DISMISSED_PUSH_KEY, keyToSave);
    }
  };

  // 2. DOM Elements జతచేయడం
  function ensureControlElements() {
    if (!document.getElementById("agri-force-update-overlay")) {
      const updateOverlay = document.createElement("div");
      updateOverlay.id = "agri-force-update-overlay";
      updateOverlay.innerHTML = `
        <div class="agri-force-update-card" role="dialog" aria-modal="true" aria-labelledby="agri-update-modal-title">
          <button type="button" class="agri-update-close-btn" aria-label="మూసివేయండి" onclick="window.dismissAgriUpdateModal()">✕</button>
          <img src="logo.png" alt="AgriConnect" style="width:68px;height:68px;border-radius:16px;object-fit:cover;margin:0 auto 12px;border:3px solid #dcfce7;display:block;box-shadow:0 4px 12px rgba(22,163,74,0.2);" onerror="this.style.display='none'">
          <div style="display:inline-block;background:#dcfce7;color:#15803d;font-size:11.5px;font-weight:800;padding:3px 10px;border-radius:20px;margin-bottom:8px;">
            🆕 కొత్త వెర్షన్ <span id="agri-update-ver-badge"></span>
          </div>
          <h3 id="agri-update-modal-title" style="margin:0 0 8px;font-size:18px;font-weight:800;color:#14532d;">
            AgriConnect యాప్ అప్‌డేట్
          </h3>
          <p style="margin:0 0 20px;font-size:14px;color:#475569;line-height:1.55;">
            మెరుగైన వేగం మరియు కొత్త ఫీచర్ల కోసం దయచేసి యాప్‌ను అప్‌డేట్ చేయండి.
          </p>
          <div class="agri-update-btn-row">
            <button type="button" class="agri-later-update-btn" onclick="window.dismissAgriUpdateModal()">
              తర్వాత
            </button>
            <button type="button" class="agri-force-update-btn" onclick="window.forceAgriAppReload()">
              🔄 ఇప్పుడే Update
            </button>
          </div>
        </div>
      `;
      document.body.appendChild(updateOverlay);
    }

    if (!document.getElementById("agri-global-notice-bar")) {
      const noticeBar = document.createElement("div");
      noticeBar.id = "agri-global-notice-bar";
      noticeBar.innerHTML = `
        <span id="agri-global-notice-text"></span>
        <button type="button" onclick="this.parentElement.style.display='none'" style="background:none;border:none;color:#fff;font-weight:bold;cursor:pointer;">✕</button>
      `;
      document.body.prepend(noticeBar);
    }

    if (!document.getElementById("agri-ticket-toast")) {
      const toast = document.createElement("div");
      toast.id = "agri-ticket-toast";
      toast.innerHTML = `
        <span id="agri-ticket-toast-text">✅ మీ సమస్య (Ticket) పరిష్కరించబడింది!</span>
        <button type="button" onclick="this.parentElement.style.display='none'" style="background:none;border:none;color:#fff;font-weight:bold;cursor:pointer;">✕</button>
      `;
      document.body.appendChild(toast);
    }

    if (!document.getElementById("agri-app-pause-overlay")) {
      const pauseOverlay = document.createElement("div");
      pauseOverlay.id = "agri-app-pause-overlay";
      pauseOverlay.innerHTML = `
        <img src="logo.png" alt="AgriConnect" style="width:68px;height:68px;border-radius:16px;object-fit:cover;margin-bottom:14px;border:3px solid #fbbf24;" onerror="this.style.display='none'">
        <h2 style="margin:0 0 8px; color:#fbbf24;">AgriConnect తాత్కాలిక విరామం</h2>
        <p id="agri-pause-reason" style="max-width:340px; font-size:15px; line-height:1.5; color:#e2e8f0;">
          యాప్‌లో కొత్త అప్‌డేట్స్ జరుగుతున్నాయి. దయచేసి కొద్దిసేపటి తర్వాత మళ్ళీ ప్రయత్నించండి.
        </p>
      `;
      document.body.appendChild(pauseOverlay);
    }
  }

  function safeSingleReload() {
    if (isReloadingForUpdate) return;
    isReloadingForUpdate = true;
    try {
      if (sessionStorage.getItem(SW_RELOAD_GUARD_KEY) === "1") return;
      sessionStorage.setItem(SW_RELOAD_GUARD_KEY, "1");
    } catch (e) {}
    window.location.reload();
  }

  window.forceAgriAppReload = async function () {
    const btn = document.querySelector(".agri-force-update-btn");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "⏳ Update అవుతోంది...";
    }

    if (latestServerVersion) {
      localStorage.setItem(LOCAL_APP_VERSION_KEY, latestServerVersion);
    }
    if (latestPushId) {
      localStorage.setItem(APPLIED_PUSH_ID_KEY, latestPushId);
      sessionStorage.setItem(DISMISSED_PUSH_KEY, latestPushId);
    } else if (latestServerVersion) {
      sessionStorage.setItem(DISMISSED_PUSH_KEY, latestServerVersion);
    }

    // 1. AgriConnect caches మాత్రమే క్లీన్ చేయడం
    if ("caches" in window) {
      try {
        const keys = await caches.keys();
        await Promise.all(
          keys
            .filter((k) => k.startsWith("agriconnect-"))
            .map((k) => caches.delete(k))
        );
      } catch (e) {}
    }

    // 2. Service Worker ని అప్‌డేట్ చేసి controllerchange తర్వాతే reload చేయడం
    if ("serviceWorker" in navigator) {
      try {
        const reg =
          (await navigator.serviceWorker.getRegistration(APP_BASE_SCOPE)) ||
          (await navigator.serviceWorker.getRegistration());

        if (reg) {
          await reg.update().catch(() => {});
          const waitingWorker = reg.waiting || reg.installing;

          if (waitingWorker) {
            navigator.serviceWorker.addEventListener("controllerchange", safeSingleReload, { once: true });

            if (reg.waiting) {
              reg.waiting.postMessage({ type: "SKIP_WAITING" });
            } else {
              waitingWorker.addEventListener("statechange", () => {
                if (waitingWorker.state === "installed" && reg.waiting) {
                  reg.waiting.postMessage({ type: "SKIP_WAITING" });
                }
              });
            }

            // Fallback: 2.5 సెకన్లలో controllerchange రాకపోయినా reload అవ్వడానికి
            setTimeout(safeSingleReload, 2500);
            return;
          }
        }
      } catch (e) {}
    }

    safeSingleReload();
  };

  // 🔔 మెనూ బార్ లోని గంట బటన్ క్లిక్ చేసినప్పుడు మొబైల్ నోటిఫికేషన్లు ఆన్ చేయడం
  window.toggleAppNotifications = async function () {
    if (!("Notification" in window)) {
      alert("⚠️ మీ బ్రౌజర్ నోటిఫికేషన్లను సపోర్ట్ చేయదు.");
      return;
    }

    if (Notification.permission === "granted") {
      alert("🔔 మీ ఫోన్‌లో AgriConnect నోటిఫికేషన్లు ఇప్పటికే ఆన్ చేసి ఉన్నాయి!");
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      localStorage.setItem("agri_notif_enabled", "true");
      alert("✅ నోటిఫికేషన్లు విజయవంతంగా ఆన్ అయ్యాయి! అడ్మిన్ పంపే ముఖ్యమైన సమాచారం నేరుగా మీ ఫోన్‌కు వస్తుంది.");
    } else {
      alert("⚠️ మీరు నోటిఫికేషన్లకు అనుమతి ఇవ్వలేదు. బ్రౌజర్ సెట్టింగ్స్‌లో Allow చేయండి.");
    }
  };

  async function showMobileSystemNotification(title, bodyText, tagName = "agriconnect-notice") {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    try {
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.ready;
        await reg.showNotification(title, {
          body: bodyText,
          icon: "/Agriconnect-web/icon-192.png",
          badge: "/Agriconnect-web/icon-192.png",
          vibrate: [200, 100, 200],
          tag: tagName
        });
      } else {
        new Notification(title, {
          body: bodyText,
          icon: "/Agriconnect-web/icon-192.png"
        });
      }
    } catch (e) {
      console.warn("System notification error:", e);
    }
  }

  function getActiveNormalizedRole() {
    let raw = window.AppState?.currentRole || window.AppState?.userProfile?.roleType || window.AppState?.userProfile?.role;
    if (!raw) {
      try {
        const saved = JSON.parse(localStorage.getItem("agri_user_profile") || "{}");
        raw = localStorage.getItem("agri_current_active_role") || saved.roleType || saved.role || "FARMER";
      } catch (e) {
        raw = "FARMER";
      }
    }
    const r = String(raw).toUpperCase();
    if (r.includes("LABOUR")) return "LABOUR";
    if (r.includes("PROVIDER")) return "PROVIDER";
    return "FARMER";
  }

  let latestGlobalConfig = null;
  function applyGlobalNoticeBanner() {
    const cfg = latestGlobalConfig;
    const noticeBar = document.getElementById("agri-global-notice-bar");
    const noticeText = document.getElementById("agri-global-notice-text");
    if (!noticeBar || !noticeText || !cfg) return;

    if (cfg.globalNoticeActive && cfg.globalNoticeText) {
      const targetRole = String(cfg.globalNoticeTarget || "ALL").toUpperCase();
      const myRole = getActiveNormalizedRole();

      if (targetRole === "ALL" || targetRole === myRole) {
        noticeText.textContent = `📢 ${cfg.globalNoticeText}`;
        noticeBar.style.display = "flex";

        const lastPushed = localStorage.getItem("agri_last_pushed_notice");
        if (lastPushed !== cfg.globalNoticeText) {
          localStorage.setItem("agri_last_pushed_notice", cfg.globalNoticeText);
          showMobileSystemNotification("🌾 AgriConnect ముఖ్య గమనిక", cfg.globalNoticeText, "agriconnect-global-notice");
        }
      } else {
        noticeBar.style.display = "none";
      }
    } else {
      noticeBar.style.display = "none";
    }
  }

  let globalPollTimer = null;
  let userPollTimer = null;
  let heartbeatTimer = null;
  let watchTimer = null;
  let lifecycleBound = false;
  let lastWatchedPhone = "";
  let lastPresenceAt = 0;
  let lastOnlineState = null;

  function checkServiceWorkerBackgroundUpdate() {
    if (!("serviceWorker" in navigator) || navigator.onLine === false) return;
    navigator.serviceWorker
      .getRegistration(APP_BASE_SCOPE)
      .then((reg) => {
        if (reg) reg.update().catch(() => {});
      })
      .catch(() => {});
  }

  function sendPresenceOnce(phone, isOnline, force = false) {
    if (!window.db || !phone || navigator.onLine === false) return;
    const desired = Boolean(isOnline);
    const now = Date.now();

    if (!force && desired && lastOnlineState === true && now - lastPresenceAt < 240000) {
      return;
    }
    if (!force && !desired && lastOnlineState === false) {
      return;
    }

    lastPresenceAt = now;
    lastOnlineState = desired;

    window.db.collection("users").doc(phone).set({
      isOnline: desired,
      lastSeen: new Date().toISOString()
    }, { merge: true }).catch(() => {});
  }

  function bindLifecycleHooks() {
    if (lifecycleBound) return;
    lifecycleBound = true;

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (lastWatchedPhone) sendPresenceOnce(lastWatchedPhone, false, true);
        return;
      }
      checkServiceWorkerBackgroundUpdate();
      fetchGlobalControlsOnce();
      if (lastWatchedPhone) {
        sendPresenceOnce(lastWatchedPhone, true, true);
        fetchUserAndTicketControlsOnce(lastWatchedPhone);
      }
    });

    window.addEventListener("pagehide", () => {
      if (lastWatchedPhone) sendPresenceOnce(lastWatchedPhone, false, true);
    });

    window.addEventListener("beforeunload", () => {
      if (lastWatchedPhone) sendPresenceOnce(lastWatchedPhone, false, true);
    });

    window.addEventListener("online", () => {
      checkServiceWorkerBackgroundUpdate();
      fetchGlobalControlsOnce();
      if (lastWatchedPhone) {
        sendPresenceOnce(lastWatchedPhone, true, true);
        fetchUserAndTicketControlsOnce(lastWatchedPhone);
      }
    });
  }

  async function fetchGlobalControlsOnce() {
    if (!window.db || !window.db.collection || document.hidden || navigator.onLine === false) return;
    try {
      const doc = await window.db.collection("app_controls").doc("global").get();
      if (!doc.exists) return;
      const cfg = doc.data();
      latestGlobalConfig = cfg;

      // App Pause / Lock
      const pauseEl = document.getElementById("agri-app-pause-overlay");
      const reasonEl = document.getElementById("agri-pause-reason");
      if (pauseEl) {
        if (cfg.isAppPaused === true) {
          if (reasonEl && cfg.pauseMessage) reasonEl.textContent = cfg.pauseMessage;
          pauseEl.style.display = "flex";
        } else {
          pauseEl.style.display = "none";
        }
      }

      // Role-Targeted Global Notice + Mobile Push
      applyGlobalNoticeBanner();

      // App Update Version Check (Semver + Force PushId + Loop Guard)
      const rawServerVer = cfg.appVersion || cfg.version || cfg.latestVersion || "";
      if (rawServerVer) {
        latestServerVersion = String(rawServerVer).trim();
        latestPushId = String(cfg.updatePushId || cfg.lastUpdatePushedAt || latestServerVersion).trim();
        const savedVersion = localStorage.getItem(LOCAL_APP_VERSION_KEY);
        const appliedPushId = localStorage.getItem(APPLIED_PUSH_ID_KEY);

        if (!savedVersion) {
          localStorage.setItem(LOCAL_APP_VERSION_KEY, latestServerVersion);
          if (latestPushId) localStorage.setItem(APPLIED_PUSH_ID_KEY, latestPushId);
        } else {
          const hasNewSemver = isNewerVersion(latestServerVersion, savedVersion);
          const hasNewForcePush = Boolean(cfg.updatePushId) && appliedPushId !== latestPushId;

          if (hasNewSemver || hasNewForcePush) {
            const dismissedId = sessionStorage.getItem(DISMISSED_PUSH_KEY);
            if (dismissedId !== latestPushId) {
              checkServiceWorkerBackgroundUpdate();
              const updateOverlay = document.getElementById("agri-force-update-overlay");
              const verBadge = document.getElementById("agri-update-ver-badge");
              if (verBadge) verBadge.textContent = latestServerVersion;
              if (updateOverlay) updateOverlay.style.display = "flex";

              showMobileSystemNotification(
                `🆕 AgriConnect అప్‌డేట్ (${latestServerVersion})`,
                "కొత్త ఫీచర్లు సిద్ధంగా ఉన్నాయి! యాప్ ఓపెన్ చేసి Update నొక్కండి.",
                "agriconnect-app-update"
              );
            }
          } else {
            const updateOverlay = document.getElementById("agri-force-update-overlay");
            if (updateOverlay) updateOverlay.style.display = "none";
          }
        }
      }
    } catch (err) {
      console.warn("Global control fetch notice:", err?.code || err);
    }
  }

  async function fetchUserAndTicketControlsOnce(phone) {
    if (!window.db || !phone || document.hidden || navigator.onLine === false) return;
    try {
      const doc = await window.db.collection("users").doc(phone).get();
      if (doc.exists) {
        const userData = doc.data();

        if (userData.isBlocked === true) {
          alert("⛔ మీ ఖాతా తాత్కాలికంగా నిలిపివేయబడింది. దయచేసి AgriConnect సపోర్ట్‌ను సంప్రదించండి.");
          if (typeof window.logoutUser === "function") window.logoutUser();
          return;
        }

        let isProActive = Boolean(userData.isPro);
        if (isProActive && userData.proExpiryDate) {
          const expiryTime = new Date(userData.proExpiryDate).getTime();
          if (!isNaN(expiryTime) && Date.now() > expiryTime) {
            isProActive = false;
            window.db.collection("users").doc(phone).set({
              isPro: false,
              proExpiredAt: new Date().toISOString()
            }, { merge: true }).catch(() => {});
            alert("⏳ మీ AgriConnect Pro సభ్యత్వ గడువు ముగిసింది. కొనసాగించడానికి మళ్ళీ రెన్యూ చేసుకోండి.");
          }
        }

        if (window.AppState && window.AppState.userProfile) {
          window.AppState.userProfile.isPro = isProActive;
          window.AppState.userProfile.isVerified = Boolean(userData.isVerified);
          window.AppState.userProfile.proExpiryDate = userData.proExpiryDate || null;
          if (userData.pin) window.AppState.userProfile.pin = userData.pin;
          try {
            localStorage.setItem("agri_user_profile", JSON.stringify(window.AppState.userProfile));
          } catch (e) {}
        }
        injectBadgesIntoBanner();
      }
    } catch (e) {}

    try {
      const snap = await window.db.collection("support_tickets")
        .where("phone", "==", phone)
        .get();
      snap.docs.forEach((d) => {
        const t = d.data();
        const ackKey = `agri_tkt_solved_seen_${d.id}`;
        if (t.status === "SOLVED" && !localStorage.getItem(ackKey)) {
          localStorage.setItem(ackKey, "true");
          const solvedMsg = `మీ సమస్య (${t.category || "Ticket"}) అడ్మిన్ ద్వారా పరిష్కరించబడింది!`;
          const toast = document.getElementById("agri-ticket-toast");
          const toastTxt = document.getElementById("agri-ticket-toast-text");
          if (toast && toastTxt) {
            toastTxt.textContent = `✅ ${solvedMsg}`;
            toast.style.display = "flex";
            setTimeout(() => { toast.style.display = "none"; }, 8000);
          }
          showMobileSystemNotification("✅ AgriConnect Support", solvedMsg, `tkt-${d.id}`);
        }
      });
    } catch (e) {}
  }

  // 3. Firestore నుండి Global Controls (Lightweight .get() polling, zero Listen streams)
  function startGlobalControlListener() {
    if (!window.db || !window.db.collection) {
      setTimeout(startGlobalControlListener, 1000);
      return;
    }

    ensureControlElements();
    bindLifecycleHooks();
    checkServiceWorkerBackgroundUpdate();
    fetchGlobalControlsOnce();

    if (!globalPollTimer) {
      globalPollTimer = setInterval(fetchGlobalControlsOnce, 180000);
    }

    watchCurrentUserControls();
  }

  function watchCurrentUserControls() {
    if (watchTimer) return;
    watchTimer = setInterval(() => {
      applyGlobalNoticeBanner();

      let phone = "";
      try {
        const saved = JSON.parse(localStorage.getItem("agri_user_profile") || "{}");
        phone = (window.AppState?.userProfile?.phone || saved.phone || "").trim();
      } catch (e) {}

      if (!phone) {
        lastWatchedPhone = "";
        lastOnlineState = null;
        if (userPollTimer) { clearInterval(userPollTimer); userPollTimer = null; }
        if (heartbeatTimer) { clearInterval(heartbeatTimer); heartbeatTimer = null; }
        return;
      }

      injectBadgesIntoBanner();

      if (phone !== lastWatchedPhone && window.db) {
        lastWatchedPhone = phone;
        lastOnlineState = null;
        if (userPollTimer) clearInterval(userPollTimer);
        if (heartbeatTimer) clearInterval(heartbeatTimer);

        sendPresenceOnce(phone, true, true);
        heartbeatTimer = setInterval(() => {
          if (!document.hidden) sendPresenceOnce(phone, true, false);
        }, 300000);

        fetchUserAndTicketControlsOnce(phone);
        userPollTimer = setInterval(() => fetchUserAndTicketControlsOnce(phone), 180000);
      }
    }, 1500);
  }

  function injectBadgesIntoBanner() {
    const banner = document.getElementById("user-profile-banner");
    if (!banner) return;
    const nameEl = banner.querySelector(".user-name-text");
    if (!nameEl) return;

    const isPro = Boolean(window.AppState?.userProfile?.isPro);
    const isVerified = Boolean(window.AppState?.userProfile?.isVerified);
    const existingTag = banner.querySelector(".agri-pro-dynamic-tag");
    if (existingTag) existingTag.remove();

    const tag = document.createElement("span");
    tag.className = "agri-pro-dynamic-tag";
    let html = "";
    if (isVerified) {
      html += `<span class="agri-verified-pill">☑️ Verified</span>`;
    }
    if (isPro) {
      html += `<span class="agri-pro-pill">👑 PRO</span>`;
    } else {
      html += `<button type="button" class="agri-upgrade-mini-btn" onclick="if(window.openMenuBottomPopup) openMenuBottomPopup('subscription')">👑 Pro పొందండి</button>`;
    }
    tag.innerHTML = html;
    nameEl.appendChild(tag);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startGlobalControlListener);
  } else {
    startGlobalControlListener();
  }
})();
