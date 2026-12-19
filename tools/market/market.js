// tools/market/market.js
let activeMandiDataset = [];
let isMandiLiveData = false;

function escapeMandiHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function notifyMandiToast(message, type = 'info') {
  if (typeof window.showAgriToast === 'function') {
    window.showAgriToast(message, type);
  } else if (typeof window.showToast === 'function') {
    window.showToast(message, type);
  }
}

window.updateLiveMandiRates = function(isManualRefresh = false) {
  const container = document.getElementById('marketLiveCardsList');
  if (!container) return;

  const defaultMandiRates = [
    {
      crop: 'మిరప (తేజ / రెడ్)',
      category: 'commercial',
      variety: 'మధ్యస్థం / నాణ్యమైనది',
      market: 'వరంగల్',
      state: 'telangana',
      rate: '₹18,500',
      unit: '/ క్వింటాల్',
      trend: 'up',
      change: '+4.5%'
    },
    {
      crop: 'పత్తి (Cotton)',
      category: 'commercial',
      variety: 'మధ్యస్థ రకం',
      market: 'వరంగల్',
      state: 'telangana',
      rate: '₹7,420',
      unit: '/ క్వింటాల్',
      trend: 'down',
      change: '-1.8%'
    },
    {
      crop: 'వరి (RNR 15048)',
      category: 'grains',
      variety: 'సన్న రకం',
      market: 'వరంగల్',
      state: 'telangana',
      rate: '₹2,360',
      unit: '/ క్వింటాల్',
      trend: 'stable',
      change: '0.0%'
    },
    {
      crop: 'మొక్కజొన్న (Maize)',
      category: 'grains',
      variety: 'హైబ్రిడ్ పసుపు',
      market: 'వరంగల్',
      state: 'telangana',
      rate: '₹2,280',
      unit: '/ క్వింటాల్',
      trend: 'down',
      change: '-0.9%'
    },
    {
      crop: 'టమాటా (Tomato)',
      category: 'vegetables',
      variety: 'నాటు రకం',
      market: 'వరంగల్',
      state: 'telangana',
      rate: '₹2,250',
      unit: '/ క్వింటాల్',
      trend: 'stable',
      change: '0.0%'
    },
    {
      crop: 'జామ (Guava)',
      category: 'fruits',
      variety: 'మధ్యస్థం',
      market: 'వరంగల్',
      state: 'telangana',
      rate: '₹6,000',
      unit: '/ క్వింటాల్',
      trend: 'down',
      change: '-14.29%'
    }
  ];

  const applyFallback = () => {
    activeMandiDataset = defaultMandiRates;
    isMandiLiveData = false;
    window.filterMandiList();
    if (isManualRefresh) {
      notifyMandiToast('🌾 ఆఫ్‌లైన్ / అంచనా మార్కెట్ ధరలు లోడ్ అయ్యాయి.', 'info');
    }
  };

  if (window.db && typeof window.db.collection === 'function' && navigator.onLine) {
    window.db.collection('mandi_rates').orderBy('timestamp', 'desc').limit(25).get()
      .then(snapshot => {
        if (!snapshot.empty) {
          activeMandiDataset = [];
          snapshot.forEach(doc => {
            const d = doc.data() || {};
            activeMandiDataset.push({
              crop: d.cropName || d.crop || 'పంట',
              category: d.category || 'all',
              variety: d.variety || 'లైవ్',
              market: d.market || 'వరంగల్',
              state: d.state || 'telangana',
              rate: d.price ? `₹${Number(d.price).toLocaleString('en-IN')}` : (d.rate || '₹0'),
              unit: d.unit || '/ క్వింటాల్',
              trend: d.trend || 'stable',
              change: d.change || '0%'
            });
          });
          isMandiLiveData = true;
          window.filterMandiList();
          if (isManualRefresh) {
            notifyMandiToast('🌾 లైవ్ మార్కెట్ ధరలు అప్‌డేట్ అయ్యాయి!', 'success');
          }
        } else {
          applyFallback();
        }
      })
      .catch(() => {
        applyFallback();
      });
  } else {
    applyFallback();
  }
};

window.filterMandiList = function() {
  const container = document.getElementById('marketLiveCardsList');
  if (!container) return;

  const catVal = document.getElementById('mandiCategoryFilter')?.value || 'all';
  const cropVal = document.getElementById('mandiCropFilter')?.value || 'all';
  const stateVal = document.getElementById('mandiStateFilter')?.value || 'all';

  const filtered = activeMandiDataset.filter(item => {
    const matchCat = (catVal === 'all') || (item.category === catVal);
    const matchCrop = (cropVal === 'all') || (item.crop && item.crop.includes(cropVal));
    const matchState = (stateVal === 'all') || (item.state === stateVal);
    return matchCat && matchCrop && matchState;
  });

  renderMandiCardsModern(container, filtered);
};

function renderMandiCardsModern(container, items) {
  container.innerHTML = '';

  if (!items || items.length === 0) {
    container.innerHTML = `
      <div class="mandi-empty-msg">
        ఈ ఎంపికకు సంబంధించిన మార్కెట్ ధరలు అందుబాటులో లేవు.
      </div>
    `;
    return;
  }

  const badgeLabel = isMandiLiveData ? 'ఈ రోజు లైవ్' : 'అంచనా ధర';

  items.forEach(item => {
    let trendClass = 'trend-stable';
    let trendIcon = '↔';
    const changeStr = String(item.change || '0%');

    if (item.trend === 'up' || changeStr.startsWith('+')) {
      trendClass = 'trend-up';
      trendIcon = '↑';
    } else if (item.trend === 'down' || changeStr.startsWith('-')) {
      trendClass = 'trend-down';
      trendIcon = '↓';
    }

    const card = document.createElement('div');
    card.className = 'demo-card-item mb-8';
    card.innerHTML = `
      <div class="mandi-card-header">
        <div class="mandi-crop-title">${escapeMandiHtml(item.crop)}</div>
        <div class="mandi-price-box">
          <span class="mandi-rate-val">${escapeMandiHtml(item.rate)} ${escapeMandiHtml(item.unit)}</span>
          <span class="mandi-trend-pill ${trendClass}">${trendIcon} ${escapeMandiHtml(changeStr)}</span>
        </div>
      </div>
      <div class="mandi-loc-sub">
        <span>📍 ${escapeMandiHtml(item.market)} యార్డ్ • ${escapeMandiHtml(item.variety)}</span>
        <span class="mandi-badge-live">${escapeMandiHtml(badgeLabel)}</span>
      </div>
    `;
    container.appendChild(card);
  });
}
