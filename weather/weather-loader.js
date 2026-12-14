(function loadWeatherModule() {
  // 1. Load weather.css if not already loaded
  if (!document.querySelector('link[href*="weather/weather.css"]')) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "weather/weather.css?v=1.0";
    document.head.appendChild(link);
  }

  // 2. Fetch and inject weather.html into #weather-container
  async function initWeatherTemplate() {
    const container = document.getElementById("weather-container");
    if (!container) return;

    try {
      const res = await fetch("weather/weather.html?v=1.0");
      if (!res.ok) throw new Error("Weather template load failed");
      container.innerHTML = await res.text();
      window.weatherTemplateLoaded = true;

      // HTML లోడ్ అయిన వెంటనే వెదర్ డేటా ఫెచ్ చేయడం
      if (typeof window.renderWeatherWidget === "function") {
        window.renderWeatherWidget();
      }
    } catch (err) {
      console.error("Weather Loader Error:", err);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initWeatherTemplate);
  } else {
    initWeatherTemplate();
  }
})();
