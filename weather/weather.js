// weather/weather.js - Modular Weather Logic (Micro-Accurate GPS, Global Timezone Arc, Brand Alerts & Rain Mode)

function setElText(id, text) {
  const el = document.getElementById(id);
  if (el) el.innerText = text;
}

function setElHtml(id, html) {
  const el = document.getElementById(id);
  if (el) el.innerHTML = html;
}

// ==================== BRANDED TOAST & ALERT HELPERS ==================== //
function notifyAgriToast(message, type = "info") {
  if (typeof window.showAgriToast === "function") {
    window.showAgriToast(message, type);
  } else if (typeof window.showToast === "function") {
    window.showToast(message, type);
  } else {
    console.info(`[AgriToast:${type}]`, message);
  }
}

function notifyAgriAlert(title, message, type = "info") {
  if (typeof window.showAgriAlert === "function") {
    window.showAgriAlert(title, message, type);
  } else if (typeof window.showAgriModal === "function") {
    window.showAgriModal(title, message, type);
  } else if (typeof window.showAgriToast === "function") {
    window.showAgriToast(`${title}: ${message}`, type);
  } else {
    window.alert(`${title}\n\n${message}`);
  }
}

async function promptAgriInput(title, message, defaultValue = "") {
  if (typeof window.showAgriPrompt === "function") {
    if (window.showAgriPrompt.length >= 3) {
      return await window.showAgriPrompt(title, message, defaultValue);
    }
    return await window.showAgriPrompt(message, defaultValue);
  }
  return window.prompt(`${title}\n${message}`, defaultValue);
}

function getDynamicWindDir(deg) {
  const dirs = [
    "ఉత్తరం (N)", "ఈశాన్యం (NE)", "తూర్పు (E)", "ఆగ్నేయం (SE)",
    "దక్షిణం (S)", "నైరుతి (SW)", "పడమర (W)", "వాయవ్యం (NW)"
  ];
  return dirs[Math.round((Number(deg) || 0) / 45) % 8];
}

function getDynamicMoonPhase(date) {
  let year = date.getFullYear();
  let month = date.getMonth() + 1;
  let day = date.getDate();

  if (month < 3) {
    year--;
    month += 12;
  }
  const a = Math.floor(year / 100);
  const b = Math.floor(a / 4);
  const c = 2 - a + b;
  const e = Math.floor(365.25 * (year + 4716));
  const f = Math.floor(30.6001 * (month + 1));
  const jd = c + day + e + f - 1524.5;
  const cycles = (jd - 2451549.5) / 29.53058770576;
  const phase = cycles - Math.floor(cycles);

  if (phase < 0.03 || phase > 0.97) return { icon: "🌑", name: "అమావాస్య" };
  if (phase < 0.22) return { icon: "🌒", name: "శుక్ల పాడ్యమి / చంద్రకళ" };
  if (phase < 0.28) return { icon: "🌓", name: "శుక్ల అష్టమి" };
  if (phase < 0.47) return { icon: "🌔", name: "శుక్ల త్రయోదశి" };
  if (phase < 0.53) return { icon: "🌕", name: "పౌర్ణమి" };
  if (phase < 0.72) return { icon: "🌖", name: "కృష్ణ త్రయోదశి" };
  if (phase < 0.78) return { icon: "🌗", name: "కృష్ణ అష్టమి" };
  return { icon: "🌘", name: "కృష్ణ చతుర్దశి" };
}

function parseDynamicWMO(code, isDay) {
  const wmoMap = {
    0: { text: isDay ? "నిర్మలమైన ఎండ" : "నిర్మలమైన రాత్రి", icon: isDay ? "☀️" : "🌙" },
    1: { text: "తేలికపాటి మేఘాలు", icon: isDay ? "🌤️" : "☁️" },
    2: { text: "మబ్బులతో కూడిన ఎండ", icon: isDay ? "⛅" : "☁️" },
    3: { text: "పూర్తిగా మబ్బులు (Overcast)", icon: "☁️" },
    45: { text: "పొగమంచు (Fog)", icon: "🌫️" },
    48: { text: "చల్లని మంచు", icon: "🌫️" },
    51: { text: "తేలికపాటి చిరుజల్లులు", icon: "🌦️" },
    53: { text: "మధ్యస్థ చిరుజల్లులు", icon: "🌦️" },
    55: { text: "భారీ చిరుజల్లులు", icon: "🌧️" },
    61: { text: "తేలికపాటి వర్షం", icon: "🌧️" },
    63: { text: "వర్షం పడుతోంది", icon: "🌧️" },
    65: { text: "భారీ వర్షం", icon: "🌧️" },
    80: { text: "వర్షపు జల్లులు", icon: "🌦️" },
    81: { text: "తీవ్రమైన జల్లులు", icon: "🌧️" },
    82: { text: "భారీ వర్షపు తుఫాను", icon: "⛈️" },
    95: { text: "ఉరుములు, మెరుపులతో వర్షం", icon: "⛈️" }
  };
  return wmoMap[code] || { text: "సాధారణ వాతావరణం", icon: isDay ? "🌤️" : "🌙" };
}

function getAccuratePhoneGPS() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("మొబైల్‌లో GPS సదుపాయం లేదు."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      () => reject(new Error("మొబైల్ లొకేషన్ (GPS) ఆన్ చేసి పర్మిషన్ ఇవ్వండి.")),
      { enableHighAccuracy: true, timeout: 9000, maximumAge: 0 }
    );
  });
}

async function fetchWithTimeout(url, timeoutMs = 7000) {
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    return await fetch(url, controller ? { signal: controller.signal } : undefined);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function fetchAccurateAreaName(lat, lon) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=te,en`;
    const res = await fetchWithTimeout(url, 6000);
    if (res && res.ok) {
      const d = await res.json();
      const rawParts = (d.display_name || "").split(",").map(s => s.trim()).filter(Boolean);
      const cleanParts = [];
      for (const part of rawParts) {
        const lower = part.toLowerCase();
        if (
          !/^\d{5,6}$/.test(part) &&
          !lower.includes("india") &&
          !lower.includes("తెలంగాణ") &&
          !lower.includes("telangana") &&
          !lower.includes("basin")
        ) {
          if (!cleanParts.some(cp => cp.toLowerCase() === lower)) {
            cleanParts.push(part);
          }
        }
        if (cleanParts.length >= 3) break;
      }
      if (cleanParts.length > 0) {
        return `📍 ${cleanParts.join(", ")} (లైవ్ GPS)`;
      }
    }
  } catch (err) {}
  return `📍 GPS: ${lat.toFixed(4)}°N, ${lon.toFixed(4)}°E (లైవ్ GPS)`;
}

window.renderWeatherWidget = async function (isManualRefresh = false) {
  const mainCard = document.getElementById("weatherMainCard");
  if (!mainCard) return;

  const loadingBox = document.getElementById("weatherLoadingBox");
  const errorBox = document.getElementById("weatherErrorBox");
  const refreshBtn = document.getElementById("weather-refresh-btn");

  if (refreshBtn) {
    refreshBtn.classList.add("btn-refresh-active");
    refreshBtn.innerHTML = "⏳ లోడ్ అవుతోంది...";
  }

  try {
    const loc = await getAccuratePhoneGPS();
    const { lat, lon } = loc;

    const currentVars = [
      "temperature_2m", "relative_humidity_2m", "is_day", "precipitation", "rain",
      "weather_code", "wind_speed_10m", "wind_direction_10m", "wind_gusts_10m",
      "soil_moisture_0_to_1cm", "soil_moisture_3_to_9cm", "soil_moisture_9_to_27cm",
      "soil_temperature_0_to_7cm", "uv_index", "dew_point_2m",
      "et0_fao_evapotranspiration", "vapour_pressure_deficit", "shortwave_radiation_instant"
    ].join(",");

    const dailyVars = [
      "weather_code", "temperature_2m_max", "temperature_2m_min",
      "precipitation_probability_max", "sunrise", "sunset"
    ].join(",");

    const apiUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=${currentVars}&daily=${dailyVars}&timezone=auto`;

    const [weatherRes, placeDisplay] = await Promise.all([
      fetchWithTimeout(apiUrl, 9000),
      fetchAccurateAreaName(lat, lon)
    ]);

    if (!weatherRes || !weatherRes.ok) throw new Error("సర్వర్ నుంచి వాతావరణ సమాచారం రాలేదు.");
    const data = await weatherRes.json();

    const c = data.current || {};
    const d = data.daily || {};
    const isDay = c.is_day === 1;

    if (Number(c.rain || 0) > 0.1) {
      window.startLiveRainEffect(40);
    } else {
      window.stopLiveRainEffect();
    }

    mainCard.className = `weather-card ${isDay ? "weather-day-theme" : "weather-night-theme"}`;

    const now = new Date();
    const targetTz = data.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
    const liveClock = now.toLocaleTimeString("en-US", {
      timeZone: targetTz, hour: "numeric", minute: "2-digit", hour12: true
    });

    const moon = getDynamicMoonPhase(now);
    const weatherCond = parseDynamicWMO(c.weather_code, isDay);
    const temp = Math.round(c.temperature_2m ?? 0);
    const humidity = Math.round(c.relative_humidity_2m ?? 0);
    const windSpeed = Number(c.wind_speed_10m || 0).toFixed(1);
    const windGusts = Number(c.wind_gusts_10m || c.wind_speed_10m || 0).toFixed(1);
    const windDir = getDynamicWindDir(c.wind_direction_10m || 0);

    const sMoistTop = Math.min(Math.round((c.soil_moisture_0_to_1cm || 0) * 200), 100);
    const sMoistRoot = Math.min(Math.round((c.soil_moisture_3_to_9cm || 0) * 200), 100);
    const sMoistSub = Math.min(Math.round((c.soil_moisture_9_to_27cm || 0) * 200), 100);

    const soilTemp = Math.round(c.soil_temperature_0_to_7cm != null ? c.soil_temperature_0_to_7cm : temp);
    const et0 = c.et0_fao_evapotranspiration != null ? Number(c.et0_fao_evapotranspiration).toFixed(1) : "0.0";
    const vpd = c.vapour_pressure_deficit != null ? Number(c.vapour_pressure_deficit).toFixed(2) : "0.00";
    const solarPow = Math.round(c.shortwave_radiation_instant || 0);
    const rainProb = d.precipitation_probability_max ? (d.precipitation_probability_max[0] ?? 0) : 0;
    const currentRainRate = Number(c.precipitation || c.rain || 0).toFixed(1);
    const uvDesc = (c.uv_index || 0) >= 8 ? "చాలా ఎక్కువ" : ((c.uv_index || 0) >= 5 ? "మధ్యస్థం" : "తక్కువ");

    setElText("wTempVal", `${temp}°C`);
    setElText("wDigitalClock", `🕒 ${liveClock}`);
    setElText("wStatusSub", weatherCond.text);
    setElText("wMainWmoIcon", weatherCond.icon);
    setElText("wMoonIcon", moon.icon);
    setElText("wMoonName", moon.name);

    setElText("wWindSpeed", `${windSpeed} km/h`);
    setElText("wWindDir", windDir);
    setElText("wHumidity", `${humidity}%`);
    setElText("wRainProb", `${rainProb}% (${currentRainRate} mm)`);
    setElText("wUvIndex", `${c.uv_index || 0} (${uvDesc})`);
    setElText("wFooterLoc", placeDisplay);

    const agriBulletins = [];
    if (Number(currentRainRate) > 0 || (c.weather_code || 0) >= 51 || rainProb >= 60) {
      agriBulletins.push(`⚠️ <b>స్ప్రేయింగ్:</b> వర్షం పడే అవకాశం ఉంది (${rainProb}% - ${currentRainRate} mm). పిచికారీ వెంటనే ఆపండి.`);
    } else if (Number(windSpeed) > 18 || Number(windGusts) > 25) {
      agriBulletins.push(`⚠️ <b>స్ప్రేయింగ్:</b> ఈదురుగాలులు అధికంగా ఉన్నాయి (${windGusts} km/h). పిచికారీ కాసేపు ఆపండి!`);
    } else {
      agriBulletins.push(`✅ <b>స్ప్రేయింగ్:</b> గాలి సాధారణంగా ఉంది (${windSpeed} km/h). మందుల పిచికారీ పనులకు అనువైన సమయం.`);
    }

    if (rainProb >= 50 || Number(currentRainRate) > 2) {
      agriBulletins.push(`🌧️ <b>ఎరువులు:</b> వర్ష సూచన అధికంగా ఉంది (${rainProb}%). ఎరువుల వినియోగం వాయిదా వేయండి.`);
    } else {
      agriBulletins.push(`🌾 <b>ఎరువులు:</b> వాతావరణం పొడిగా ఉంది, ఎరువుల వినియోగానికి ఎలాంటి ఆటంకం లేదు.`);
    }

    if (sMoistRoot < 35) {
      agriBulletins.push(`💧 <b>నీటిపారుదల:</b> నేలలో తేమ తక్కువగా ఉంది. పంటకు స్వల్పంగా తడి అందించడం మంచిది.`);
    } else if (sMoistRoot >= 60) {
      agriBulletins.push(`🚫 <b>నీటిపారుదల:</b> నేలలో సరిపడా తేమ ఉంది, ప్రస్తుతం నీరు పెట్టవలసిన అవసరం లేదు.`);
    } else {
      agriBulletins.push(`💧 <b>నీటిపారుదల:</b> నేలలో తేమ సాధారణ సమతుల్యంగా ఉంది.`);
    }

    if ((c.relative_humidity_2m || 0) > 80) {
      agriBulletins.push(`🔬 <b>తెగుళ్ల ముప్పు:</b> గాలిలో తేమ శాతం ఎక్కువ (${c.relative_humidity_2m}%). బూజు, శిలీంధ్ర తెగుళ్లు ఆశించే అవకాశం ఉంది.`);
    } else {
      agriBulletins.push(`🔬 <b>తెగుళ్ల ముప్పు:</b> వాతావరణంలో తెగుళ్ల ప్రభావం సాధారణ స్థాయిలోనే ఉంది.`);
    }

    setElHtml("wAgriBulletinList", agriBulletins.map(b => `<li class="agri-bulletin-row">${b}</li>`).join(""));

    setElText("wSoilTop", `${sMoistTop}%`);
    setElText("wSoilRootVal", `${sMoistRoot}%`);
    if (sMoistRoot >= 60) setElHtml("wSoilBadge", `<span class="badge badge-success">💧 తడి పుష్కలం</span>`);
    else if (sMoistRoot >= 35) setElHtml("wSoilBadge", `<span class="badge badge-neutral">🌱 తేమ సాధారణం</span>`);
    else setElHtml("wSoilBadge", `<span class="badge badge-danger">⚠️ నేల ఆరిపోయింది</span>`);
    setElText("wSoilSub", `${sMoistSub}%`);
    setElText("wSoilTemp", `${soilTemp}°C`);
    setElText("wEt0", `${et0} mm/రోజు`);
    setElText("wSolarPow", `${solarPow} W/m²`);
    setElText("wVpd", `${vpd} kPa`);
    setElText("wWindGusts", `${windGusts} km/h`);

    const teluguDays = ["ఆది", "సోమ", "మంగళ", "బుధ", "గురు", "శుక్ర", "శని"];
    let forecastHtml = "";
    if (Array.isArray(d.time)) {
      for (let i = 1; i <= 4; i++) {
        if (!d.time[i]) break;
        const targetDate = new Date(d.time[i]);
        const dayTitle = i === 1 ? "రేపు" : (i === 2 ? "ఎల్లుండి" : teluguDays[targetDate.getDay()]);
        const maxT = Math.round(d.temperature_2m_max?.[i] != null ? d.temperature_2m_max[i] : temp);
        const minT = Math.round(d.temperature_2m_min?.[i] != null ? d.temperature_2m_min[i] : (temp - 5));
        const pMax = d.precipitation_probability_max?.[i] || 0;
        const dayWmo = parseDynamicWMO(d.weather_code?.[i] || 0, true);

        forecastHtml += `
          <div class="forecast-day-card">
            <div class="forecast-day-title">${dayTitle}</div>
            <div class="forecast-day-icon">${dayWmo.icon}</div>
            <div class="forecast-day-temp">${maxT}° / ${minT}°</div>
            <div class="forecast-day-rain">💧 ${pMax}%</div>
          </div>
        `;
      }
    }
    setElHtml("wForecastRow", forecastHtml);

    if (d.sunrise && d.sunset) {
      const formatTime = (isoStr) => {
        if (!isoStr) return "--";
        const dt = new Date(isoStr);
        let h = dt.getHours();
        const m = dt.getMinutes().toString().padStart(2, "0");
        const ampm = h >= 12 ? "PM" : "AM";
        h = h % 12 || 12;
        return `${h}:${m} ${ampm}`;
      };

      const riseTime = new Date(d.sunrise[0]).getTime();
      const setTime = new Date(d.sunset[0]).getTime();
      const curTime = Date.now();

      setElText("main_sunrise", `🌅 ${formatTime(d.sunrise[0])}`);
      setElText("main_sunset", `🌇 ${formatTime(d.sunset[0])}`);

      const barElem = document.getElementById("main_sun_bar");
      const cursorElem = document.getElementById("main_sun_cursor");
      const statusElem = document.getElementById("main_sun_status");

      let percent = 0;
      if (curTime < riseTime) {
        percent = 0;
        if (statusElem) statusElem.innerText = "ఇంకా తెల్లవారలేదు (రాత్రి)";
        if (cursorElem) cursorElem.innerText = "🌙";
      } else if (curTime > setTime) {
        percent = 100;
        if (statusElem) statusElem.innerText = "సూర్యాస్తమయం అయింది (రాత్రి)";
        if (cursorElem) cursorElem.innerText = "🌙";
      } else {
        percent = Math.round(((curTime - riseTime) / (setTime - riseTime)) * 100);
        if (statusElem) statusElem.innerText = `పగటి సమయం (${percent}%)`;
        if (cursorElem) cursorElem.innerText = "☀️";
      }

      if (barElem) barElem.style.width = `${percent}%`;
      if (cursorElem) cursorElem.style.left = `${percent}%`;
    }

    if (loadingBox) loadingBox.style.display = "none";
    if (errorBox) errorBox.style.display = "none";
    mainCard.style.display = "block";

    if (isManualRefresh) {
      notifyAgriToast("🌦️ లైవ్ వాతావరణ వివరాలు అప్‌డేట్ అయ్యాయి!", "success");
    }
  } catch (err) {
    if (loadingBox) loadingBox.style.display = "none";
    mainCard.style.display = "none";
    if (errorBox) {
      setElText("weatherErrorMsg", `⚠️ ${err.message}`);
      errorBox.style.display = "block";
    }
    if (isManualRefresh) {
      notifyAgriToast(`⚠️ ${err.message}`, "error");
    }
  } finally {
    if (refreshBtn) {
      refreshBtn.classList.remove("btn-refresh-active");
      refreshBtn.innerHTML = "🔄 రీఫ్రెష్";
    }
  }
};

// ==================== FARM PIN MAP & DETAILS LOGIC ==================== //
let farmMap = null;
let farmMarker = null;
let selectedFarmLat = null;
let selectedFarmLon = null;

window.openFarmMapModal = function () {
  const modal = document.getElementById("farmMapModal");
  if (!modal) return;
  modal.style.display = "flex";

  setTimeout(() => {
    if (typeof L === "undefined") {
      notifyAgriToast("మ్యాప్ లైబ్రరీ ఇంకా లోడ్ అవుతోంది, ఒక్క క్షణం ఆగండి.", "warning");
      return;
    }
    if (!farmMap) {
      farmMap = L.map("leafletMapContainer").setView([17.9689, 79.5941], 13);
      L.tileLayer("https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}", {
        maxZoom: 20,
        subdomains: ["mt0", "mt1", "mt2", "mt3"]
      }).addTo(farmMap);

      farmMap.on("click", function (e) {
        setFarmPin(e.latlng.lat, e.latlng.lng);
      });
    } else {
      farmMap.invalidateSize();
    }
  }, 250);
};

function setFarmPin(lat, lon) {
  selectedFarmLat = lat;
  selectedFarmLon = lon;

  if (farmMap && typeof L !== "undefined") {
    if (farmMarker) {
      farmMarker.setLatLng([lat, lon]);
    } else {
      farmMarker = L.marker([lat, lon]).addTo(farmMap);
    }
  }

  const notice = document.getElementById("selectedPinNotice");
  const confirmBtn = document.getElementById("confirmFarmPinBtn");

  if (notice) {
    notice.innerText = `పిన్ ఎంచుకున్నారు (${lat.toFixed(3)}, ${lon.toFixed(3)})`;
    notice.style.color = "#2e7d32";
  }
  if (confirmBtn) {
    confirmBtn.disabled = false;
    confirmBtn.style.background = "#2e7d32";
    confirmBtn.style.cursor = "pointer";
  }
}

window.searchVillageOnMap = async function () {
  const input = document.getElementById("modalVillageInput");
  const query = input ? input.value.trim() : "";
  if (!query) {
    notifyAgriToast("దయచేసి గ్రామం లేదా మండలం పేరు నమోదు చేయండి.", "warning");
    return;
  }

  try {
    const res = await fetchWithTimeout(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=te&format=json`,
      7000
    );
    const data = await res.json();

    if (data.results && data.results.length > 0) {
      const place = data.results[0];
      if (farmMap) farmMap.setView([place.latitude, place.longitude], 14);
      setFarmPin(place.latitude, place.longitude);
      notifyAgriToast(`📍 ${place.name || query} ప్రాంతం గుర్తించబడింది!`, "success");
    } else {
      notifyAgriAlert(
        "ప్రాంతం లభించలేదు",
        "ఆ ప్రాంతం వివరాలు లభించలేదు. దయచేసి సరైన గ్రామం లేదా మండలం పేరు నమోదు చేయండి.",
        "warning"
      );
    }
  } catch (err) {
    notifyAgriAlert(
      "నెట్‌వర్క్ సమస్య",
      "గ్రామం వివరాలు వెతకడంలో నెట్‌వర్క్ సమస్య ఏర్పడింది. మళ్లీ ప్రయత్నించండి.",
      "error"
    );
  }
};

window.closeFarmMapModal = function () {
  const modal = document.getElementById("farmMapModal");
  if (modal) modal.style.display = "none";
};

window.applySelectedFarmLocation = async function () {
  if (!selectedFarmLat || !selectedFarmLon) {
    notifyAgriToast("మొదట మ్యాప్‌లో పొలాన్ని ట్యాప్ చేసి పిన్ పెట్టండి.", "warning");
    return;
  }
  closeFarmMapModal();

  const section = document.getElementById("selectedFarmReportSection");
  if (section) section.style.display = "block";

  fetchAreaNameForFarm(selectedFarmLat, selectedFarmLon);

  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${selectedFarmLat}&longitude=${selectedFarmLon}` +
      `&current=temperature_2m,relative_humidity_2m,precipitation,rain,wind_speed_10m,wind_direction_10m,wind_gusts_10m,uv_index,cape,soil_temperature_0cm,soil_moisture_0_to_1cm,soil_moisture_3_to_9cm,soil_moisture_9_to_27cm,et0_fao_evapotranspiration,vapour_pressure_deficit,dew_point_2m,weather_code` +
      `&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,weather_code` +
      `&daily=shortwave_radiation_sum,sunrise,sunset,precipitation_probability_max,precipitation_sum,temperature_2m_max,temperature_2m_min,snowfall_sum` +
      `&past_days=1&timezone=auto`;

    const res = await fetchWithTimeout(url, 9000);
    const d = await res.json();

    const fc = d.current || {};
    const isFarmRainingNow =
      Number(fc.rain || 0) > 0.1 ||
      Number(fc.precipitation || 0) > 0.1 ||
      [51, 53, 55, 61, 63, 65, 80, 81, 82, 95].includes(fc.weather_code);
    if (isFarmRainingNow) {
      window.startLiveRainEffect(40);
    } else {
      window.stopLiveRainEffect();
    }

    if (d.daily && d.daily.sunrise && d.daily.sunset) {
      const formatLocalIsoTime = (isoStr) => {
        if (!isoStr || !isoStr.includes("T")) return "--";
        const timePart = isoStr.split("T")[1];
        const [hRaw, mRaw] = timePart.split(":").map(Number);
        const ampm = hRaw >= 12 ? "PM" : "AM";
        const h = hRaw % 12 || 12;
        return `${h}:${String(mRaw || 0).padStart(2, "0")} ${ampm}`;
      };

      setElText("farm_sunrise", formatLocalIsoTime(d.daily.sunrise[0]));
      setElText("farm_sunset", formatLocalIsoTime(d.daily.sunset[0]));

      const locTimezone = d.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
      const now = new Date();
      let locHours = now.getHours(), locMins = now.getMinutes(), locDay = now.getDate(), locMonthIndex = now.getMonth(), locYear = now.getFullYear();

      try {
        const parts = new Intl.DateTimeFormat("en-US", {
          timeZone: locTimezone, year: "numeric", month: "numeric", day: "numeric",
          hour: "numeric", minute: "numeric", hour12: false
        }).formatToParts(now);

        const getPart = (type) => Number(parts.find(p => p.type === type)?.value || 0);
        locYear = getPart("year");
        locMonthIndex = getPart("month") - 1;
        locDay = getPart("day");
        locHours = getPart("hour") % 24;
        locMins = getPart("minute");
      } catch (e) {}

      const campm = locHours >= 12 ? "PM" : "AM";
      const ch = locHours % 12 || 12;
      setElText("dstCenterTime", `${ch}:${String(locMins).padStart(2, "0")} ${campm}`);
      setElText("dstCenterTemp", fc.temperature_2m !== undefined ? `${Math.round(fc.temperature_2m)}°C` : "--°C");
      const monthsTelugu = ["జన", "ఫిబ్ర", "మార్చి", "ఏప్రి", "మే", "జూన్", "జూలై", "ఆగ", "సెప్టెం", "అక్టో", "నవం", "డిసెం"];
      setElText("dstCenterDate", `📅 ${locDay} ${monthsTelugu[locMonthIndex]}, ${locYear}`);

      const sunIcon = document.getElementById("dstSunIcon");
      const arcEl = document.getElementById("dstProgressArc");
      const badgeEl = document.getElementById("dstDayNightBadge");
      const statusEl = document.getElementById("dstStatusText");

      if (sunIcon && arcEl) {
        const parseIsoMins = (isoStr) => {
          if (!isoStr || !isoStr.includes("T")) return 0;
          const [h, m] = isoStr.split("T")[1].split(":").map(Number);
          return h * 60 + m;
        };

        const riseMins = parseIsoMins(d.daily.sunrise[0]);
        const setMins = parseIsoMins(d.daily.sunset[0]);
        const currentMins = locHours * 60 + locMins;
        let ratio = 0;
        const pathLength = 260;

        if (currentMins >= riseMins && currentMins <= setMins) {
          const totalDaylight = Math.max(1, setMins - riseMins);
          ratio = Math.min(Math.max((currentMins - riseMins) / totalDaylight, 0), 1);
          sunIcon.innerText = "☀️";
          arcEl.setAttribute("stroke", "#f59e0b");
          arcEl.style.strokeDashoffset = pathLength - pathLength * ratio;
          if (badgeEl) badgeEl.innerText = "పగలు";
          const minsLeft = setMins - currentMins;
          if (statusEl) {
            statusEl.innerText = minsLeft > 0
              ? `అస్తమయానికి ${minsLeft > 60 ? Math.floor(minsLeft / 60) + "గం " : ""}${minsLeft % 60}ని॥`
              : "సూర్యాస్తమయం";
          }
        } else {
          const totalNightMinutes = Math.max(1, (24 * 60 - setMins) + riseMins);
          const elapsedNight = currentMins > setMins ? currentMins - setMins : (24 * 60 - setMins) + currentMins;
          ratio = Math.min(Math.max(elapsedNight / totalNightMinutes, 0), 1);
          sunIcon.innerText = "🌙";
          arcEl.setAttribute("stroke", "#818cf8");
          arcEl.style.strokeDashoffset = pathLength - pathLength * ratio;
          if (badgeEl) badgeEl.innerText = "రాత్రి";
          const minsToRise = currentMins < riseMins ? riseMins - currentMins : (24 * 60 - currentMins) + riseMins;
          if (statusEl) {
            statusEl.innerText = `ఉదయానికి ఇంకా ${Math.floor(minsToRise / 60)}గం ${minsToRise % 60}ని॥`;
          }
        }

        const angle = Math.PI * (1 - ratio);
        const posX = 120 + 95 * Math.cos(angle);
        const posY = 85 - 70 * Math.sin(angle);
        sunIcon.style.left = `${(posX / 240) * 100}%`;
        sunIcon.style.top = `${posY}px`;
      }
    }

    const rainContainer = document.getElementById("farm_3day_rain");
    if (rainContainer && d.daily && Array.isArray(d.daily.time)) {
      const daysTelugu = ["ఆది", "సోమ", "మంగళ", "బుధ", "గురు", "శుక్ర", "శని"];
      let rainHtml = "";
      for (let i = 1; i <= 3; i++) {
        if (!d.daily.time[i]) break;
        const dt = new Date(d.daily.time[i]);
        const dayName = i === 1 ? "రేపు" : (i === 2 ? "ఎల్లుండి" : daysTelugu[dt.getDay()]);
        const pMax = d.daily.precipitation_probability_max ? (d.daily.precipitation_probability_max[i] ?? 0) : 0;

        let statusText = "పొడిగా", statusColor = "#166534", rainIcon = "☀️";
        if (pMax >= 60) { statusText = "భారీ వర్షం"; statusColor = "#dc2626"; rainIcon = "⛈️"; }
        else if (pMax >= 30) { statusText = "తేలికపాటి"; statusColor = "#d97706"; rainIcon = "🌦️"; }

        rainHtml += `
          <div style="flex: 1; background: #ffffff; border: 1px solid #dcfce7; border-radius: 8px; padding: 4px 2px; text-align: center; box-shadow: 0 1px 2px rgba(0,0,0,0.03);">
            <div style="font-size: 10px; font-weight: 700; color: #0f172a; line-height: 1.1;">${dayName}</div>
            <div style="font-size: 13.5px; margin: 1px 0;">${rainIcon}</div>
            <div style="font-size: 10.5px; font-weight: 700; color: #0284c7; line-height: 1.1;">${pMax}%</div>
            <div style="font-size: 9.5px; color: ${statusColor}; font-weight: 600; line-height: 1.1;">${statusText}</div>
          </div>
        `;
      }
      rainContainer.innerHTML = rainHtml;
    }

    if (d.hourly) {
      const h = d.hourly;
      const cur = fc;
      const idx = new Date().getHours();

      const sm0_1 = cur.soil_moisture_0_to_1cm !== undefined ? Math.round(cur.soil_moisture_0_to_1cm * 200) : "--";
      const sm3_9 = cur.soil_moisture_3_to_9cm !== undefined ? Math.round(cur.soil_moisture_3_to_9cm * 200) : "--";
      const sm9_27 = cur.soil_moisture_9_to_27cm !== undefined ? Math.round(cur.soil_moisture_9_to_27cm * 200) : "--";
      const sTemp = cur.soil_temperature_0cm !== undefined ? Math.round(cur.soil_temperature_0cm) : "--";
      const et0 = cur.et0_fao_evapotranspiration !== undefined ? Number(cur.et0_fao_evapotranspiration).toFixed(1) : "--";
      const vpd = cur.vapour_pressure_deficit !== undefined ? Number(cur.vapour_pressure_deficit).toFixed(2) : "--";
      const gusts = cur.wind_gusts_10m !== undefined ? Math.round(cur.wind_gusts_10m) : "--";
      const solar = d.daily?.shortwave_radiation_sum ? Math.round(d.daily.shortwave_radiation_sum[0] / 3.6) : "410";

      setElText("farm_soil_0_1", `${sm0_1}%`);
      setElText("farm_soil_3_9", `${sm3_9}%`);
      setElText("farm_soil_9_27", `${sm9_27}%`);
      setElText("farm_soil_temp", `${sTemp}°C`);
      setElText("farm_et0", `${et0} mm/రోజు`);
      setElText("farm_vpd", `${vpd} kPa`);
      setElText("farm_gusts", `${gusts} km/h`);
      setElText("farm_solar", `${solar} W/m²`);

      const currentHour = new Date().getHours();
      const isPwr = (currentHour >= 6 && currentHour < 12) || (currentHour >= 20 || currentHour < 2);
      const pwrEl = document.getElementById("drawerPwrStatus");
      if (pwrEl) {
        pwrEl.innerText = isPwr ? "🟢 3-ఫేస్ ఆన్" : "🔴 పవర్ ఆఫ్";
        pwrEl.className = isPwr ? "agri-metric-value text-green" : "agri-metric-value text-red";
      }

      const gwEl = document.getElementById("drawerWaterTableVal");
      if (gwEl) {
        gwEl.innerText = (sm9_27 && sm9_27 !== "--" && sm9_27 > 50) ? "45-60 అడుగులు" : "65-80 అడుగులు";
      }

      const rainProb = h.precipitation_probability ? (h.precipitation_probability[idx] ?? 0) : 0;
      const rainMm = h.precipitation ? (h.precipitation[idx] ?? 0) : 0;
      setElText("farm_rain_prob", `${rainProb}% (${Number(rainMm).toFixed(1)} mm)`);

      const liveRain = cur.precipitation || cur.rain || 0;
      const rainStatusElem = document.getElementById("farm_rain_status");
      if (rainStatusElem) {
        if (liveRain > 2.5) { rainStatusElem.innerText = `🌧️ వర్షం (${liveRain} mm)`; rainStatusElem.style.color = "#0288d1"; }
        else if (liveRain > 0) { rainStatusElem.innerText = `🌦️ జల్లులు (${liveRain} mm)`; rainStatusElem.style.color = "#0288d1"; }
        else if (rainProb >= 50) { rainStatusElem.innerText = "☁️ పడే అవకాశం ఉంది"; rainStatusElem.style.color = "#e65100"; }
        else { rainStatusElem.innerText = "☀️ వర్షం లేదు (పొడిగా)"; rainStatusElem.style.color = "#2e7d32"; }
      }

      const airTemp = cur.temperature_2m !== undefined ? Math.round(cur.temperature_2m) : "--";
      setElText("farm_air_temp", `${airTemp}°C`);

      const airHum = cur.relative_humidity_2m !== undefined ? Math.round(cur.relative_humidity_2m) : "--";
      setElText("farm_air_humidity", `${airHum}%`);

      const wSpeed = cur.wind_speed_10m !== undefined ? Math.round(cur.wind_speed_10m) : 0;
      const wDirText = getDynamicWindDir(cur.wind_direction_10m || 0);
      setElText("farm_wind_speed", `${wSpeed} km/h (${wDirText})`);

      const dewPt = cur.dew_point_2m !== undefined ? Math.round(cur.dew_point_2m) : "--";
      setElText("farm_dew_point", `${dewPt}°C`);

      const uvIdx = cur.uv_index !== undefined ? Math.round(cur.uv_index) : 0;
      const uvLabel = uvIdx >= 8 ? "చాలా ఎక్కువ" : (uvIdx >= 6 ? "ఎక్కువ" : (uvIdx >= 3 ? "మధ్యస్థం" : "తక్కువ"));
      setElText("farm_uv_index", `${uvIdx} (${uvLabel})`);

      const sprayElem = document.getElementById("farm_spray_advice");
      if (sprayElem) {
        if (liveRain > 0 || rainProb >= 60) { sprayElem.innerText = "❌ స్ప్రే వద్దు (వర్షం)"; sprayElem.style.color = "#c62828"; }
        else if (wSpeed > 18 || (gusts !== "--" && gusts > 25)) { sprayElem.innerText = "⚠️ స్ప్రే వద్దు (ఈదురుగాలులు)"; sprayElem.style.color = "#e65100"; }
        else { sprayElem.innerText = "✅ స్ప్రేకి అనుకూలం"; sprayElem.style.color = "#2e7d32"; }
      }

      const waterElem = document.getElementById("farm_water_advice");
      if (waterElem) {
        if (liveRain > 0 || (rainProb >= 65 && rainMm >= 3)) { waterElem.innerText = "🌧️ తడి వద్దు (వర్షం సూచన)"; waterElem.style.color = "#0288d1"; }
        else if (sm3_9 !== "--" && sm3_9 < 35) { waterElem.innerText = "⚠️ నీరు పెట్టాలి (తేమ తక్కువ)"; waterElem.style.color = "#c62828"; }
        else { waterElem.innerText = "✅ తేమ సరిపడా ఉంది"; waterElem.style.color = "#2e7d32"; }
      }

      const fertElem = document.getElementById("farm_fert_advice");
      if (fertElem) {
        if (liveRain > 0 || rainProb >= 60) { fertElem.innerText = "❌ ఎరువులు వేయవద్దు (వర్షం)"; fertElem.style.color = "#c62828"; }
        else if (sm3_9 !== "--" && sm3_9 >= 35) { fertElem.innerText = "✅ ఎరువులకు అనుకూలం"; fertElem.style.color = "#2e7d32"; }
        else { fertElem.innerText = "⚠️ తడి ఇచ్చిన తర్వాత వేయండి"; fertElem.style.color = "#e65100"; }
      }

      const pestElem = document.getElementById("farm_pest_advice");
      if (pestElem) {
        if (airHum !== "--" && airHum >= 80 && airTemp >= 20 && airTemp <= 32) { pestElem.innerText = "⚠️ బూజు/ఫంగస్ ముప్పు ఎక్కువ"; pestElem.style.color = "#c62828"; }
        else { pestElem.innerText = "✅ సాధారణ స్థితి (ముప్పు తక్కువ)"; pestElem.style.color = "#2e7d32"; }
      }

      const harvestElem = document.getElementById("farm_harvest_advice");
      if (harvestElem) {
        if (liveRain > 0 || rainProb >= 40) { harvestElem.innerText = "❌ ఆరబోయవద్దు (వర్షం ముప్పు)"; harvestElem.style.color = "#c62828"; }
        else if (airHum !== "--" && airHum < 65 && uvIdx >= 4) { harvestElem.innerText = "☀️ కోత & ఆరబోతకు అనుకూలం"; harvestElem.style.color = "#2e7d32"; }
        else { harvestElem.innerText = "☁️ మధ్యస్థం (జాగ్రత్త అవసరం)"; harvestElem.style.color = "#e65100"; }
      }

      const statusElem = document.getElementById("farm_soil_status");
      if (statusElem) {
        if (sm3_9 >= 60) statusElem.innerText = "💧 తడి పుష్కలం";
        else if (sm3_9 >= 35) statusElem.innerText = "🌱 సాగుకు అనుకూలం";
        else statusElem.innerText = "⚠️ నీరు అవసరం";
      }

      const curCape = cur.cape || 0;
      const capeVal = document.getElementById("farm_cape_val");
      const capeSub = document.getElementById("farm_cape_sub");
      if (capeVal) {
        if (curCape > 800) { capeVal.innerText = "తీవ్ర ముప్పు!"; capeVal.style.color = "#ef4444"; if (capeSub) capeSub.innerText = "పిడుగుల ముప్పు ఉంది"; }
        else if (curCape > 350) { capeVal.innerText = "ఉరుములు"; capeVal.style.color = "#f59e0b"; if (capeSub) capeSub.innerText = "తేలికపాటి గాలివాన"; }
        else { capeVal.innerText = "సురక్షితం"; capeVal.style.color = "#22c55e"; if (capeSub) capeSub.innerText = "ప్రమాదం లేదు"; }
      }

      const pastRain = d.daily?.precipitation_sum ? (d.daily.precipitation_sum[0] ?? 0) : 0;
      setElText("farm_past_rain_val", `${pastRain} mm`);
      setElText("farm_past_rain_sub", pastRain > 5 ? "వర్షపాతం నమోదైంది" : "పొడి వాతావరణం");

      const wScore = sm0_1 > 40 ? 25 : (sm0_1 > 30 ? 60 : 90);
      const workVal = document.getElementById("farm_work_val");
      if (workVal) {
        workVal.innerText = `${wScore}%`;
        workVal.style.color = wScore > 70 ? "#22c55e" : (wScore > 40 ? "#f59e0b" : "#ef4444");
      }
      setElText("farm_work_sub", wScore > 70 ? "దుక్కికి అనుకూలం" : "బురదగా ఉంది");

      const pumpVal = document.getElementById("farm_pump_val");
      const pumpSub = document.getElementById("farm_pump_sub");
      if (pumpVal) {
        if (sm3_9 !== "--" && sm3_9 < 22) { pumpVal.innerText = "1 గం. 30 నిమి"; pumpVal.style.color = "#ef4444"; if (pumpSub) pumpSub.innerText = "సాయంత్రం తడి ఇవ్వండి"; }
        else if (sm3_9 !== "--" && sm3_9 < 35) { pumpVal.innerText = "45 నిమి"; pumpVal.style.color = "#f59e0b"; if (pumpSub) pumpSub.innerText = "తేలికపాటి తడి చాలు"; }
        else { pumpVal.innerText = "0 నిమి"; pumpVal.style.color = "#22c55e"; if (pumpSub) pumpSub.innerText = "తడి అవసరం లేదు"; }
      }

      const sprayVal = document.getElementById("farm_spray_val");
      const spraySub = document.getElementById("farm_spray_sub");
      if (sprayVal) {
        if (wSpeed > 15 || liveRain > 0) { sprayVal.innerText = "అనుకూలం కాదు"; sprayVal.style.color = "#ef4444"; if (spraySub) spraySub.innerText = wSpeed > 15 ? "గాలి వేగం ఎక్కువ" : "వర్షం పడుతోంది"; }
        else if (wSpeed >= 5 && wSpeed <= 12) { sprayVal.innerText = "చాలా అనుకూలం"; sprayVal.style.color = "#22c55e"; if (spraySub) spraySub.innerText = "సరైన గాలి వేగం"; }
        else { sprayVal.innerText = "మధ్యస్థం"; sprayVal.style.color = "#f59e0b"; if (spraySub) spraySub.innerText = "ఉదయం/సాయంత్రం మేలు"; }
      }

      const fungVal = document.getElementById("farm_fungus_val");
      const fungSub = document.getElementById("farm_fungus_sub");
      if (fungVal) {
        if (airHum !== "--" && airHum >= 75) { fungVal.innerText = "తీవ్ర ముప్పు"; fungVal.style.color = "#ef4444"; if (fungSub) fungSub.innerText = "అధిక తేమ వల్ల బూజు"; }
        else if (airHum !== "--" && airHum >= 60) { fungVal.innerText = "మధ్యస్థం"; fungVal.style.color = "#eab308"; if (fungSub) fungSub.innerText = "తేలికపాటి జాగ్రత్తలు"; }
        else { fungVal.innerText = "తక్కువ"; fungVal.style.color = "#22c55e"; if (fungSub) fungSub.innerText = "వాతావరణం పొడిగా ఉంది"; }
      }

      const tMin = d.daily?.temperature_2m_min ? Math.round(d.daily.temperature_2m_min[0]) : 20;
      const snowSum = d.daily?.snowfall_sum ? (d.daily.snowfall_sum[0] ?? 0) : 0;
      let coldTitle = "🌿 సాధారణం", coldDesc = "చలి లేదా మంచు ప్రభావం లేదు", coldClr = "#22c55e";
      if (snowSum > 0) { coldTitle = `❄️ హిమపాతం (${snowSum}cm)`; coldDesc = "మంచు కురుస్తుంది - పంటలకు రక్షణ చర్యలు అవసరం"; coldClr = "#0284c7"; }
      else if (tMin <= 3) { coldTitle = "🧊 తుషారం (Frost Alert)"; coldDesc = `${tMin}°C కనిష్టం - గడ్డకట్టే చలి ముప్పు`; coldClr = "#ef4444"; }
      else if (tMin <= 10) { coldTitle = "🥶 తీవ్ర చలి"; coldDesc = `${tMin}°C కనిష్టం - లేత పంటలకు జాగ్రత్త`; coldClr = "#ea580c"; }
      else if (tMin <= 16) { coldTitle = "🧥 మితమైన చలి"; coldDesc = `${tMin}°C కనిష్టం - సాధారణ శీతాకాల వాతావరణం`; coldClr = "#0284c7"; }

      const cValElem = document.getElementById("farm_cold_val");
      if (cValElem) { cValElem.innerText = coldTitle; cValElem.style.color = coldClr; }
      setElText("farm_cold_sub", coldDesc);

      const tMax = d.daily?.temperature_2m_max ? Math.round(d.daily.temperature_2m_max[0]) : 30;
      const gddUnits = Math.max(0, Math.round((((tMax + tMin) / 2) - 10) * 10) / 10);
      let gddTitle = `🌱 ${gddUnits} GDD`, gddDesc = "సమతుల్య పంట ఎదుగుదల", gddClr = "#22c55e";
      if (gddUnits >= 15) { gddTitle = `⚡ ${gddUnits} GDD (వేగవంతం)`; gddDesc = "అధిక ఉష్ణోగ్రత - మొగ్గ, పూత దశ వేగంగా సాగుతుంది"; gddClr = "#0284c7"; }
      else if (gddUnits < 8) { gddTitle = `⏳ ${gddUnits} GDD (మందగమనం)`; gddDesc = "చల్లటి వాతావరణం వల్ల నెమ్మది ఎదుగుదల"; gddClr = "#ea580c"; }

      const gValElem = document.getElementById("farm_gdd_val");
      if (gValElem) { gValElem.innerText = gddTitle; gValElem.style.color = gddClr; }
      setElText("farm_gdd_sub", gddDesc);

      const hourlySlider = document.getElementById("farm_hourly_slider");
      if (hourlySlider && Array.isArray(h.time)) {
        let hHtml = "";
        for (let i = 0; i < Math.min(24, h.time.length); i++) {
          const dt = new Date(h.time[i]);
          let hr = dt.getHours();
          const ampm = hr >= 12 ? "PM" : "AM";
          hr = hr % 12 || 12;
          const tempVal = Math.round(h.temperature_2m?.[i] ?? temp);
          const prob = h.precipitation_probability ? (h.precipitation_probability[i] ?? 0) : 0;
          const icon = prob > 40 ? "🌧️" : (dt.getHours() >= 6 && dt.getHours() <= 18 ? "☀️" : "🌙");

          hHtml += `
            <div style="min-width: 52px; background: #ffffff; border: 1px solid #e0f2fe; border-radius: 8px; padding: 4px 2px; text-align: center; flex-shrink: 0; box-shadow: 0 1px 2px rgba(0,0,0,0.03);">
              <div style="font-size: 10px; font-weight: 700; color: #0f172a; line-height: 1.1;">${hr} ${ampm}</div>
              <div style="font-size: 13.5px; margin: 1px 0;">${icon}</div>
              <div style="font-size: 10.5px; font-weight: 700; color: #0f172a; line-height: 1.1;">${tempVal}°C</div>
              <div style="font-size: 9.5px; color: #0284c7; font-weight: 600; line-height: 1.1;">${prob}%</div>
            </div>
          `;
        }
        hourlySlider.innerHTML = hHtml;
      }
    }

    notifyAgriToast("🌾 ఎంచుకున్న పొలం వాతావరణ నివేదిక సిద్ధమైంది!", "success");
  } catch (err) {
    console.error("Farm metrics fetch error:", err);
    notifyAgriToast("పొలం వాతావరణ వివరాలు లోడ్ కాలేదు. మళ్లీ ప్రయత్నించండి.", "error");
  }
};

async function fetchAreaNameForFarm(lat, lon) {
  const lbl = document.getElementById("selectedFarmLocationName");
  if (lbl) lbl.innerText = `లొకేషన్: ${lat.toFixed(4)}°N, ${lon.toFixed(4)}°E సమాచారం లోడ్ అవుతోంది...`;

  try {
    const res = await fetchWithTimeout(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&addressdetails=1&accept-language=te,en`,
      6000
    );
    if (res && res.ok) {
      const d = await res.json();
      const a = d.address || {};
      const nameParts = [a.village || a.suburb || a.hamlet || "", a.county || a.town || a.city || "", a.state_district || a.district || ""].filter(Boolean);
      if (lbl && nameParts.length > 0) lbl.innerText = `📍 ${nameParts.join(", ")}`;
    }
  } catch (e) {}
}

window.clearSelectedFarm = function () {
  const section = document.getElementById("selectedFarmReportSection");
  if (section) section.style.display = "none";
  selectedFarmLat = null;
  selectedFarmLon = null;

  if (farmMarker && farmMap) {
    farmMap.removeLayer(farmMarker);
    farmMarker = null;
  }

  window.stopLiveRainEffect();
  notifyAgriToast("ఎంచుకున్న పొలం నివేదిక తొలగించబడింది.", "info");
  if (typeof window.renderWeatherWidget === "function") {
    window.renderWeatherWidget(false);
  }
};

window.speakFarmAdvisory = function (type) {
  if (!("speechSynthesis" in window)) {
    notifyAgriAlert("ఆడియో సపోర్ట్ లేదు", "మీ బ్రౌజర్ తెలుగు ఆడియోను సపోర్ట్ చేయడం లేదు.", "warning");
    return;
  }
  if (window.speechSynthesis.speaking) {
    window.speechSynthesis.cancel();
    notifyAgriToast("🔇 ఆడియో నిలిపివేయబడింది.", "info");
    return;
  }

  let textToRead = "";
  if (type === "bulletin") {
    const items = document.querySelectorAll(".agri-bulletin-items-box li");
    if (!items || items.length === 0) return;
    textToRead = "ఈ రోజు వ్యవసాయ బులెటిన్ మరియు సలహాలు. ";
    items.forEach(item => { textToRead += item.innerText.replace(/[\n\r]+/g, " ") + ". "; });
  } else {
    const locName = document.getElementById("selectedFarmLocationName")?.innerText || "పొలం";
    const rainStatus = document.getElementById("farm_rain_status")?.innerText || "";
    const spray = document.getElementById("farm_spray_advice")?.innerText || "";
    const water = document.getElementById("farm_water_advice")?.innerText || "";
    const pest = document.getElementById("farm_pest_advice")?.innerText || "";
    textToRead = `${locName} వివరాలు. ప్రస్తుతం వర్షం: ${rainStatus}. స్ప్రే సలహా: ${spray}. నీటి తడి: ${water}. తెగుళ్ల పరిస్థితి: ${pest}.`;
  }

  const utter = new SpeechSynthesisUtterance(textToRead);
  utter.lang = "te-IN";
  utter.rate = 0.9;
  window.speechSynthesis.speak(utter);
  notifyAgriToast("🔊 వ్యవసాయ సలహా చదువుతోంది...", "info");
};

window.shareFarmToWhatsApp = function () {
  const locName = document.getElementById("selectedFarmLocationName")?.innerText || "ఎంచుకున్న పొలం";
  const rainProb = document.getElementById("farm_rain_prob")?.innerText || "--";
  const rainStatus = document.getElementById("farm_rain_status")?.innerText || "--";
  const temp = document.getElementById("farm_air_temp")?.innerText || "--";
  const spray = document.getElementById("farm_spray_advice")?.innerText || "--";
  const water = document.getElementById("farm_water_advice")?.innerText || "--";

  const message = `🌾 *AgriConnect - పొలం వాతావరణ నివేదిక* 🌾\n\n📍 ${locName}\n🌡️ ఉష్ణోగ్రత: ${temp}\n🌧️ వర్ష సూచన: ${rainProb}\n🌦️ ప్రస్తుత వర్షం: ${rainStatus}\n💧 నీటి తడి: ${water}\n🚜 స్ప్రే సలహా: ${spray}\n\n_AgriConnect ద్వారా పంపబడింది_`;
  notifyAgriToast("📲 వాట్సాప్ షేర్ ఓపెన్ అవుతోంది...", "success");
  window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`, "_blank");
};

window.saveCurrentFarmLocation = async function () {
  if (!selectedFarmLat || !selectedFarmLon) {
    notifyAgriToast("మొదట మ్యాప్‌లో పొలాన్ని ఎంచుకోండి.", "warning");
    return;
  }
  const defName = document.getElementById("selectedFarmLocationName")?.innerText.replace("📍 ", "") || "నా పొలం";
  const farmCustomName = await promptAgriInput(
    "⭐ పొలం సేవ్ చేయండి",
    "ఈ పొలానికి ఒక పేరు ఇవ్వండి (ఉదా: బావి దగ్గర పొలం):",
    defName
  );
  if (!farmCustomName || !String(farmCustomName).trim()) return;

  const cleanName = String(farmCustomName).trim();
  const savedFarms = JSON.parse(localStorage.getItem("agriSavedFarms") || "[]");
  savedFarms.push({ name: cleanName, lat: selectedFarmLat, lon: selectedFarmLon, time: new Date().toLocaleDateString("te-IN") });
  localStorage.setItem("agriSavedFarms", JSON.stringify(savedFarms));
  notifyAgriAlert("పొలం సేవ్ అయింది", `✅ "${cleanName}" విజయవంతంగా సేవ్ అయింది!`, "success");
};

// Live Rain Display Functions
window.startLiveRainEffect = function (dropCount = 40) {
  document.body.classList.add("monsoon-dark-sky");
  let container = document.getElementById("liveRainContainer");
  if (!container) {
    container = document.createElement("div");
    container.id = "liveRainContainer";
    container.className = "rain-container";
    document.body.appendChild(container);
  }
  if (container.dataset.activeCount === String(dropCount) && container.childElementCount === dropCount) {
    container.style.display = "block";
    return;
  }
  container.innerHTML = "";
  container.dataset.activeCount = String(dropCount);
  container.style.display = "block";

  for (let i = 0; i < dropCount; i++) {
    const drop = document.createElement("div");
    drop.className = "raindrop";
    drop.style.left = Math.random() * 100 + "%";
    drop.style.animationDuration = (0.55 + Math.random() * 0.45) + "s";
    drop.style.animationDelay = (Math.random() * 2) + "s";
    container.appendChild(drop);
  }
};

window.stopLiveRainEffect = function () {
  document.body.classList.remove("monsoon-dark-sky");
  const container = document.getElementById("liveRainContainer");
  if (container) {
    container.innerHTML = "";
    container.dataset.activeCount = "0";
    container.style.display = "none";
  }
};
