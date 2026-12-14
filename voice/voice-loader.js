(function loadVoiceModule() {
  // 1. Load voice.css if not already loaded
  if (!document.querySelector('link[href*="voice/voice.css"]')) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "voice/voice.css?v=1.1";
    document.head.appendChild(link);
  }

  // 2. Fetch and inject voice.html
  async function initVoiceTemplate() {
    if (document.getElementById("global-voice-btn")) return;

    try {
      const res = await fetch("voice/voice.html?v=1.0");
      if (!res.ok) throw new Error("Voice template load failed");
      const html = await res.text();

      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = html;

      const autoVoiceBox = tempDiv.querySelector("#auto-voice-box-wrapper");
      const micBtn = tempDiv.querySelector("#global-voice-btn");

      // Place Auto Voice bar right below header (or at top of container)
      if (autoVoiceBox) {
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
          document.body.prepend(autoVoiceBox);
        }
      }

      // Append Floating Mic Button to body
      if (micBtn) {
        document.body.appendChild(micBtn);
      }

      window.voiceTemplateLoaded = true;

      if (typeof window.initVoiceAssistant === "function") {
        window.initVoiceAssistant();
      }
    } catch (err) {
      console.error("Voice Loader Error:", err);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initVoiceTemplate);
  } else {
    initVoiceTemplate();
  }
})();
