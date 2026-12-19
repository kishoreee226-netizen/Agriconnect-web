(function loadWeatherModule() {
  if (window.__AGRI_WEATHER_LOADER_RUNNING__) return;
  window.__AGRI_WEATHER_LOADER_RUNNING__ = true;

  // 1. Load weather.css if not already loaded (no hardcoded ?v= query)
  if (!document.getElementById("weather-css-link") && !document.querySelector('link[href*="weather/weather.css"]')) {
    const link = document.createElement("link");
    link.id = "weather-css-link";
    link.rel = "stylesheet";
    link.href = "weather/weather.css";
    (document.head || document.documentElement).appendChild(link);
  }

  // 2. Fetch and inject weather.html into #weather-container
  async function initWeatherTemplate() {
    const container = document.getElementById("weather-container");
    if (!container) {
      window.__AGRI_WEATHER_LOADER_RUNNING__ = false;
      return;
    }

    try {
      const res = await fetch("weather/weather.html", { cache: "no-cache" });
      if (!res.ok) throw new Error("Weather template load failed");
      container.innerHTML = await res.text();
      window.weatherTemplateLoaded = true;

      // HTML లోడ్ అయిన వెంటనే వెదర్ డేటా ఫెచ్ చేయడం
      if (typeof window.renderWeatherWidget === "function") {
        window.renderWeatherWidget();
      }
    } catch (err) {
      console.error("Weather Loader Error:", err);
    } finally {
      window.__AGRI_WEATHER_LOADER_RUNNING__ = false;
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initWeatherTemplate, { once: true });
  } else {
    initWeatherTemplate();
  }
})();
