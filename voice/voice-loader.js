(function loadVoiceModule() {
  if (window.__AGRI_VOICE_LOADER_RUNNING__) return;
  window.__AGRI_VOICE_LOADER_RUNNING__ = true;

  // 1. Load voice.css if not already loaded (no hardcoded ?v= query)
  if (!document.getElementById("voice-css-link") && !document.querySelector('link[href*="voice/voice.css"]')) {
    const link = document.createElement("link");
    link.id = "voice-css-link";
    link.rel = "stylesheet";
    link.href = "voice/voice.css";
    (document.head || document.documentElement).appendChild(link);
  }

  // 2. Fetch and inject voice.html
  async function initVoiceTemplate() {
    if (document.getElementById("global-voice-btn")) {
      window.__AGRI_VOICE_LOADER_RUNNING__ = false;
      if (typeof window.initVoiceAssistant === "function") {
        window.initVoiceAssistant();
      }
      return;
    }

    try {
      const res = await fetch("voice/voice.html", { cache: "no-cache" });
      if (!res.ok) throw new Error("Voice template load failed");
      const html = await res.text();

      if (document.getElementById("global-voice-btn")) return;

      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = html;

      const autoVoiceBox = tempDiv.querySelector("#auto-voice-box-wrapper");
      const micBtn = tempDiv.querySelector("#global-voice-btn");

      // Place Auto Voice bar right below header (or at top of container)
      if (autoVoiceBox && !document.getElementById("auto-voice-box-wrapper")) {
        const header = document.querySelector(".header") ||
                       document.querySelector("header") ||
                       Array.from(document.querySelectorAll("div")).find(d =>
                         d.textContent && d.textContent.trim().startsWith("AgriConnect") && !d.id
                       );
        const mainContainer = document.querySelector(".container");

        if (header && header.parentNode) {
          header.parentNode.insertBefore(autoVoiceBox, header.nextSibling);
        } else if (mainContainer) {
          mainContainer.prepend(autoVoiceBox);
        } else {
          (document.body || document.documentElement).prepend(autoVoiceBox);
        }
      }

      // Append Floating Mic Button to body
      if (micBtn && !document.getElementById("global-voice-btn")) {
        (document.body || document.documentElement).appendChild(micBtn);
      }

      window.voiceTemplateLoaded = true;

      if (typeof window.initVoiceAssistant === "function") {
        window.initVoiceAssistant();
      }
    } catch (err) {
      console.error("Voice Loader Error:", err);
    } finally {
      window.__AGRI_VOICE_LOADER_RUNNING__ = false;
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initVoiceTemplate, { once: true });
  } else {
    initVoiceTemplate();
  }
})();
