// mandi/mandi.js - Modular Mandi Live Prices Logic

let allMandiRecords = [];

const CROP_CATEGORIES = {
  "ధాన్యాలు (Cereals)": ["Paddy", "Maize", "Wheat", "Bajra", "Jowar", "Barley", "Ragi"],
  "నూనె గింజలు (Oilseeds)": ["Groundnut", "Soyabean", "Mustard", "Sesamum", "Sunflower", "Castor Seed"],
  "కూరగాయలు (Vegetables)": ["Tomato", "Onion", "Potato", "Brinjal", "Cabbage", "Cauliflower", "Green Chilli", "Ladies Finger", "Carrot"],
  "పప్పు ధాన్యాలు (Pulses)": ["Bengal Gram", "Red Gram", "Green Gram", "Black Gram", "Gram", "Lentil"],
  "వాణిజ్య పంటలు (Commercial)": ["Cotton", "Sugarcane", "Jute", "Tobacco"],
  "మసాలా దినుసులు (Spices)": ["Dry Chillies", "Chilli Red", "Turmeric", "Coriander", "Garlic", "Ginger", "Cumin"]
};

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function notifyMandiToast(message, type = "info") {
  if (typeof window.showAgriToast === "function") {
    window.showAgriToast(message, type);
  } else if (typeof window.showToast === "function") {
    window.showToast(message, type);
  }
}

// Instant Direct Loader (SW-friendly no-cache)
async function fetchMandiData() {
  try {
    const res = await fetch("mandi_live.json", { cache: "no-cache" });
    if (res.ok) {
      const records = await res.json();
      if (Array.isArray(records) && records.length > 0) {
        console.log(`Loaded ${records.length} mandi records successfully!`);
        return records;
      }
    }
  } catch (err) {
    console.error("Direct JSON load error:", err);
  }
  return [];
}

function renderFilteredTable(records) {
  const tableBody = document.getElementById("mandi-table-body");
  if (!tableBody) return;

  if (!records || records.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="3" class="mandi-empty-cell">
          ఎంచుకున్న పంట / మార్కెట్‌కు సమాచారం అందుబాటులో లేదు.
        </td>
      </tr>
    `;
    return;
  }

  tableBody.innerHTML = records.map(item => {
    const cropName = escapeHtml(item.commodity || "పంట");
    const marketName = escapeHtml(item.market || item.district || "మార్కెట్");
    const rawPrice = item.modal_price || "0";

    let formattedPrice = escapeHtml(rawPrice);
    if (!isNaN(rawPrice) && Number(rawPrice) > 0) {
      formattedPrice = Math.round(Number(rawPrice)).toLocaleString("en-IN");
    }

    return `
      <tr class="mandi-row">
        <td class="mandi-col-crop"><strong>${cropName}</strong></td>
        <td class="mandi-col-market">${marketName}</td>
        <td class="mandi-col-price">₹${formattedPrice}</td>
      </tr>
    `;
  }).join("");
}

function filterMandiRecords() {
  const selectedCategory = document.getElementById("mandi-category-filter")?.value || "";
  const selectedState = (document.getElementById("mandi-state-filter")?.value || "").toLowerCase().trim();
  const selectedCrop = (document.getElementById("mandi-crop-filter")?.value || "").toLowerCase().trim();

  const allowedCrops = selectedCategory ? (CROP_CATEGORIES[selectedCategory] || []).map(c => c.toLowerCase()) : null;

  const filtered = allMandiRecords.filter(item => {
    const itemCrop = (item.commodity || "").toLowerCase();
    const itemState = (item.state || "").toLowerCase();

    const matchesCategory = !allowedCrops || allowedCrops.some(c => itemCrop.includes(c) || c.includes(itemCrop));
    const matchesState = !selectedState || itemState === selectedState || itemState.includes(selectedState);
    const matchesCrop = !selectedCrop || itemCrop === selectedCrop || itemCrop.includes(selectedCrop);

    return matchesCategory && matchesState && matchesCrop;
  });

  renderFilteredTable(filtered);
}

function updateCropDropdown() {
  const selectedCategory = document.getElementById("mandi-category-filter")?.value;
  const selectedState = (document.getElementById("mandi-state-filter")?.value || "").toLowerCase().trim();
  const cropSelect = document.getElementById("mandi-crop-filter");
  if (!cropSelect) return;

  const previousCrop = cropSelect.value;
  cropSelect.innerHTML = `<option value="">అన్ని పంటలు</option>`;

  let stateRecords = allMandiRecords;
  if (selectedState) {
    stateRecords = allMandiRecords.filter(item => (item.state || "").toLowerCase().includes(selectedState));
  }

  if (selectedCategory && CROP_CATEGORIES[selectedCategory]) {
    CROP_CATEGORIES[selectedCategory].forEach(crop => {
      cropSelect.innerHTML += `<option value="${escapeHtml(crop)}">${escapeHtml(crop)}</option>`;
    });
  } else {
    const uniqueCrops = [...new Set(stateRecords.map(item => item.commodity).filter(Boolean))].sort();
    uniqueCrops.forEach(crop => {
      cropSelect.innerHTML += `<option value="${escapeHtml(crop)}">${escapeHtml(crop)}</option>`;
    });
  }

  if (previousCrop && Array.from(cropSelect.options).some(opt => opt.value === previousCrop)) {
    cropSelect.value = previousCrop;
  }

  filterMandiRecords();
}

function onStateChange() {
  updateCropDropdown();
}

window.renderMandiWidget = async function (isManualRefresh = false) {
  const categorySelect = document.getElementById("mandi-category-filter");
  const stateSelect = document.getElementById("mandi-state-filter");
  const cropSelect = document.getElementById("mandi-crop-filter");

  if (!categorySelect || !stateSelect || !cropSelect) return;

  const prevState = stateSelect.value;
  allMandiRecords = await fetchMandiData();

  categorySelect.innerHTML = `<option value="">పంట విభాగం</option>` +
    Object.keys(CROP_CATEGORIES).map(cat => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`).join("");

  let states = [...new Set(allMandiRecords.map(item => item.state).filter(Boolean))].sort();
  states = states.filter(s => !s.toLowerCase().includes("all india") && !s.toLowerCase().includes("national"));

  const hasTS = states.some(s => s.toLowerCase() === "telangana");
  if (hasTS) {
    states = states.filter(s => s.toLowerCase() !== "telangana");
    states.unshift("Telangana");
  }

  const targetState = prevState || (hasTS ? "Telangana" : "");
  stateSelect.innerHTML = `<option value="">రాష్ట్రం ఎంచుకోండి</option>` +
    states.map(s => `<option value="${escapeHtml(s)}" ${s.toLowerCase() === targetState.toLowerCase() ? "selected" : ""}>${escapeHtml(s)}</option>`).join("");

  if (!categorySelect.dataset.bound) {
    categorySelect.addEventListener("change", updateCropDropdown);
    stateSelect.addEventListener("change", onStateChange);
    cropSelect.addEventListener("change", filterMandiRecords);
    categorySelect.dataset.bound = "true";
  }

  updateCropDropdown();

  if (isManualRefresh) {
    notifyMandiToast(
      allMandiRecords.length > 0 ? "📈 మార్కెట్ ధరలు అప్‌డేట్ అయ్యాయి!" : "⚠️ మార్కెట్ ధరలు అందుబాటులో లేవు.",
      allMandiRecords.length > 0 ? "success" : "warning"
    );
  }
};
