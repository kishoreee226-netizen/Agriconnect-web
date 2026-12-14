// weather.js - Micro-Accurate GPS, Dynamic Moon Badge & Night/Day Themes

function getDynamicWindDir(deg) {
  const dirs = [
    "ఉత్తరం (N)", "ఈశాన్యం (NE)", "తూర్పు (E)", "ఆగ్నేయం (SE)",
    "దక్షిణం (S)", "నైరుతి (SW)", "పడమర (W)", "వాయవ్యం (NW)"
  ];
  return dirs[Math.round(deg / 45) % 8];
}

// Moon Phase Calculator
function getDynamicMoonPhase(date) {
  let year = date.getFullYear();
  let month = date.getMonth() + 1;
  let day = date.getDate();

  if (month < 3) {
    year--;
    month += 12;
  }
  let a = Math.floor(year / 100);
  let b = Math.floor(a / 4);
  let c = 2 - a + b;
  let e = Math.floor(365.25 * (year + 4716));
  let f = Math.floor(30.6001 * (month + 1));
  let jd = c + day + e + f - 1524.5;
  let cycles = (jd - 2451549.5) / 29.53058770576;
  let phase = cycles - Math.floor(cycles);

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

// High Accuracy GPS Pinpointer
function getAccuratePhoneGPS() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("మొబైల్‌లో GPS సదుపాయం లేదు."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      (err) => reject(new Error("మొబైల్ లొకేషన్ (GPS) ఆన్ చేసి పర్మిషన్ ఇవ్వండి.")),
      { enableHighAccuracy: true, timeout: 9000, maximumAge: 0 }
    );
  });
}

// Exact Micro-Location Parser (Extracts Colony / Street directly from Live GPS)
async function fetchAccurateAreaName(lat, lon) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=te,en`;
    const res = await fetch(url);
    if (res.ok) {
      const d = await res.json();
      
      // Nominatim ఇచ్చే పూర్తి చిరునామా నుండి భాగాలు
      const fullDisplay = d.display_name || "";
      const rawParts = fullDisplay.split(",").map(s => s.trim()).filter(Boolean);

      // చిరునామాలోని మొదటి 1-2 పదాలే కాలనీ / వీధి / గ్రామం అవుతాయి
      let cleanParts = [];
      for (const part of rawParts) {
        const lower = part.toLowerCase();
        // పిన్‌కోడ్, దేశం, రాష్ట్రం, బేసిన్ లాంటివి తీసివేయడం
        if (
          !/^\d{5,6}$/.test(part) &&
          !lower.includes("india") &&
          !lower.includes("తెలంగాణ") &&
          !lower.includes("telangana") &&
          !lower.includes("basin")
        ) {
          // ఒకే పదం మళ్లీ రాకుండా చూసుకోవడం
          if (!cleanParts.some(cp => cp.toLowerCase() === lower)) {
            cleanParts.push(part);
          }
        }
        if (cleanParts.length >= 3) break; // కేవలం కాలనీ, ఊరు, జిల్లా సరిపోతాయి
      }

      if (cleanParts.length > 0) {
        return `📍 ${cleanParts.join(", ")} (లైవ్ GPS)`;
      }
    }
  } catch (err) {
    // network issue
  }

  return `📍 GPS: ${lat.toFixed(4)}°N, ${lon.toFixed(4)}°E (లైవ్ GPS)`;
}

window.renderWeatherWidget = async function() {
  const container = document.getElementById("weather-container");
  if (!container) return;

  const refreshBtn = document.getElementById("weather-refresh-btn");
  if (refreshBtn) {
    refreshBtn.classList.add("btn-refresh-active");
    refreshBtn.innerHTML = "⏳ లోడ్ అవుతోంది...";
  }

  try {
    const loc = await getAccuratePhoneGPS();
    const lat = loc.lat;
    const lon = loc.lon;

    const currentVars = [
      "temperature_2m",
      "relative_humidity_2m",
      "is_day",
      "precipitation",
      "rain",
      "weather_code",
      "wind_speed_10m",
      "wind_direction_10m",
      "wind_gusts_10m",
      "soil_moisture_0_to_1cm",
      "soil_moisture_3_to_9cm",
      "soil_moisture_9_to_27cm",
      "soil_temperature_0_to_7cm",
      "uv_index",
      "dew_point_2m",
      "et0_fao_evapotranspiration",
      "vapour_pressure_deficit",
      "shortwave_radiation_instant"
    ].join(",");

    const dailyVars = [
      "weather_code",
      "temperature_2m_max",
      "temperature_2m_min",
      "precipitation_probability_max",      "sunrise",
    "sunset"
    ].join(",");

    const apiUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=${currentVars}&daily=${dailyVars}&timezone=auto`;

    const [weatherRes, placeDisplay] = await Promise.all([
      fetch(apiUrl),
      fetchAccurateAreaName(lat, lon)
    ]);

    if (!weatherRes.ok) throw new Error("సర్వర్ నుంచి వాతావరణ సమాచారం రాలేదు.");
    const data = await weatherRes.json();

    const c = data.current;
    const d = data.daily;
    const isDay = c.is_day === 1;
   
     // Live Rain Detection (Kevalam nijamga ground rain padithe ne ON avvali)
    const isRainingNow = Number(c.rain || 0) > 0.1;

    if (isRainingNow) {
      startLiveRainEffect(40);
    } else {
      stopLiveRainEffect();
    }

    // Digital Time
    const now = new Date();
const targetTz = data.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
const liveClock = now.toLocaleTimeString('en-US', {
  timeZone: targetTz,
  hour: 'numeric',
  minute: '2-digit',
  hour12: true
});

    const moon = getDynamicMoonPhase(now);
    const weatherCond = parseDynamicWMO(c.weather_code, isDay);
    const temp = Math.round(c.temperature_2m);
    const humidity = Math.round(c.relative_humidity_2m);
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
    const rainProb = (d && d.precipitation_probability_max) ? d.precipitation_probability_max[0] : 0;
    const currentRainRate = Number(c.precipitation || c.rain || 0).toFixed(1);

  // Dynamic Advisory - Smart Farm Bulletins (Live GPS Data)
    let agriBulletins = [];

    // 1. స్ప్రేయింగ్ సలహా (Using exact old variables)
    if (Number(currentRainRate) > 0 || c.weather_code >= 51 || rainProb >= 60) {
      agriBulletins.push(`⚠️ <b>స్ప్రేయింగ్:</b> వర్షం పడే అవకాశం ఉంది (${rainProb}% - ${currentRainRate} mm). పిచికారీ వెంటనే ఆపండి.`);
    } else if (Number(windSpeed) > 18 || Number(windGusts) > 25) {
      agriBulletins.push(`⚠️ <b>స్ప్రేయింగ్:</b> ఈదురుగాలులు అధికంగా ఉన్నాయి (${windGusts} km/h). పిచికారీ కాసేపు ఆపండి!`);
    } else {
      agriBulletins.push(`✅ <b>స్ప్రేయింగ్:</b> గాలి సాధారణంగా ఉంది (${windSpeed} km/h). మందుల పిచికారీ పనులకు అనువైన సమయం.`);
    }

    // 2. ఎరువుల యాజమాన్యం
    if (rainProb >= 50 || Number(currentRainRate) > 2) {
      agriBulletins.push(`🌧️ <b>ఎరువులు:</b> వర్ష సూచన అధికంగా ఉంది (${rainProb}%). ఎరువుల వినియోగం వాయిదా వేయండి.`);
    } else {
      agriBulletins.push(`🌾 <b>ఎరువులు:</b> వాతావరణం పొడిగా ఉంది, ఎరువుల వినియోగానికి ఎలాంటి ఆటంకం లేదు.`);
    }

    // 3. నీటిపారుదల సలహా
    if (sMoistRoot < 35) {
      agriBulletins.push(`💧 <b>నీటిపారుదల:</b> నేలలో తేమ తక్కువగా ఉంది. పంటకు స్వల్పంగా తడి అందించడం మంచిది.`);
    } else if (sMoistRoot >= 60) {
      agriBulletins.push(`🚫 <b>నీటిపారుదల:</b> నేలలో సరిపడా తేమ ఉంది, ప్రస్తుతం నీరు పెట్టవలసిన అవసరం లేదు.`);
    } else {
      agriBulletins.push(`💧 <b>నీటిపారుదల:</b> నేలలో తేమ సాధారణ సమతుల్యంగా ఉంది.`);
    }

    // 4. తెగుళ్ల ముప్పు సూచన
    if (c.relative_humidity_2m > 80) {
      agriBulletins.push(`🔬 <b>తెగుళ్ల ముప్పు:</b> గాలిలో తేమ శాతం ఎక్కువ (${c.relative_humidity_2m}%). బూజు, శిలీంధ్ర తెగుళ్లు ఆశించే అవకాశం ఉంది.`);
    } else {
      agriBulletins.push(`🔬 <b>తెగుళ్ల ముప్పు:</b> వాతావరణంలో తెగుళ్ల ప్రభావం సాధారణ స్థాయిలోనే ఉంది.`);
    }

        let bulletinItemsHtml = "";
    for (let i = 0; i < agriBulletins.length; i++) {
      bulletinItemsHtml += `<li class="agri-bulletin-row">${agriBulletins[i]}</li>`;
    }

                let sprayBoxHtml = `
      <div class="agri-bulletin-card">
        <div class="agri-bulletin-top">
          <div class="agri-bulletin-header-title">
           <span onclick="speakFarmAdvisory('bulletin')" style="cursor: pointer; padding: 2px 4px;" title="సలహా వినండి">📢</span>

            <span>ఈ రోజు వ్యవసాయ బులెటిన్ & సలహాలు</span>
          </div>
          <span class="agri-bulletin-live-badge">Live</span>
        </div>
        <ul class="agri-bulletin-items-box">
          ${bulletinItemsHtml}
        </ul>
        <div class="agri-bulletin-footer">
          <span class="agri-bulletin-imd-title">🏛️ IMD - గ్రామీణ కృషి మౌసమ్ సేవా (GKMS)</span>
          <a href="https://agromet.imd.gov.in" target="_blank" class="agri-bulletin-imd-btn">జిల్లా బులెటిన్ &rarr;</a>
        </div>
      </div>
    `;



    let soilBadge = "";
    if (sMoistRoot >= 60) {
      soilBadge = `<span class="badge badge-success">💧 తడి పుష్కలం</span>`;
    } else if (sMoistRoot >= 35) {
      soilBadge = `<span class="badge badge-neutral">🌱 తేమ సాధారణం</span>`;
    } else {
      soilBadge = `<span class="badge badge-danger">⚠️ నేల ఆరిపోయింది</span>`;
    }

    const uvDesc = (c.uv_index || 0) >= 8 ? "చాలా ఎక్కువ" : ((c.uv_index || 0) >= 5 ? "మధ్యస్థం" : "తక్కువ");

    // 4 Days Forecast
    const teluguDays = ["ఆది", "సోమ", "మంగళ", "బుధ", "గురు", "శుక్ర", "శని"];
    let forecastHtml = "";
    if (d && d.time) {
      for (let i = 1; i <= 4; i++) {
        if (!d.time[i]) break;
        const targetDate = new Date(d.time[i]);
        const dayTitle = i === 1 ? "రేపు" : (i === 2 ? "ఎల్లుండి" : teluguDays[targetDate.getDay()]);
        const maxT = Math.round(d.temperature_2m_max[i] != null ? d.temperature_2m_max[i] : temp);
        const minT = Math.round(d.temperature_2m_min[i] != null ? d.temperature_2m_min[i] : (temp - 5));
        const pMax = d.precipitation_probability_max[i] || 0;
        const dayWmo = parseDynamicWMO(d.weather_code[i] || 0, true);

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

    container.innerHTML = `
      <div class="weather-card ${isDay ? 'weather-day-theme' : 'weather-night-theme'}">
        
        <div class="weather-header">
          <div class="weather-title">
            <span>🌦️</span> లైవ్ వాతావరణం & సాగు సలహా
          </div>
          <button id="weather-refresh-btn" onclick="window.renderWeatherWidget()" class="btn-refresh">
            🔄 రీఫ్రెష్
          </button>
        </div>

        <div class="weather-main-row">
          <div class="weather-temp-block">
            <div class="temp-clock-row">
              <span class="weather-temp-val">${temp}°C</span>
              <span class="weather-digital-clock">🕒 ${liveClock}</span>
            </div>
            <div class="weather-status-sub">${weatherCond.text}</div>
            <div class="weather-icons-combo">
              <span class="main-wmo-icon">${weatherCond.icon}</span>
              <div class="moon-phase-badge">
                <span>${moon.icon}</span>
                <span>${moon.name}</span>
              </div>
            </div>
          </div>
          <div class="weather-stats-list">
            <div>💨 గాలి వేగం: <strong>${windSpeed} km/h</strong></div>
            <div>🧭 గాలి దిశ: <strong>${windDir}</strong></div>
            <div>💧 గాలిలో తేమ: <strong>${humidity}%</strong></div>
            <div>🌧️ వర్ష సూచన: <strong>${rainProb}% (${currentRainRate} mm)</strong></div>
            <div>☀️ UV ఇండెక్స్: <strong>${c.uv_index || 0} (${uvDesc})</strong></div>
          </div>
        </div>

        ${sprayBoxHtml}

 <!-- Main Weather: Sun Progress Tracker -->
            <div class="sun-tracker-container">
              <div class="sun-tracker-header">
                <span id="main_sunrise">🌅 --</span>
                <span id="main_sun_status" class="sun-tracker-badge">సూర్యుని గమనం</span>
                <span id="main_sunset">🌇 --</span>
              </div>
              
              <div class="sun-tracker-track">
                <div id="main_sun_bar" class="sun-tracker-bar"></div>
                <div id="main_sun_cursor" class="sun-tracker-cursor">☀️</div>
              </div>
            </div>

        <div class="forecast-section">
          <div class="forecast-header">📅 రాబోయే 4 రోజుల అంచనా:</div>
          <div class="forecast-row">
            ${forecastHtml}
          </div>
        </div>

                <details class="agri-drawer">
          <summary class="agri-drawer-summary">
            <span>🌱 ప్రత్యేక నేల తేమ & వ్యవసాయ వివరాలు</span>
            <span class="drawer-arrow">వివరాలు ▼</span>
          </summary>
          
          <!-- ప్రస్తుత లైవ్ GPS 8 కార్డ్స్ (ఇవి మారవు) -->
          <div class="agri-drawer-grid">
            <div class="agri-metric-tile">
              <div class="agri-metric-label">పైనేల తేమ (0-1 cm)</div>
              <div class="agri-metric-value text-blue">${sMoistTop}%</div>
            </div>
            <div class="agri-metric-tile">
              <div class="agri-metric-label">వేర్ల వద్ద తేమ (3-9 cm)</div>
              <div class="agri-metric-value text-blue">${sMoistRoot}% ${soilBadge}</div>
            </div>
            <div class="agri-metric-tile">
              <div class="agri-metric-label">లోతు నేల తేమ (9-27 cm)</div>
              <div class="agri-metric-value text-blue">${sMoistSub}%</div>
            </div>
            <div class="agri-metric-tile">
              <div class="agri-metric-label">నేల ఉష్ణోగ్రత</div>
              <div class="agri-metric-value text-orange">${soilTemp}°C</div>
            </div>
            <div class="agri-metric-tile">
              <div class="agri-metric-label">నీటి ఆవిరి (ET₀)</div>
              <div class="agri-metric-value text-green">${et0} mm/రోజు</div>
            </div>
            <div class="agri-metric-tile">
              <div class="agri-metric-label">సౌరశక్తి (Solar Power)</div>
              <div class="agri-metric-value text-orange">${solarPow} W/m²</div>
            </div>
            <div class="agri-metric-tile">
              <div class="agri-metric-label">ఆకుల ఒత్తిడి (VPD)</div>
              <div class="agri-metric-value text-green">${vpd} kPa</div>
            </div>
            <div class="agri-metric-tile">
              <div class="agri-metric-label">ఈదురుగాలులు (Gusts)</div>
              <div class="agri-metric-value text-dark">${windGusts} km/h</div>
            </div>
         
                  <!-- 9. వ్యవసాయ విద్యుత్ -->
          <div class='agri-metric-tile'>
            <div class='agri-metric-label'>⚡ వ్యవసాయ విద్యుత్</div>
            <div class='agri-metric-value text-green' id='drawerPwrStatus'>🟢 3-ఫేస్ ఆన్</div>
          </div>

          <div class='agri-metric-tile'>
            <div class='agri-metric-label'>💧 భూగర్భ జల మట్టం</div>
            <div class='agri-metric-value text-blue' id='drawerWaterTableVal'>50-65 అడుగులు</div>
          </div>

          </div>

          <!-- కొత్త ఫీచర్: పొలాన్ని మ్యాప్‌లో ఎంచుకునే బటన్ -->
          <div style="margin-top: 15px; padding: 12px; background: #f0fdf4; border: 1.5px dashed #86efac; border-radius: 12px; text-align: center;">
            <p style="margin: 0 0 8px 0; font-size: 12px; color: #166534; font-weight: 600;">
              🌾 మీరు మీ వ్యవసాయ భూమి వద్ద లేరా?
            </p>
            <button 
              type="button" 
              onclick="openFarmMapModal()" 
              style="background: #2e7d32; color: #ffffff; border: none; border-radius: 8px; padding: 8px 14px; font-size: 12px; font-weight: bold; cursor: pointer;">
              📍 మ్యాప్‌లో పొలాన్ని ఎంచుకోండి
            </button>
          </div>

          <!-- ఎంచుకున్న పొలం తాలూకు 8 కార్డ్స్ (మ్యాప్‌లో పిన్ పెట్టినప్పుడు మాత్రమే కింద కనిపిస్తాయి) -->
          <div id="selectedFarmReportSection" style="display: none; margin-top: 15px; padding-top: 12px; border-top: 1px solid #bbf7d0;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
              <div>
                <span style="font-size: 13px; font-weight: bold; color: #15803d;">🌾 ఎంచుకున్న పొలం నివేదిక</span>
                <div id="selectedFarmLocationName" style="font-size: 11px; color: #4b5563; margin-top: 2px;"></div>
              </div>
              <button 
                type="button" 
                onclick="clearSelectedFarm()" 
                style="background: #fee2e2; color: #b91c1c; border: 1px solid #fca5a5; border-radius: 6px; padding: 3px 8px; font-size: 11px; cursor: pointer;">
                ✖ తీసివేయి
              </button>
            </div>

            <!-- Action Strip: ఆడియో, వాట్సాప్, సేవ్ పొలం -->
            <div style="display: flex; gap: 8px; margin: 10px 0 12px 0; overflow-x: auto; padding-bottom: 4px;">
              <button 
                type="button" 
                onclick="speakFarmAdvisory()" 
                style="flex: 1; min-width: 95px; background: #e0f2fe; color: #0284c7; border: 1px solid #7dd3fc; border-radius: 8px; padding: 6px 8px; font-size: 11px; font-weight: bold; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 4px;">
                🔊 సలహా వినండి
              </button>

              <button 
                type="button" 
                onclick="shareFarmToWhatsApp()" 
                style="flex: 1; min-width: 95px; background: #dcfce7; color: #15803d; border: 1px solid #86efac; border-radius: 8px; padding: 6px 8px; font-size: 11px; font-weight: bold; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 4px;">
                📲 వాట్సాప్ షేర్
              </button>

              <button 
                type="button" 
                onclick="saveCurrentFarmLocation()" 
                style="flex: 1; min-width: 95px; background: #fef9c3; color: #a16207; border: 1px solid #fde047; border-radius: 8px; padding: 6px 8px; font-size: 11px; font-weight: bold; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 4px;">
                ⭐ పొలం సేవ్ చేయి
              </button>
            </div>

  <!-- DYNAMIC ARC SUN TRACKER (TIME -> TEMP -> DATE STACK) -->
<div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 12px 14px 10px; margin-bottom: 14px; box-sizing: border-box; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
  
  <!-- Header Row -->
  <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px;">
    <span style="font-size: 12px; font-weight: 700; color: #1b4332;">☀️ సూర్య గమనం & పగటి సమయం</span>
    <span id="dstDayNightBadge" style="font-size: 10.5px; font-weight: 700; padding: 2px 8px; border-radius: 10px; background: #ede9fe; color: #6d28d9; border: 1px solid #ddd6fe;">రాత్రి</span>
  </div>

  <!-- Semi-Circle Arc Area -->
  <div style="position: relative; width: 100%; max-width: 230px; height: 92px; margin: 0 auto;">
    <svg viewBox="0 0 240 95" style="width: 100%; height: 100%; overflow: visible;">
      
      <path id="dstBaseTrack" d="M 25 85 A 95 70 0 0 1 215 85" fill="none" stroke="#cbd5e1" stroke-width="2.5" />
      <path id="dstProgressArc" d="M 25 85 A 95 70 0 0 1 215 85" fill="none" stroke="#f59e0b" stroke-width="3" stroke-linecap="round" stroke-dasharray="260" stroke-dashoffset="0" />
    </svg>
    
    <div id="dstSunIcon" style="position: absolute; width: 24px; height: 24px; font-size: 16px; display: flex; align-items: center; justify-content: center; transform: translate(-50%, -50%); transition: left 0.4s ease, top 0.4s ease; left: 215px; top: 72px; z-index: 2;">🌙</div>

    <!-- 3-LINE VERTICAL STACK (TIME -> TEMP -> DATE) -->
    <div style="position: absolute; bottom: 8px; left: 50%; transform: translateX(-50%); text-align: center; pointer-events: none; width: 100%;">
      <div id="dstCenterTime" style="font-size: 13.5px; font-weight: 800; color: #1e293b; line-height: 1.1;">--:--</div>
      <div id="dstCenterTemp" style="font-size: 12px; font-weight: 700; color: #2563eb; line-height: 1.1; margin-top: 1px;">--°C</div>
      <div id="dstCenterDate" style="font-size: 11px; font-weight: 600; color: #334155; line-height: 1.1; margin-top: 2px;">--</div>
    </div>
  </div>

  <!-- Footer Info Row -->
  <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 6px; padding: 0 4px;">
    <div style="text-align: left; min-width: 65px;">
      <div style="font-size: 10px; color: #64748b;">సూర్యోదయం</div>
      <b id="farm_sunrise" style="font-size: 12px; color: #1e293b;">--</b>
    </div>

    <div id="dstStatusText" style="font-size: 10.5px; font-weight: 700; color: #6d28d9; background: #f5f3ff; border: 1px solid #ddd6fe; padding: 3px 8px; border-radius: 12px; text-align: center; white-space: nowrap;">
      రాత్రి సమయం (చంద్రుడు)
    </div>

    <div style="text-align: right; min-width: 65px;">
      <div style="font-size: 10px; color: #64748b;">సూర్యాస్తమయం</div>
      <b id="farm_sunset" style="font-size: 12px; color: #1e293b;">--</b>
    </div>
  </div>

</div>


            <div class="agri-drawer-grid">
              <div class="agri-metric-tile">
                <div class="agri-metric-label">పైనేల తేమ (0-1 cm)</div>
                <div id="farm_soil_0_1" class="agri-metric-value text-blue">--</div>
              </div>
              <div class="agri-metric-tile">
                <div class="agri-metric-label">వేర్ల వద్ద తేమ (3-9 cm)</div>
                <div id="farm_soil_3_9" class="agri-metric-value text-blue">--</div>
                <div id="farm_soil_status" style="font-size: 10px; color: #15803d; font-weight: bold; margin-top: 2px;">--</div>
              </div>
              <div class="agri-metric-tile">
                <div class="agri-metric-label">లోతు నేల తేమ (9-27 cm)</div>
                <div id="farm_soil_9_27" class="agri-metric-value text-blue">--</div>
              </div>
              <div class="agri-metric-tile">
                <div class="agri-metric-label">నేల ఉష్ణోగ్రత</div>
                <div id="farm_soil_temp" class="agri-metric-value text-orange">--</div>
              </div>
              <div class="agri-metric-tile">
                <div class="agri-metric-label">నీటి ఆవిరి (ET₀)</div>
                <div id="farm_et0" class="agri-metric-value text-green">--</div>
              </div>
              <div class="agri-metric-tile">
                <div class="agri-metric-label">సౌరశక్తి (Solar Power)</div>
                <div id="farm_solar" class="agri-metric-value text-orange">--</div>
              </div>
              <div class="agri-metric-tile">
                <div class="agri-metric-label">ఆకుల ఒత్తిడి (VPD)</div>
                <div id="farm_vpd" class="agri-metric-value text-green">--</div>
              </div>
              <div class="agri-metric-tile">
                <div class="agri-metric-label">ఈదురుగాలులు (Gusts)</div>
                <div id="farm_gusts" class="agri-metric-value text-dark">--</div>
              </div>
              <!-- 9. వర్ష సూచన -->
              <div class="agri-metric-tile">
                <div class="agri-metric-label">వర్ష సూచన (Rain Forecast)</div>
                <div id="farm_rain_prob" class="agri-metric-value text-blue">--</div>
              </div>

              <!-- 10. వర్ష స్థితి -->
              <div class="agri-metric-tile">
                <div class="agri-metric-label">వర్ష స్థితి (Live Rain)</div>
                <div id="farm_rain_status" class="agri-metric-value text-green">--</div>
              </div>

              <!-- 11. పొలం ఉష్ణోగ్రత -->
              <div class="agri-metric-tile">
                <div class="agri-metric-label">పొలం ఉష్ణోగ్రత (Temp)</div>
                <div id="farm_air_temp" class="agri-metric-value text-orange">--</div>
              </div>

              <!-- 12. గాలిలో తేమ -->
              <div class="agri-metric-tile">
                <div class="agri-metric-label">గాలిలో తేమ (Humidity)</div>
                <div id="farm_air_humidity" class="agri-metric-value text-blue">--</div>
              </div>

              <!-- 13. గాలి వేగం & దిశ -->
              <div class="agri-metric-tile">
                <div class="agri-metric-label">గాలి వేగం & దిశ</div>
                <div id="farm_wind_speed" class="agri-metric-value text-dark">--</div>
              </div>

              <!-- 14. మంచు బిందువు -->
              <div class="agri-metric-tile">
                <div class="agri-metric-label">మంచు బిందువు (Dew Point)</div>
                <div id="farm_dew_point" class="agri-metric-value text-green">--</div>
              </div>

              <!-- 15. UV ఇండెక్స్ -->
              <div class="agri-metric-tile">
                <div class="agri-metric-label">UV ఇండెక్స్ (ఎండ తీవ్రత)</div>
                <div id="farm_uv_index" class="agri-metric-value text-orange">--</div>
              </div>

              <!-- 16. స్ప్రే సలహా -->
              <div class="agri-metric-tile">
                <div class="agri-metric-label">మందుల స్ప్రే (Spray Alert)</div>
                <div id="farm_spray_advice" class="agri-metric-value" style="font-size: 11px; font-weight: bold; margin-top: 4px;">--</div>
              </div>

              <!-- 17. నీటి తడి సలహా -->
              <div class="agri-metric-tile">
                <div class="agri-metric-label">నీటి తడి (Irrigation Alert)</div>
                <div id="farm_water_advice" class="agri-metric-value" style="font-size: 11px; font-weight: bold; margin-top: 4px;">--</div>
              </div>

              <!-- 18. ఎరువుల సమయం -->
              <div class="agri-metric-tile">
                <div class="agri-metric-label">ఎరువుల సమయం (Fertilizer)</div>
                <div id="farm_fert_advice" class="agri-metric-value" style="font-size: 11px; font-weight: bold; margin-top: 4px;">--</div>
              </div>

              <!-- 19. తెగుళ్ల & బూజు ముప్పు -->
              <div class="agri-metric-tile">
                <div class="agri-metric-label">తెగుళ్ల ముప్పు (Pest/Fungus)</div>
                <div id="farm_pest_advice" class="agri-metric-value" style="font-size: 11px; font-weight: bold; margin-top: 4px;">--</div>
              </div>

              <!-- 20. కోత & ఆరబోత అనుకూలత -->
              <div class="agri-metric-tile">
                <div class="agri-metric-label">కోత & ఆరబోత (Harvest)</div>
                <div id="farm_harvest_advice" class="agri-metric-value" style="font-size: 11px; font-weight: bold; margin-top: 4px;">--</div>
              </div>
              <!-- 21. పిడుగుల ముప్పు -->
              <div class="agri-metric-tile">
                <div class="agri-metric-label">పిడుగుల ముప్పు (Lightning)</div>
                <div id="farm_cape_val" class="agri-metric-value text-green" style="font-size: 13px;">--</div>
                <div id="farm_cape_sub" style="font-size: 9.5px; color: #64748b; margin-top: 2px;">--</div>
              </div>

              <!-- 22. గత 24 గంటల వర్షం -->
              <div class="agri-metric-tile">
                <div class="agri-metric-label">గత 24 గం. వర్షం (Past Rain)</div>
                <div id="farm_past_rain_val" class="agri-metric-value text-blue">0.0 mm</div>
                <div id="farm_past_rain_sub" style="font-size: 9.5px; color: #64748b; margin-top: 2px;">--</div>
              </div>

              <!-- 23. దుక్కి & ట్రాక్టర్ -->
              <div class="agri-metric-tile">
                <div class="agri-metric-label">దుక్కి అనుకూలత (Field Work)</div>
                <div id="farm_work_val" class="agri-metric-value text-green">--%</div>
                <div id="farm_work_sub" style="font-size: 9.5px; color: #64748b; margin-top: 2px;">--</div>
              </div>

              <!-- 24. బోరు / డ్రిప్ సమయం -->
              <div class="agri-metric-tile">
                <div class="agri-metric-label">బోరు సమయం (Pump Timer)</div>
                <div id="farm_pump_val" class="agri-metric-value text-blue" style="font-size: 13px;">0 నిమి</div>
                <div id="farm_pump_sub" style="font-size: 9.5px; color: #64748b; margin-top: 2px;">--</div>
              </div>

              <!-- 25. స్ప్రే విండో -->
              <div class="agri-metric-tile">
                <div class="agri-metric-label">స్ప్రే విండో (Spray Timing)</div>
                <div id="farm_spray_val" class="agri-metric-value text-green" style="font-size: 12.5px;">--</div>
                <div id="farm_spray_sub" style="font-size: 9.5px; color: #64748b; margin-top: 2px;">--</div>
              </div>

              <!-- 26. బూజు & తెగుళ్లు -->
              <div class="agri-metric-tile">
                <div class="agri-metric-label">బూజు ముప్పు (Fungus Risk)</div>
                <div id="farm_fungus_val" class="agri-metric-value text-orange" style="font-size: 12.5px;">--</div>
                <div id="farm_fungus_sub" style="font-size: 9.5px; color: #64748b; margin-top: 2px;">--</div>
              </div>
<!-- Row: Card 27 & Card 28 -->
<!-- Card 27: Cold, Frost & Snow Alert -->
<div class="agri-metric-tile">
  <div class="agri-metric-label">చలి & హిమపాతం (Cold & Snow)</div>
  <div id="farm_cold_val" class="agri-metric-value" style="font-size: 13px;">--</div>
  <div id="farm_cold_sub" style="font-size: 9.5px; color: #64748b; margin-top: 2px;">--</div>
</div>

<!-- Card 28: Crop Growth (GDD) -->
<div class="agri-metric-tile">
  <div class="agri-metric-label">ఎదుగుదల వేగం (Crop GDD)</div>
  <div id="farm_gdd_val" class="agri-metric-value" style="font-size: 13px;">--</div>
  <div id="farm_gdd_sub" style="font-size: 9.5px; color: #64748b; margin-top: 2px;">--</div>
</div>

            </div>
           <!-- 24-Hour Slider -->
            <div style="margin-top: 10px; background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 10px; padding: 7px 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.04);">
              <div style="font-size: 11px; font-weight: 700; color: #0369a1; margin-bottom: 5px;">
               🕒 రాబోయే 24 గంటల వాతావరణం (Hourly Slider)
              </div>
              <div id="farm_hourly_slider" style="display: flex; gap: 6px; overflow-x: auto; padding-bottom: 2px;">
                <!-- JS auto fill -->
              </div>
            </div>

     <!-- 3-Day Rain Forecast Strip -->
            <div style="margin-top: 10px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 10px; padding: 7px 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.04);">
              <div style="font-size: 11px; font-weight: 700; color: #166534; margin-bottom: 5px;">
                🌧️ రాబోయే 3 రోజుల వర్ష సూచన (పొలం ప్రాంతం)
              </div>
              <div id="farm_3day_rain" style="display: flex; gap: 6px; justify-content: space-between;">
                <!-- JS tho auto fill avthundi -->
              </div>
            </div>

          </div>

        </details>

        <div class="weather-footer">
          ${placeDisplay}
        </div>

      </div>
    `;
    // Main Weather Sun Tracker Logic
    if (d && d.sunrise && d.sunset) {
      const formatTime = (isoStr) => {
        if (!isoStr) return "--";
        const dt = new Date(isoStr);
        let h = dt.getHours();
        const m = dt.getMinutes().toString().padStart(2, '0');
        const ampm = h >= 12 ? 'PM' : 'AM';
        h = h % 12 || 12;
        return `${h}:${m} ${ampm}`;
      };

      const riseTime = new Date(d.sunrise[0]).getTime();
      const setTime = new Date(d.sunset[0]).getTime();
      const curTime = new Date().getTime();

      const riseElem = document.getElementById("main_sunrise");
      const setElem = document.getElementById("main_sunset");
      const barElem = document.getElementById("main_sun_bar");
      const cursorElem = document.getElementById("main_sun_cursor");
      const statusElem = document.getElementById("main_sun_status");

      if (riseElem) riseElem.innerText = `🌅 ${formatTime(d.sunrise[0])}`;
      if (setElem) setElem.innerText = `🌇 ${formatTime(d.sunset[0])}`;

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

  } catch (err) {
    container.innerHTML = `
      <div style="background:#ffffff; border-radius:18px; padding:20px; text-align:center; border:1px solid #fee2e2; max-width:480px; margin:12px auto;">
        <div style="font-size:13px; color:#ef4444; font-weight:700;">⚠️ ${err.message}</div>
        <div style="font-size:11px; color:#64748b; margin-top:4px;">ఫోన్ GPS పర్మిషన్ ఆన్ చేసి రీఫ్రెష్ చేయండి.</div>
        <button onclick="window.renderWeatherWidget()" class="btn-refresh" style="margin-top:10px;">🔄 మళ్లీ ప్రయత్నించండి</button>
      </div>
    `;
  }
};

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", window.renderWeatherWidget);
} else {
  window.renderWeatherWidget();
}
// ==================== FARM PIN MAP & DETAILS LOGIC ==================== //
let farmMap = null;
let farmMarker = null;
let selectedFarmLat = null;
let selectedFarmLon = null;

// మ్యాప్ మోడల్ పాపప్‌ను డైనమిక్‌గా క్రియేట్ చేసే ఫంక్షన్
function ensureFarmModalExists() {
  if (document.getElementById("farmMapModal")) return;

  const modalHtml = `
    <div id="farmMapModal" style="display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.75); z-index: 99999; justify-content: center; align-items: center; padding: 15px;">
      <div style="background: #ffffff; width: 100%; max-width: 460px; border-radius: 16px; overflow: hidden; display: flex; flex-direction: column; max-height: 90vh; box-shadow: 0 10px 25px rgba(0,0,0,0.3);">
        
        <!-- మోడల్ హెడర్ -->
        <div style="background: #2e7d32; color: #ffffff; padding: 12px 16px; display: flex; justify-content: space-between; align-items: center;">
          <span style="font-weight: bold; font-size: 14px;">📍 మీ పొలాన్ని ఎంచుకోండి</span>
          <span onclick="closeFarmMapModal()" style="font-size: 24px; cursor: pointer; line-height: 1; font-weight: bold;">&times;</span>
        </div>

        <!-- ఊరి పేరు వెతికే సెర్చ్ బాక్స్ -->
        <div style="padding: 10px; display: flex; gap: 6px; background: #f9f9f9; border-bottom: 1px solid #e0e0e0;">
          <input 
            type="text" 
            id="modalVillageInput" 
            placeholder="ఊరు / మండలం పేరు టైప్ చేయండి..." 
            style="flex: 1; padding: 8px 10px; border: 1px solid #ccc; border-radius: 6px; font-size: 13px; outline: none;"
          />
          <button 
            type="button" 
            onclick="searchVillageOnMap()" 
            style="background: #2e7d32; color: #fff; border: none; border-radius: 6px; padding: 0 14px; font-size: 13px; font-weight: bold; cursor: pointer;">
            వెతుకు
          </button>
        </div>

        <div style="padding: 6px 12px; font-size: 11px; color: #166534; background: #e8f5e9;">
          💡 మ్యాప్‌లో మీ పొలం ఉన్న చోట వేలితో ట్యాప్ చేస్తే పిన్ పడుతుంది.
        </div>

        <!-- మ్యాప్ కంటైనర్ -->
        <div id="leafletMapContainer" style="height: 300px; width: 100%; background: #eaeaea;"></div>

        <!-- మోడల్ ఫుటర్ -->
        <div style="padding: 12px; background: #fafafa; border-top: 1px solid #e0e0e0; display: flex; justify-content: space-between; align-items: center;">
          <span id="selectedPinNotice" style="font-size: 12px; color: #c62828; font-weight: bold;">పొలాన్ని ట్యాప్ చేయండి</span>
          <button 
            id="confirmFarmPinBtn" 
            type="button" 
            disabled 
            onclick="applySelectedFarmLocation()" 
            style="background: #9e9e9e; color: #fff; border: none; border-radius: 6px; padding: 8px 14px; font-size: 13px; font-weight: bold; cursor: not-allowed;">
            ఈ పొలం వివరాలు చూపించు
          </button>
        </div>

      </div>
    </div>
  `;
  document.body.insertAdjacentHTML("beforeend", modalHtml);
}

// 1. మ్యాప్ మోడల్ ఓపెన్ చేయడం
window.openFarmMapModal = function() {
  ensureFarmModalExists();

  const modal = document.getElementById("farmMapModal");
  if (!modal) return;
  modal.style.display = "flex";

  setTimeout(() => {
    if (!farmMap) {
      // తెలంగాణ సెంటర్ లేదా ప్రస్తుత లొకేషన్ డీఫాల్ట్‌గా వస్తుంది
      const initialLat = 17.9689;
      const initialLon = 79.5941;

      farmMap = L.map("leafletMapContainer").setView([initialLat, initialLon], 13);

        // Google Hybrid Layer (Direct Satellite Photo + All Village/Town Names)
        L.tileLayer('https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
            maxZoom: 20,
            subdomains: ['mt0', 'mt1', 'mt2', 'mt3']
        }).addTo(farmMap);


      farmMap.on("click", function(e) {
        setFarmPin(e.latlng.lat, e.latlng.lng);
      });
    } else {
      farmMap.invalidateSize();
    }
  }, 250);
};

// 2. పిన్ మార్కర్ సెట్ చేయడం
function setFarmPin(lat, lon) {
  selectedFarmLat = lat;
  selectedFarmLon = lon;

  if (farmMarker) {
    farmMarker.setLatLng([lat, lon]);
  } else {
    farmMarker = L.marker([lat, lon]).addTo(farmMap);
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

// 3. ఊరి పేరు ద్వారా వెతకడం
window.searchVillageOnMap = async function() {
  const input = document.getElementById("modalVillageInput");
  const query = input ? input.value.trim() : "";
  if (!query) {
    alert("దయచేసి గ్రామం లేదా మండలం పేరు నమోదు చేయండి.");
    return;
  }

  try {
    const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=te&format=json`);
    const data = await res.json();

    if (data.results && data.results.length > 0) {
      const place = data.results[0];
      farmMap.setView([place.latitude, place.longitude], 14);
      setFarmPin(place.latitude, place.longitude);
    } else {
      alert("ఆ ప్రాంతం వివరాలు లభించలేదు. దయచేసి సరైన పేరు నమోదు చేయండి.");
    }
  } catch (err) {
    alert("నెట్‌వర్క్ సమస్య ఏర్పడింది.");
  }
};

// 4. మోడల్ క్లోజ్ చేయడం
window.closeFarmMapModal = function() {
  const modal = document.getElementById("farmMapModal");
  if (modal) modal.style.display = "none";
};

// 5. పిన్ వివరాల ఆధారంగా డేటాను తెచ్చి మొత్తం 26 కార్డ్స్ + స్లైడర్‌లో చూపించడం
window.applySelectedFarmLocation = async function() {
  if (!selectedFarmLat || !selectedFarmLon) return;

  closeFarmMapModal();

  const section = document.getElementById("selectedFarmReportSection");
  if (section) section.style.display = "block";

  fetchAreaNameForFarm(selectedFarmLat, selectedFarmLon);

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${selectedFarmLat}&longitude=${selectedFarmLon}` +
      `&current=temperature_2m,relative_humidity_2m,precipitation,rain,wind_speed_10m,wind_direction_10m,wind_gusts_10m,uv_index,cape,soil_temperature_0cm,soil_moisture_0_to_1cm,soil_moisture_3_to_9cm,soil_moisture_9_to_27cm,et0_fao_evapotranspiration,vapour_pressure_deficit,dew_point_2m,weather_code` +
      `&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,weather_code` +
      `&daily=shortwave_radiation_sum,sunrise,sunset,precipitation_probability_max,precipitation_sum,temperature_2m_max,temperature_2m_min,snowfall_sum` +
      `&past_days=1&timezone=auto`;

    const res = await fetch(url);
    const d = await res.json();

// Farm live rain effect 
                     const fc = d.current;
      const isFarmRainingNow = (fc.rain > 0.1) || 
                               (fc.precipitation > 0.1) || 
                               [51, 53, 55, 61, 63, 65, 80, 81, 82, 95].includes(fc.weather_code);

      if (isFarmRainingNow) {
        startLiveRainEffect(40);
      } else {
        stopLiveRainEffect();
      }

  // DUAL CYCLE & CENTER DATA CONTROLLER (GLOBAL TIMEZONE SUPPORT)
if (d && d.daily && d.daily.sunrise && d.daily.sunset) {
  // 1. ISO String ("2026-12-13T05:20") నుండి నేరుగా ఆ దేశపు Local Time రీడ్ చేయడం (Browser timezone మార్చకుండా)
  const formatLocalIsoTime = (isoStr) => {
    if (!isoStr || !isoStr.includes('T')) return "--";
    const timePart = isoStr.split('T')[1];
    let [h, m] = timePart.split(':').map(Number);
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${m.toString().padStart(2, '0')} ${ampm}`;
  };

  // Sunrise & Sunset Footer Values (ఆ దేశపు స్థానిక సమయం)
  const sunriseElem = document.getElementById("farm_sunrise");
  const sunsetElem = document.getElementById("farm_sunset");
  if (sunriseElem) sunriseElem.innerText = formatLocalIsoTime(d.daily.sunrise[0]);
  if (sunsetElem) sunsetElem.innerText = formatLocalIsoTime(d.daily.sunset[0]);

  // 2. పాయింటర్ పెట్టిన దేశం యొక్క ఖచ్చితమైన Live Time & Date పొందడం
  const locTimezone = d.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const now = new Date();
  
  let locHours = now.getHours();
  let locMins = now.getMinutes();
  let locDay = now.getDate();
  let locMonthIndex = now.getMonth();
  let locYear = now.getFullYear();

  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: locTimezone,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      hour12: false
    }).formatToParts(now);

    const getPart = (type) => Number(parts.find(p => p.type === type)?.value || 0);
    locYear = getPart('year');
    locMonthIndex = getPart('month') - 1;
    locDay = getPart('day');
    locHours = getPart('hour') % 24;
    locMins = getPart('minute');
  } catch (e) {
    console.warn("Timezone fallback used:", e);
  }

  // Arc Center Elements (Selected Country Live Time -> Temp -> Date)
  const centerTimeEl = document.getElementById("dstCenterTime");
  const centerTempEl = document.getElementById("dstCenterTemp");
  const centerDateEl = document.getElementById("dstCenterDate");

  if (centerTimeEl) {
    const campm = locHours >= 12 ? 'PM' : 'AM';
    const ch = locHours % 12 || 12;
    centerTimeEl.innerText = `${ch}:${locMins.toString().padStart(2, '0')} ${campm}`;
  }

  if (centerTempEl) {
    centerTempEl.innerText = (d && d.current && d.current.temperature_2m !== undefined)
      ? `${Math.round(d.current.temperature_2m)}°C`
      : "--°C";
  }

  if (centerDateEl) {
    const monthsTelugu = ["జన", "ఫిబ్ర", "మార్చి", "ఏప్రి", "మే", "జూన్", "జూలై", "ఆగ", "సెప్టెం", "అక్టో", "నవం", "డిసెం"];
    centerDateEl.innerText = `📅 ${locDay} ${monthsTelugu[locMonthIndex]}, ${locYear}`;
  }

  // 3. Sun/Moon Arc Math & Motion (ఆ దేశపు స్థానిక సమయం ఆధారంగా)
  const sunIcon = document.getElementById('dstSunIcon');
  const arcEl = document.getElementById('dstProgressArc');
  const badgeEl = document.getElementById('dstDayNightBadge');
  const statusEl = document.getElementById('dstStatusText');

  if (sunIcon && arcEl) {
    const parseIsoMins = (isoStr) => {
      if (!isoStr || !isoStr.includes('T')) return 0;
      const [h, m] = isoStr.split('T')[1].split(':').map(Number);
      return h * 60 + m;
    };

    const riseMins = parseIsoMins(d.daily.sunrise[0]);
    const setMins = parseIsoMins(d.daily.sunset[0]);
    const currentMins = locHours * 60 + locMins;

    let ratio = 0;
    const pathLength = 260;

    if (currentMins >= riseMins && currentMins <= setMins) {
      // ☀️ DAY TIME
      const totalDaylight = setMins - riseMins;
      ratio = Math.min(Math.max((currentMins - riseMins) / totalDaylight, 0), 1);

      sunIcon.innerText = "☀️";
      arcEl.setAttribute("stroke", "#f59e0b");
      arcEl.style.strokeDashoffset = pathLength - (pathLength * ratio);

      if (badgeEl) badgeEl.innerText = "పగలు";
      const minsLeft = setMins - currentMins;
      if (statusEl) {
        statusEl.innerText = minsLeft > 0 
          ? `అస్తమయానికి ${minsLeft > 60 ? Math.floor(minsLeft / 60) + 'గం ' : ''}${minsLeft % 60}ని॥` 
          : "సూర్యాస్తమయం";
      }
    } else {
      // 🌙 NIGHT TIME
      const totalNightMinutes = (24 * 60 - setMins) + riseMins;
      const elapsedNight = currentMins > setMins 
        ? currentMins - setMins 
        : (24 * 60 - setMins) + currentMins;

      ratio = Math.min(Math.max(elapsedNight / totalNightMinutes, 0), 1);

      sunIcon.innerText = "🌙";
      arcEl.setAttribute("stroke", "#818cf8");
      arcEl.style.strokeDashoffset = pathLength - (pathLength * ratio);

      if (badgeEl) badgeEl.innerText = "రాత్రి";
      const minsToRise = currentMins < riseMins 
        ? riseMins - currentMins 
        : (24 * 60 - currentMins) + riseMins;
      if (statusEl) {
        statusEl.innerText = `ఉదయానికి ఇంకా ${Math.floor(minsToRise / 60)}గం ${minsToRise % 60}ని॥`;
      }
    }

    // Arc Curve Coordinates
    const angle = Math.PI * (1 - ratio);
    const posX = 120 + 95 * Math.cos(angle);
    const posY = 85 - 70 * Math.sin(angle);

    sunIcon.style.left = `${(posX / 240) * 100}%`;
    sunIcon.style.top = `${posY}px`;
  }
}

    // 3-Day Rain Forecast for Farm
    const rainContainer = document.getElementById("farm_3day_rain");
    if (rainContainer && d.daily && d.daily.time) {
      const daysTelugu = ["ఆది", "సోమ", "మంగళ", "బుధ", "గురు", "శుక్ర", "శని"];
      let rainHtml = "";

      for (let i = 1; i <= 3; i++) {
        if (!d.daily.time[i]) break;
        const dt = new Date(d.daily.time[i]);
        const dayName = i === 1 ? "రేపు" : (i === 2 ? "ఎల్లుండి" : daysTelugu[dt.getDay()]);
        const pMax = d.daily.precipitation_probability_max ? (d.daily.precipitation_probability_max[i] ?? 0) : 0;

        let statusText = "పొడిగా";
        let statusColor = "#166534";
        let rainIcon = "☀️";

        if (pMax >= 60) {
          statusText = "భారీ వర్షం";
          statusColor = "#dc2626";
          rainIcon = "⛈️";
        } else if (pMax >= 30) {
          statusText = "తేలికపాటి";
          statusColor = "#d97706";
          rainIcon = "🌦️";
        }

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

    if (d && d.hourly) {
      const h = d.hourly;
      const cur = d.current || {};
      const idx = new Date().getHours();

              // 1 to 8 Soil Metrics
        const sm0_1 = cur.soil_moisture_0_to_1cm !== undefined ? Math.round(cur.soil_moisture_0_to_1cm * 200) : "--";
        const sm3_9 = cur.soil_moisture_3_to_9cm !== undefined ? Math.round(cur.soil_moisture_3_to_9cm * 200) : "--";
        const sm9_27 = cur.soil_moisture_9_to_27cm !== undefined ? Math.round(cur.soil_moisture_9_to_27cm * 200) : "--";
        const sTemp = cur.soil_temperature_0cm !== undefined ? Math.round(cur.soil_temperature_0cm) : "--";
        const et0 = cur.et0_fao_evapotranspiration !== undefined ? Number(cur.et0_fao_evapotranspiration).toFixed(1) : "--";
        const vpd = cur.vapour_pressure_deficit !== undefined ? Number(cur.vapour_pressure_deficit).toFixed(2) : "--";
        const gusts = cur.wind_gusts_10m !== undefined ? Math.round(cur.wind_gusts_10m) : "--";
        const solar = d.daily && d.daily.shortwave_radiation_sum ? Math.round(d.daily.shortwave_radiation_sum[0] / 3.6) : "410";
 document.getElementById("farm_soil_0_1").innerText = `${sm0_1}%`;
      document.getElementById("farm_soil_3_9").innerText = `${sm3_9}%`;
      document.getElementById("farm_soil_9_27").innerText = `${sm9_27}%`;
      document.getElementById("farm_soil_temp").innerText = `${sTemp}°C`;
      document.getElementById("farm_et0").innerText = `${et0} mm/రోజు`;
      document.getElementById("farm_vpd").innerText = `${vpd} kPa`;
      document.getElementById("farm_gusts").innerText = `${gusts} km/h`;
      document.getElementById("farm_solar").innerText = `${solar} W/m²`;

    // main weather 9 & 10 Cards Live Text Update
    const currentHour = new Date().getHours();
    const isPwr = (currentHour >= 6 && currentHour < 12) || (currentHour >= 20 || currentHour < 2);
    const pwrEl = document.getElementById('drawerPwrStatus');
    if (pwrEl) {
            pwrEl.innerText = isPwr ? '🟢 3-ఫేస్ ఆన్' : '🔴 పవర్ ఆఫ్';

      pwrEl.className = isPwr ? 'agri-metric-value text-green' : 'agri-metric-value text-red';
    }

    const gwEl = document.getElementById('drawerWaterTableVal');
    if (gwEl) {
      gwEl.innerText = ((typeof sm27_100 !== 'undefined' && sm27_100 > 45) || (sm9_27 && sm9_27 !== '--' && sm9_27 > 50)) ? '45-60 అడుగులు' : '65-80 అడుగులు';

    }

      // 9. వర్ష సూచన
      const rainProb = h.precipitation_probability ? h.precipitation_probability[idx] : 0;
      const rainMm = h.precipitation ? h.precipitation[idx] : 0;
      const rainProbElem = document.getElementById("farm_rain_prob");
      if (rainProbElem) rainProbElem.innerText = `${rainProb}% (${rainMm.toFixed(1)} mm)`;

      // 10. వర్ష స్థితి
      const liveRain = cur.precipitation || cur.rain || 0;
      const rainStatusElem = document.getElementById("farm_rain_status");
      if (rainStatusElem) {
        if (liveRain > 2.5) {
          rainStatusElem.innerText = `🌧️ వర్షం (${liveRain} mm)`;
          rainStatusElem.style.color = "#0288d1";
        } else if (liveRain > 0) {
          rainStatusElem.innerText = `🌦️ జల్లులు (${liveRain} mm)`;
          rainStatusElem.style.color = "#0288d1";
        } else if (rainProb >= 50) {
          rainStatusElem.innerText = "☁️ పడే అవకాశం ఉంది";
          rainStatusElem.style.color = "#e65100";
        } else {
          rainStatusElem.innerText = "☀️ వర్షం లేదు (పొడిగా)";
          rainStatusElem.style.color = "#2e7d32";
        }
      }

      // 11. ఉష్ణోగ్రత
      const airTemp = cur.temperature_2m !== undefined ? Math.round(cur.temperature_2m) : "--";
      const airTempElem = document.getElementById("farm_air_temp");
      if (airTempElem) airTempElem.innerText = `${airTemp}°C`;

      // 12. గాలిలో తేమ
      const airHum = cur.relative_humidity_2m !== undefined ? Math.round(cur.relative_humidity_2m) : "--";
      const airHumElem = document.getElementById("farm_air_humidity");
      if (airHumElem) airHumElem.innerText = `${airHum}%`;

      // 13. గాలి వేగం & దిశ
      const wSpeed = cur.wind_speed_10m !== undefined ? Math.round(cur.wind_speed_10m) : 0;
      const wDirDeg = cur.wind_direction_10m || 0;
      const directions = ["ఉత్తరం (N)", "ఈశాన్యం (NE)", "తూర్పు (E)", "ఆగ్నేయం (SE)", "దక్షిణం (S)", "నైరుతి (SW)", "పడమర (W)", "వాయువ్యం (NW)"];
      const wDirText = directions[Math.round(wDirDeg / 45) % 8];
      const windSpeedElem = document.getElementById("farm_wind_speed");
      if (windSpeedElem) windSpeedElem.innerText = `${wSpeed} km/h (${wDirText})`;

      // 14. మంచు బిందువు
      const dewPt = cur.dew_point_2m !== undefined ? Math.round(cur.dew_point_2m) : "--";
      const dewElem = document.getElementById("farm_dew_point");
      if (dewElem) dewElem.innerText = `${dewPt}°C`;

      // 15. UV ఇండెక్స్
      const uvIdx = cur.uv_index !== undefined ? Math.round(cur.uv_index) : 0;
      let uvLabel = "తక్కువ";
      if (uvIdx >= 8) uvLabel = "చాలా ఎక్కువ";
      else if (uvIdx >= 6) uvLabel = "ఎక్కువ";
      else if (uvIdx >= 3) uvLabel = "మధ్యస్థం";
      const uvElem = document.getElementById("farm_uv_index");
      if (uvElem) uvElem.innerText = `${uvIdx} (${uvLabel})`;

      // 16. స్ప్రే సలహా
      const sprayElem = document.getElementById("farm_spray_advice");
      if (sprayElem) {
        if (liveRain > 0 || rainProb >= 60) {
          sprayElem.innerText = "❌ స్ప్రే వద్దు (వర్షం)";
          sprayElem.style.color = "#c62828";
        } else if (wSpeed > 18 || (gusts !== "--" && gusts > 25)) {
          sprayElem.innerText = "⚠️ స్ప్రే వద్దు (ఈదురుగాలులు)";
          sprayElem.style.color = "#e65100";
        } else {
          sprayElem.innerText = "✅ స్ప్రేకి అనుకూలం";
          sprayElem.style.color = "#2e7d32";
        }
      }

      // 17. నీటి తడి సలహా
      const waterElem = document.getElementById("farm_water_advice");
      if (waterElem) {
        if (liveRain > 0 || (rainProb >= 65 && rainMm >= 3)) {
          waterElem.innerText = "🌧️ తడి వద్దు (వర్షం సూచన)";
          waterElem.style.color = "#0288d1";
        } else if (sm3_9 !== "--" && sm3_9 < 35) {
          waterElem.innerText = "⚠️ నీరు పెట్టాలి (తేమ తక్కువ)";
          waterElem.style.color = "#c62828";
        } else {
          waterElem.innerText = "✅ తేమ సరిపడా ఉంది";
          waterElem.style.color = "#2e7d32";
        }
      }

      // 18. ఎరువుల సమయం
      const fertElem = document.getElementById("farm_fert_advice");
      if (fertElem) {
        if (liveRain > 0 || rainProb >= 60) {
          fertElem.innerText = "❌ ఎరువులు వేయవద్దు (వర్షం)";
          fertElem.style.color = "#c62828";
        } else if (sm3_9 !== "--" && sm3_9 >= 35) {
          fertElem.innerText = "✅ ఎరువులకు అనుకూలం";
          fertElem.style.color = "#2e7d32";
        } else {
          fertElem.innerText = "⚠️ తడి ఇచ్చిన తర్వాత వేయండి";
          fertElem.style.color = "#e65100";
        }
      }

      // 19. తెగుళ్ల ముప్పు
      const pestElem = document.getElementById("farm_pest_advice");
      if (pestElem) {
        if (airHum !== "--" && airHum >= 80 && airTemp >= 20 && airTemp <= 32) {
          pestElem.innerText = "⚠️ బూజు/ఫంగస్ ముప్పు ఎక్కువ";
          pestElem.style.color = "#c62828";
        } else {
          pestElem.innerText = "✅ సాధారణ స్థితి (ముప్పు తక్కువ)";
          pestElem.style.color = "#2e7d32";
        }
      }

      // 20. కోత & ఆరబోత
      const harvestElem = document.getElementById("farm_harvest_advice");
      if (harvestElem) {
        if (liveRain > 0 || rainProb >= 40) {
          harvestElem.innerText = "❌ ఆరబోయవద్దు (వర్షం ముప్పు)";
          harvestElem.style.color = "#c62828";
        } else if (airHum !== "--" && airHum < 65 && uvIdx >= 4) {
          harvestElem.innerText = "☀️ కోత & ఆరబోతకు అనుకూలం";
          harvestElem.style.color = "#2e7d32";
        } else {
          harvestElem.innerText = "☁️ మధ్యస్థం (జాగ్రత్త అవసరం)";
          harvestElem.style.color = "#e65100";
        }
      }

      // Soil badge
      const statusElem = document.getElementById("farm_soil_status");
      if (statusElem) {
        if (sm3_9 >= 60) statusElem.innerText = "💧 తడి పుష్కలం";
        else if (sm3_9 >= 35) statusElem.innerText = "🌱 సాగుకు అనుకూలం";
        else statusElem.innerText = "⚠️ నీరు అవసరం";
      }

      // ========================================================
      // ఇక్కడి నుండి కొత్త 21 - 26 కార్డ్స్ & 24-HR స్లైడర్ కోడ్
      // ========================================================

      // 21. పిడుగుల ముప్పు (CAPE Risk)
      const curCape = cur.cape || 0;
      const capeVal = document.getElementById("farm_cape_val");
      const capeSub = document.getElementById("farm_cape_sub");
      if (capeVal) {
        if (curCape > 800) {
          capeVal.innerText = "తీవ్ర ముప్పు!";
          capeVal.style.color = "#ef4444";
          if (capeSub) capeSub.innerText = "పిడుగుల ముప్పు ఉంది";
        } else if (curCape > 350) {
          capeVal.innerText = "ఉరుములు";
          capeVal.style.color = "#f59e0b";
          if (capeSub) capeSub.innerText = "తేలికపాటి గాలివాన";
        } else {
          capeVal.innerText = "సురక్షితం";
          capeVal.style.color = "#22c55e";
          if (capeSub) capeSub.innerText = "ప్రమాదం లేదు";
        }
      }

      // 22. గత 24 గంటల వర్షం (Past Rain)
      const pastRain = (d.daily && d.daily.precipitation_sum) ? d.daily.precipitation_sum[0] : 0;
      const pRainVal = document.getElementById("farm_past_rain_val");
      const pRainSub = document.getElementById("farm_past_rain_sub");
      if (pRainVal) pRainVal.innerText = `${pastRain} mm`;
      if (pRainSub) pRainSub.innerText = pastRain > 5 ? "వర్షపాతం నమోదైంది" : "పొడి వాతావరణం";

      // 23. దుక్కి & ట్రాక్టర్ అనుకూలత (Field Workability)
      let wScore = sm0_1 > 40 ? 25 : (sm0_1 > 30 ? 60 : 90);
      const workVal = document.getElementById("farm_work_val");
      const workSub = document.getElementById("farm_work_sub");
      if (workVal) {
        workVal.innerText = `${wScore}%`;
        workVal.style.color = wScore > 70 ? "#22c55e" : (wScore > 40 ? "#f59e0b" : "#ef4444");
      }
      if (workSub) workSub.innerText = wScore > 70 ? "దుక్కికి అనుకూలం" : "బురదగా ఉంది";

      // 24. బోరు / డ్రిప్ టైమర్ (Irrigation Timer)
      const pumpVal = document.getElementById("farm_pump_val");
      const pumpSub = document.getElementById("farm_pump_sub");
      if (sm3_9 !== "--" && sm3_9 < 22) {
        if (pumpVal) { pumpVal.innerText = "1 గం. 30 నిమి"; pumpVal.style.color = "#ef4444"; }
        if (pumpSub) pumpSub.innerText = "సాయంత్రం తడి ఇవ్వండి";
      } else if (sm3_9 !== "--" && sm3_9 < 35) {
        if (pumpVal) { pumpVal.innerText = "45 నిమి"; pumpVal.style.color = "#f59e0b"; }
        if (pumpSub) pumpSub.innerText = "తేలికపాటి తడి చాలు";
      } else {
        if (pumpVal) { pumpVal.innerText = "0 నిమి"; pumpVal.style.color = "#22c55e"; }
        if (pumpSub) pumpSub.innerText = "తడి అవసరం లేదు";
      }

      // 25. స్ప్రే విండో (Spray Window)
      const sprayVal = document.getElementById("farm_spray_val");
      const spraySub = document.getElementById("farm_spray_sub");
      if (wSpeed > 15 || liveRain > 0) {
        if (sprayVal) { sprayVal.innerText = "అనుకూలం కాదు"; sprayVal.style.color = "#ef4444"; }
        if (spraySub) spraySub.innerText = wSpeed > 15 ? "గాలి వేగం ఎక్కువ" : "వర్షం పడుతోంది";
      } else if (wSpeed >= 5 && wSpeed <= 12) {
        if (sprayVal) { sprayVal.innerText = "చాలా అనుకూలం"; sprayVal.style.color = "#22c55e"; }
        if (spraySub) spraySub.innerText = "సరైన గాలి వేగం";
      } else {
        if (sprayVal) { sprayVal.innerText = "మధ్యస్థం"; sprayVal.style.color = "#f59e0b"; }
        if (spraySub) spraySub.innerText = "ఉదయం/సాయంత్రం మేలు";
      }

      // 26. బూజు & తెగుళ్లు (Fungus Risk)
      const fungVal = document.getElementById("farm_fungus_val");
      const fungSub = document.getElementById("farm_fungus_sub");
      if (airHum !== "--" && airHum >= 75) {
        if (fungVal) { fungVal.innerText = "తీవ్ర ముప్పు"; fungVal.style.color = "#ef4444"; }
        if (fungSub) fungSub.innerText = "అధిక తేమ వల్ల బూజు";
      } else if (airHum !== "--" && airHum >= 60) {
        if (fungVal) { fungVal.innerText = "మధ్యస్థం"; fungVal.style.color = "#eab308"; }
        if (fungSub) fungSub.innerText = "తేలికపాటి జాగ్రత్తలు";
      } else {
        if (fungVal) { fungVal.innerText = "తక్కువ"; fungVal.style.color = "#22c55e"; }
        if (fungSub) fungSub.innerText = "వాతావరణం పొడిగా ఉంది";
      }
            // --- Card 27: Cold, Frost & Snow Alert ---
            const tMin = (d.daily && d.daily.temperature_2m_min) ? Math.round(d.daily.temperature_2m_min[0]) : 20;
            const snowSum = (d.daily && d.daily.snowfall_sum) ? d.daily.snowfall_sum[0] : 0;

            let coldTitle = "🌿 సాధారణం";
            let coldDesc = "చలి లేదా మంచు ప్రభావం లేదు";
            let coldClr = "#22c55e";

            if (snowSum > 0) {
              coldTitle = "❄️ హిమపాతం (" + snowSum + "cm)";
              coldDesc = "మంచు కురుస్తుంది - పంటలకు రక్షణ చర్యలు అవసరం";
              coldClr = "#0284c7";
            } else if (tMin <= 3) {
              coldTitle = "🧊 తుషారం (Frost Alert)";
              coldDesc = tMin + "°C కనిష్టం - గడ్డకట్టే చలి ముప్పు";
              coldClr = "#ef4444";
            } else if (tMin <= 10) {
              coldTitle = "🥶 తీవ్ర చలి";
              coldDesc = tMin + "°C కనిష్టం - లేత పంటలకు జాగ్రత్త";
              coldClr = "#ea580c";
            } else if (tMin <= 16) {
              coldTitle = "🧥 మితమైన చలి";
              coldDesc = tMin + "°C కనిష్టం - సాధారణ శీతాకాల వాతావరణం";
              coldClr = "#0284c7";
            }

            const cValElem = document.getElementById("farm_cold_val");
            const cSubElem = document.getElementById("farm_cold_sub");
            if (cValElem && cSubElem) {
              cValElem.innerText = coldTitle;
              cValElem.style.color = coldClr;
              cSubElem.innerText = coldDesc;
            }

            // --- Card 28: Growing Degree Days (GDD) ---
            const tMax = (d.daily && d.daily.temperature_2m_max) ? Math.round(d.daily.temperature_2m_max[0]) : 30;
            const meanTemp = (tMax + tMin) / 2;
            const gddUnits = Math.max(0, Math.round((meanTemp - 10) * 10) / 10);

            let gddTitle = "🌱 " + gddUnits + " GDD";
            let gddDesc = "సమతుల్య పంట ఎదుగుదల";
            let gddClr = "#22c55e";

            if (gddUnits >= 15) {
              gddTitle = "⚡ " + gddUnits + " GDD (వేగవంతం)";
              gddDesc = "అధిక ఉష్ణోగ్రత - మొగ్గ, పూత దశ వేగంగా సాగుతుంది";
              gddClr = "#0284c7";
            } else if (gddUnits < 8) {
              gddTitle = "⏳ " + gddUnits + " GDD (మందగమనం)";
              gddDesc = "చల్లటి వాతావరణం వల్ల నెమ్మది ఎదుగుదల";
              gddClr = "#ea580c";
            }

            const gValElem = document.getElementById("farm_gdd_val");
            const gSubElem = document.getElementById("farm_gdd_sub");
            if (gValElem && gSubElem) {
              gValElem.innerText = gddTitle;
              gValElem.style.color = gddClr;
              gSubElem.innerText = gddDesc;
            }

      // 24-Hour Slider Logic
      const hourlySlider = document.getElementById("farm_hourly_slider");
      if (hourlySlider && h.time) {
        let hHtml = "";
        for (let i = 0; i < 24; i++) {
          const dt = new Date(h.time[i]);
          let hr = dt.getHours();
          const ampm = hr >= 12 ? "PM" : "AM";
          hr = hr % 12 || 12;
          const tempVal = Math.round(h.temperature_2m[i]);
          const prob = h.precipitation_probability ? h.precipitation_probability[i] : 0;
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
  } catch (err) {
    console.error("Farm metrics fetch error:", err);
  }
};

// 6. పిన్ పెట్టిన ఊరు లేదా ప్రాంతం పేరును కనుగొనడం
async function fetchAreaNameForFarm(lat, lon) {
  const lbl = document.getElementById("selectedFarmLocationName");
  if (lbl) lbl.innerText = `లొకేషన్: ${lat.toFixed(4)}°N, ${lon.toFixed(4)}°E సమాచారం లోడ్ అవుతోంది...`;

  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&addressdetails=1&accept-language=te,en`);
    if (res.ok) {
      const d = await res.json();
      const a = d.address || {};
      const v = a.village || a.suburb || a.hamlet || "";
      const m = a.county || a.town || a.city || "";
      const dist = a.state_district || a.district || "";
      const nameParts = [v, m, dist].filter(Boolean);
      if (lbl && nameParts.length > 0) {
        lbl.innerText = `📍 ${nameParts.join(", ")}`;
      }
    }
  } catch (e) {}
}

// 7. ఎంచుకున్న పొలం నివేదికను తీసివేయడం & Rain Mode క్లియర్ చేయడం
window.clearSelectedFarm = function() {
  const section = document.getElementById("selectedFarmReportSection");
  if (section) section.style.display = "none";
  selectedFarmLat = null;
  selectedFarmLon = null;

  if (farmMarker && farmMap) {
    farmMap.removeLayer(farmMarker);
    farmMarker = null;
  }

  // 1. వర్షం ఎఫెక్ట్ & డార్క్ స్కై వెంటనే ఆపడం
  if (typeof window.stopLiveRainEffect === 'function') {
    window.stopLiveRainEffect();
  } else if (typeof stopLiveRainEffect === 'function') {
    stopLiveRainEffect();
  }

  // 2. తిరిగి మీ లైవ్ GPS లొకేషన్ వాతావరణం & సమయాన్ని రీ-లోడ్ చేయడం
  if (typeof window.initLiveLocationWeather === 'function') {
    window.initLiveLocationWeather();
  } else if (typeof initLiveLocationWeather === 'function') {
    initLiveLocationWeather();
  } else if (typeof window.getLiveLocation === 'function') {
    window.getLiveLocation();
  }
};

// 1. ఆడియో సలహా చదివి వినిపించే ఫంక్షన్ (Web Speech API)
window.speakFarmAdvisory = function(type) {
  if (!('speechSynthesis' in window)) {
    alert("మీ బ్రౌజర్ ఆడియోను సపోర్ట్ చేయడం లేదు.");
    return;
  }

  if (window.speechSynthesis.speaking) {
  window.speechSynthesis.cancel();
  return;
}

  let textToRead = "";

  if (type === 'bulletin') {
    // 4 సలహాల బాక్స్ టెక్స్ట్ ని చదవడం
    const items = document.querySelectorAll('.agri-bulletin-items-box li');
    if (!items || items.length === 0) return;
    textToRead = "ఈ రోజు వ్యవసాయ బులెటిన్ మరియు సలహాలు. ";
    items.forEach(item => {
      textToRead += item.innerText.replace(/[\n\r]+/g, ' ') + ". ";
    });
  } else {
    // డ్రాయర్ లోని పొలం సలహాలు చదవడం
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
};

// 2. వాట్సాప్‌లో నివేదిక షేర్ చేసే ఫంక్షన్
window.shareFarmToWhatsApp = function() {
  const locName = document.getElementById("selectedFarmLocationName")?.innerText || "ఎంచుకున్న పొలం";
  const rainProb = document.getElementById("farm_rain_prob")?.innerText || "--";
  const rainStatus = document.getElementById("farm_rain_status")?.innerText || "--";
  const temp = document.getElementById("farm_air_temp")?.innerText || "--";
  const spray = document.getElementById("farm_spray_advice")?.innerText || "--";
  const water = document.getElementById("farm_water_advice")?.innerText || "--";

  const message = `🌾 *AgriConnect - పొలం వాతావరణ నివేదిక* 🌾\n\n` +
    `📍 ${locName}\n` +
    `🌡️ ఉష్ణోగ్రత: ${temp}\n` +
    `🌧️ వర్ష సూచన: ${rainProb}\n` +
    `🌦️ ప్రస్తుత వర్షం: ${rainStatus}\n` +
    `💧 నీటి తడి: ${water}\n` +
    `🚜 స్ప్రే సలహా: ${spray}\n\n` +
    `_AgriConnect ద్వారా పంపబడింది_`;

  const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
  window.open(waUrl, "_blank");
};

// 3. పొలాన్ని లోకల్‌గా సేవ్ చేసుకునే ఫంక్షన్
window.saveCurrentFarmLocation = function() {
  if (!selectedFarmLat || !selectedFarmLon) {
    alert("మొదట మ్యాప్‌లో పొలాన్ని ఎంచుకోండి.");
    return;
  }

  const defName = document.getElementById("selectedFarmLocationName")?.innerText.replace("📍 ", "") || "నా పొలం";
  const farmCustomName = prompt("ఈ పొలానికి ఒక పేరు ఇవ్వండి (ఉదా: బావి దగ్గర పొలం):", defName);

  if (!farmCustomName) return;

  const savedFarms = JSON.parse(localStorage.getItem("agriSavedFarms") || "[]");
  savedFarms.push({
    name: farmCustomName,
    lat: selectedFarmLat,
    lon: selectedFarmLon,
    time: new Date().toLocaleDateString('te-IN')
  });

  localStorage.setItem("agriSavedFarms", JSON.stringify(savedFarms));
  alert(`✅ "${farmCustomName}" విజయవంతంగా సేవ్ అయింది!`);
};

//---Live rain display function----
window.startLiveRainEffect = function(dropCount = 40) {
  document.body.classList.add('monsoon-dark-sky');
  let container = document.getElementById('liveRainContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'liveRainContainer';
    container.className = 'rain-container';
    document.body.appendChild(container);
  }
  container.innerHTML = '';
  container.style.display = 'block';

  for (let i = 0; i < dropCount; i++) {
    const drop = document.createElement('div');
    drop.className = 'raindrop';
    drop.style.left = Math.random() * 100 + '%';
    drop.style.animationDuration = (0.55 + Math.random() * 0.45) + 's';
    drop.style.animationDelay = (Math.random() * 2) + 's';
    container.appendChild(drop);
  }
};

window.stopLiveRainEffect = function() {
  document.body.classList.remove('monsoon-dark-sky');
  const container = document.getElementById('liveRainContainer');
  if (container) {
    container.innerHTML = '';
    container.style.display = 'none';
  }
};
