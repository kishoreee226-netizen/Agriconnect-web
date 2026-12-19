// tools/diary/diary.js
function loadInitialDiaryData() {
  try {
    const raw = localStorage.getItem('agri_diary_live');
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === 'object') {
      return {
        kharchu: Number(parsed.kharchu) || 0,
        aadhayam: Number(parsed.aadhayam) || 0,
        list: Array.isArray(parsed.list) ? parsed.list : []
      };
    }
  } catch (_) {}
  return { kharchu: 0, aadhayam: 0, list: [] };
}

window.diaryData = loadInitialDiaryData();

function notifyDiaryToast(message, type = 'info') {
  if (typeof window.showAgriToast === 'function') {
    window.showAgriToast(message, type);
  } else if (typeof window.showToast === 'function') {
    window.showToast(message, type);
  }
}

function notifyDiaryAlert(title, message, type = 'warning') {
  if (typeof window.showAgriAlert === 'function') {
    window.showAgriAlert(title, message, type);
  } else if (typeof window.showAgriToast === 'function') {
    window.showAgriToast(`${title}: ${message}`, type);
  } else {
    window.alert(`${title}\n\n${message}`);
  }
}

function saveDiaryStorage() {
  try {
    localStorage.setItem('agri_diary_live', JSON.stringify(window.diaryData));
  } catch (err) {
    console.warn('Diary localStorage save failed:', err);
  }
}

window.switchDiarySubTab = function(tab) {
  const ledgerPane = document.getElementById('subtab-ledger');
  const laborPane = document.getElementById('subtab-labor');
  const tabs = document.querySelectorAll('#view-diary .hub-tabs .hub-tab');

  if (tab === 'ledger') {
    ledgerPane?.classList.remove('hidden');
    laborPane?.classList.add('hidden');
    tabs[0]?.classList.add('active');
    tabs[1]?.classList.remove('active');
  } else {
    ledgerPane?.classList.add('hidden');
    laborPane?.classList.remove('hidden');
    tabs[0]?.classList.remove('active');
    tabs[1]?.classList.add('active');
  }
};

window.calcLaborTotal = function() {
  const count = parseFloat(document.getElementById('laborCount')?.value) || 0;
  const rate = parseFloat(document.getElementById('laborRate')?.value) || 0;
  const total = Math.max(0, count * rate);
  const preview = document.getElementById('laborTotalPreview');
  if (preview) {
    preview.innerText = `₹${total.toLocaleString('en-IN')}`;
  }
};

window.renderLaborHistoryFromData = function() {
  const container = document.getElementById('laborRecordsContainer');
  if (!container) return;

  const laborItems = window.diaryData.list.filter(item => item.category === 'labor');
  container.innerHTML = '';

  if (laborItems.length === 0) {
    const emptyMsg = document.createElement('div');
    emptyMsg.className = 'modal-subtitle text-center mt-12';
    emptyMsg.innerText = 'ఇంకా కూలీల నమోదులు లేవు.';
    container.appendChild(emptyMsg);
    return;
  }

  laborItems.forEach(item => {
    const row = document.createElement('div');
    row.className = 'demo-card-item card-row-between mb-8';

    const left = document.createElement('div');
    const desc = document.createElement('b');
    desc.innerText = item.desc;
    const date = document.createElement('div');
    date.className = 'stat-lbl';
    date.innerText = item.date;
    left.appendChild(desc);
    left.appendChild(date);

    const amt = document.createElement('b');
    amt.className = 'clr-red';
    amt.innerText = `- ₹${Number(item.amt || 0).toLocaleString('en-IN')}`;

    row.appendChild(left);
    row.appendChild(amt);
    container.appendChild(row);
  });
};

window.refreshDiaryUI = function() {
  const kharchuEl = document.getElementById('diaryKharchuVal');
  const aadhayamEl = document.getElementById('diaryAadhayamVal');
  const nikaramEl = document.getElementById('diaryNikaramVal');
  const container = document.getElementById('diaryRecordsContainer');
  if (!kharchuEl || !container) return;

  const nikaram = window.diaryData.aadhayam - window.diaryData.kharchu;
  kharchuEl.innerText = `₹${Number(window.diaryData.kharchu || 0).toLocaleString('en-IN')}`;
  aadhayamEl.innerText = `₹${Number(window.diaryData.aadhayam || 0).toLocaleString('en-IN')}`;
  nikaramEl.innerText = `${nikaram >= 0 ? '+' : '-'} ₹${Math.abs(nikaram).toLocaleString('en-IN')}`;
  nikaramEl.className = `stat-val fs-diary ${nikaram >= 0 ? 'clr-green' : 'clr-red'}`;

  while (container.firstChild) {
    container.removeChild(container.firstChild);
  }

  if (window.diaryData.list.length === 0) {
    const emptyMsg = document.createElement('div');
    emptyMsg.className = 'modal-subtitle text-center mt-12';
    emptyMsg.innerText = 'ఇంకా ఎలాంటి లావాదేవీలు నమోదు కాలేదు. పై ఫారమ్ ద్వారా నమోదు చేయండి.';
    container.appendChild(emptyMsg);
    window.renderLaborHistoryFromData();
    return;
  }

  window.diaryData.list.forEach((item, idx) => {
    const row = document.createElement('div');
    row.className = 'demo-card-item card-row-between';

    const left = document.createElement('div');
    const desc = document.createElement('b');
    desc.innerText = item.desc;
    const date = document.createElement('div');
    date.className = 'stat-lbl';
    date.innerText = item.date;
    left.appendChild(desc);
    left.appendChild(date);

    const right = document.createElement('div');
    right.className = 'flex-align-gap';
    const amt = document.createElement('b');
    amt.className = item.type === 'kharchu' ? 'clr-red' : 'clr-green';
    amt.innerText = `${item.type === 'kharchu' ? '-' : '+'} ₹${Number(item.amt || 0).toLocaleString('en-IN')}`;

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn-text clr-red';
    delBtn.innerText = '✕';
    delBtn.onclick = () => window.deleteDiaryRecord(idx);

    right.appendChild(amt);
    right.appendChild(delBtn);

    row.appendChild(left);
    row.appendChild(right);
    container.appendChild(row);
  });

  window.renderLaborHistoryFromData();
};

window.commitDiaryRecord = async function(desc, amt, type, extraMeta = {}) {
  const phone = localStorage.getItem('userPhone') || 'guest_farmer';
  const today = new Date().toLocaleDateString('te-IN', { day: 'numeric', month: 'short' });

  if (type === 'kharchu') window.diaryData.kharchu += amt;
  else window.diaryData.aadhayam += amt;

  const record = {
    desc,
    amt,
    type,
    date: today,
    createdAtIso: new Date().toISOString(),
    ...extraMeta
  };

  window.diaryData.list.unshift(record);
  saveDiaryStorage();
  window.refreshDiaryUI();

  try {
    if (window.AgriDB?.addDiaryEntry) {
      await window.AgriDB.addDiaryEntry({
        phone,
        desc,
        amount: amt,
        type,
        category: extraMeta.category || 'general',
        ...extraMeta
      });
    }
  } catch (err) {
    console.warn('AgriDB cloud sync delayed (offline/network):', err);
  }
};

window.addDiaryRecord = function(type) {
  const descInput = document.getElementById('diaryDesc');
  const amtInput = document.getElementById('diaryAmt');
  const desc = descInput?.value.trim() || '';
  const amt = parseFloat(amtInput?.value);

  if (!desc || isNaN(amt) || amt <= 0) {
    notifyDiaryAlert('వివరాలు అవసరం', 'దయచేసి వివరాలు మరియు సరైన మొత్తాన్ని నమోదు చేయండి.', 'warning');
    return;
  }

  window.commitDiaryRecord(desc, amt, type, { category: 'manual_entry' });
  if (descInput) descInput.value = '';
  if (amtInput) amtInput.value = '';

  notifyDiaryToast(
    type === 'kharchu' ? '📉 ఖర్చు నమోదయింది!' : '📈 ఆదాయం నమోదయింది!',
    'success'
  );
};

window.deleteDiaryRecord = function(idx) {
  const item = window.diaryData.list[idx];
  if (!item) return;

  if (item.type === 'kharchu') window.diaryData.kharchu = Math.max(0, window.diaryData.kharchu - item.amt);
  else window.diaryData.aadhayam = Math.max(0, window.diaryData.aadhayam - item.amt);

  window.diaryData.list.splice(idx, 1);
  saveDiaryStorage();
  window.refreshDiaryUI();
  notifyDiaryToast('🗑️ రికార్డు తొలగించబడింది.', 'info');
};

window.saveLaborEntry = async function() {
  const descInput = document.getElementById('laborWorkDesc');
  const countInput = document.getElementById('laborCount');
  const rateInput = document.getElementById('laborRate');
  const preview = document.getElementById('laborTotalPreview');

  const desc = descInput?.value.trim() || '';
  const count = parseFloat(countInput?.value) || 0;
  const rate = parseFloat(rateInput?.value) || 0;
  const totalAmt = count * rate;

  if (!desc || totalAmt <= 0) {
    notifyDiaryAlert('వివరాలు అవసరం', 'దయచేసి పని వివరాలు మరియు సరైన కూలీల రేటు నమోదు చేయండి.', 'warning');
    return;
  }

  const laborDesc = `👷 కూలీ: ${desc} (${count} మంది @ ₹${rate})`;

  await window.commitDiaryRecord(laborDesc, totalAmt, 'kharchu', {
    category: 'labor',
    laborCount: count,
    wageRate: rate
  });

  if (descInput) descInput.value = '';
  if (countInput) countInput.value = '';
  if (rateInput) rateInput.value = '';
  if (preview) preview.innerText = '₹0';

  notifyDiaryToast('👷 కూలీల లెక్క ఖర్చుల డైరీలో నమోదయింది!', 'success');
};
