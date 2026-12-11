/* nunestrick panel — SMITH cut */

if (window.Capacitor?.isNativePlatform?.()) {
  document.documentElement.classList.add('capacitor-native');
}

const els = {
  login: document.getElementById('login'),
  panel: document.getElementById('panel'),
  keyInput: document.getElementById('keyInput'),
  pasteKey: document.getElementById('pasteKey'),
  rememberKey: document.getElementById('rememberKey'),
  btnLogin: document.getElementById('btnLogin'),
  loginMsg: document.getElementById('loginMsg'),
  masterSwitch: document.getElementById('masterSwitch'),
  masterState: document.getElementById('masterState'),
  tSensi: document.getElementById('tSensi'),
  tRam: document.getElementById('tRam'),
  tLag: document.getElementById('tLag'),
  generatedSensi: document.getElementById('generatedSensi'),
  btnGenerateSensi: document.getElementById('btnGenerateSensi'),
  famousProfiles: document.querySelectorAll('.famous-profile'),
  selectedFamousName: document.getElementById('selectedFamousName'),
  famousValues: document.getElementById('famousValues'),
  hzSelect: document.getElementById('hzSelect'),
  btnApplyHz: document.getElementById('btnApplyHz'),
  systemToast: document.getElementById('systemToast'),
  toastMessage: document.getElementById('toastMessage'),
  deviceIdShort: document.getElementById('deviceIdShort'),
  tabs: document.querySelectorAll('.tab'),
  panels: document.querySelectorAll('.tabpanel'),
  fxLayer: document.getElementById('fxLayer')
};

let deviceId = '';
let masterOn = false;
const SAVED_KEY_STORAGE = 'nunestrick_saved_key';

function cleanKey(value) {
  if (typeof value !== 'string') return '';
  const key = value.trim();
  return !key || ['undefined', 'null'].includes(key.toLowerCase()) ? '' : key;
}

function readSavedKey() {
  const raw = localStorage.getItem(SAVED_KEY_STORAGE);
  if (!raw) return '';
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed === 'string') return cleanKey(parsed);
    if (parsed && typeof parsed.key === 'string') return cleanKey(parsed.key);
    return '';
  } catch (e) {
    return cleanKey(raw);
  }
}

function storeSavedKey(value) {
  const key = String(value ?? '').trim();
  if (!key || ['undefined', 'null'].includes(key.toLowerCase())) {
    localStorage.removeItem(SAVED_KEY_STORAGE);
    return false;
  }
  localStorage.setItem(SAVED_KEY_STORAGE, key);
  return true;
}

function removeSavedKey() {
  localStorage.removeItem(SAVED_KEY_STORAGE);
}
let toastTimer = 0;
let dragStartX = 0;
let dragStartOffset = 0;
let dragTravel = 0;
let dragPointerId = null;
let dragMoved = false;

const SENSI_FIELDS = [
  { key: 'geral', label: 'Geral' },
  { key: 'redDot', label: 'Red Dot' },
  { key: 'mira2x', label: 'Mira 2x' },
  { key: 'mira4x', label: 'Mira 4x' }
];

const FAMOUS_PRESETS = {
  kawa: { name: 'KAWA', values: { geral: 184, redDot: 132, mira2x: 168, mira4x: 156 } },
  surf7: { name: 'SURF 7', values: { geral: 160, redDot: 120, mira2x: 198, mira4x: 186 } },
  wl: { name: 'WL', values: { geral: 175, redDot: 145, mira2x: 182, mira4x: 170 } }
};

function createRandomSensi() {
  return {
    geral: 130 + Math.floor(Math.random() * 71),
    redDot: 110 + Math.floor(Math.random() * 91),
    mira2x: 100 + Math.floor(Math.random() * 101),
    mira4x: 90 + Math.floor(Math.random() * 111)
  };
}

function isSensiConfig(value) {
  return value && SENSI_FIELDS.every(field => Number.isInteger(value[field.key]) && value[field.key] >= 0 && value[field.key] <= 200);
}

function renderSensi(target, values) {
  target.innerHTML = SENSI_FIELDS.map(field => {
    const value = values[field.key];
    const progress = Math.max(0, Math.min(100, value / 200 * 100));
    return `<div class="sensi-row">
      <div class="sensi-row-head"><span class="sensi-label">${field.label}</span><span class="sensi-value">${value}</span></div>
      <div class="sensi-track" role="img" aria-label="${field.label}: ${value} de 200">
        <span class="sensi-fill" style="width:${progress}%"></span>
        <span class="sensi-marker" style="left:${progress}%"></span>
      </div>
    </div>`;
  }).join('');
}

function showFamousPreset(key) {
  const preset = FAMOUS_PRESETS[key] || FAMOUS_PRESETS.kawa;
  localStorage.setItem('nunestrick_famous_profile', key in FAMOUS_PRESETS ? key : 'kawa');
  els.selectedFamousName.textContent = preset.name;
  renderSensi(els.famousValues, preset.values);
}

function notify(text) {
  els.toastMessage.textContent = text;
  els.systemToast.classList.add('visible');
  els.systemToast.setAttribute('aria-hidden', 'false');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.systemToast.classList.remove('visible');
    els.systemToast.setAttribute('aria-hidden', 'true');
  }, 2600);
}

function fullScreenEffect(x, y) {
  const originX = Math.max(0, Math.min(window.innerWidth, x));
  const originY = Math.max(0, Math.min(window.innerHeight, y));
  const maxScale = Math.ceil(Math.hypot(window.innerWidth, window.innerHeight) / 15);
  const flash = document.createElement('div');
  flash.className = 'fx-flash';
  flash.style.setProperty('--origin-x', `${originX}px`);
  flash.style.setProperty('--origin-y', `${originY}px`);
  els.fxLayer.appendChild(flash);

  const waves = [];
  for (let i = 0; i < 3; i++) {
    const wave = document.createElement('div');
    wave.className = 'fx-wave';
    wave.style.setProperty('--origin-x', `${originX}px`);
    wave.style.setProperty('--origin-y', `${originY}px`);
    wave.style.setProperty('--wave-scale', String(maxScale));
    wave.style.animationDelay = `${i * 130}ms`;
    waves.push(wave);
  }
  els.fxLayer.append(...waves);
  setTimeout(() => { flash.remove(); waves.forEach(wave => wave.remove()); }, 1500);

  const count = 56;
  const maxDistance = Math.hypot(window.innerWidth, window.innerHeight) * 1.08;
  for (let i = 0; i < count; i++) {
    const star = document.createElement('div');
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.18;
    const distance = maxDistance * (0.25 + Math.random() * 0.75);
    star.className = 'star';
    star.style.width = `${3 + Math.random() * 5}px`;
    star.style.height = star.style.width;
    star.style.left = `${originX}px`;
    star.style.top = `${originY}px`;
    star.style.setProperty('--star-x', `${Math.cos(angle) * distance}px`);
    star.style.setProperty('--star-y', `${Math.sin(angle) * distance}px`);
    star.style.animationDuration = `${850 + Math.random() * 450}ms`;
    els.fxLayer.appendChild(star);
    setTimeout(() => star.remove(), 1400);
  }
}

function toggleSwitch(el, on) {
  if (on) {
    el.classList.add('active');
    el.setAttribute('aria-checked', 'true');
    els.masterState.textContent = 'ON';
  } else {
    el.classList.remove('active');
    el.setAttribute('aria-checked', 'false');
    els.masterState.textContent = 'OFF';
  }
}

function setMaster(on) {
  masterOn = on;
  const rect = els.masterSwitch.getBoundingClientRect();
  const knob = els.masterSwitch.querySelector('.knob');
  dragTravel = Math.max(0, rect.width - knob.offsetWidth - 16);
  els.masterSwitch.style.setProperty('--knob-travel', dragTravel + 'px');
  knob.style.removeProperty('transform');
  toggleSwitch(els.masterSwitch, on);
  notify(on ? 'controle mestre ativado' : 'controle mestre desativado');
  if (on) fullScreenEffect(rect.left + rect.width / 2, rect.top + rect.height / 2);
}

function beginMasterDrag(event) {
  if (event.button !== undefined && event.button !== 0) return;
  event.preventDefault();
  const knob = els.masterSwitch.querySelector('.knob');
  const rect = els.masterSwitch.getBoundingClientRect();
  dragTravel = Math.max(0, rect.width - knob.offsetWidth - 16);
  dragStartOffset = masterOn ? dragTravel : 0;
  dragStartX = event.clientX;
  dragPointerId = event.pointerId;
  dragMoved = false;
  els.masterSwitch.style.setProperty('--knob-travel', dragTravel + 'px');
  els.masterSwitch.classList.add('dragging');
  els.masterSwitch.setPointerCapture(event.pointerId);
}

function moveMasterDrag(event) {
  if (dragPointerId !== event.pointerId) return;
  const delta = event.clientX - dragStartX;
  if (Math.abs(delta) > 4) dragMoved = true;
  const offset = Math.max(0, Math.min(dragTravel, dragStartOffset + delta));
  els.masterSwitch.querySelector('.knob').style.transform = `translateX(${offset}px)`;
}

function endMasterDrag(event, cancelled = false) {
  if (dragPointerId !== event.pointerId) return;
  const offset = cancelled
    ? dragStartOffset
    : Math.max(0, Math.min(dragTravel, dragStartOffset + event.clientX - dragStartX));
  const shouldTurnOn = cancelled || !dragMoved ? masterOn : offset >= dragTravel / 2;
  els.masterSwitch.classList.remove('dragging');
  dragPointerId = null;
  if (shouldTurnOn !== masterOn) {
    setMaster(shouldTurnOn);
  } else {
    els.masterSwitch.querySelector('.knob').style.removeProperty('transform');
  }
}

function setupToggle(input, label, onChange) {
  const toggle = input.closest('.toggle');
  input.addEventListener('change', () => {
    const on = input.checked;
    toggle.querySelector('.slider').style.background = on ? '#00d4ff' : '#1c3a5c';
    onChange(on);
    if (on) {
      const rect = toggle.getBoundingClientRect();
      fullScreenEffect(rect.left + rect.width / 2, rect.top + rect.height / 2);
    }
  });
}

async function init() {
  // Keep the animation overlay at the document root so Safari cannot clip it inside a tab.
  if (els.fxLayer.parentElement !== document.body) document.body.appendChild(els.fxLayer);
  deviceId = await DEVICE.get();
  els.deviceIdShort.textContent = deviceId.slice(0, 12) + '…';

  /* sensitivity generator: keep each generated set until the user regenerates */
  let generatedConfig;
  try {
    generatedConfig = JSON.parse(localStorage.getItem('nunestrick_generated_sensi') || 'null');
  } catch (e) {
    generatedConfig = null;
  }
  if (!isSensiConfig(generatedConfig)) {
    generatedConfig = createRandomSensi();
    localStorage.setItem('nunestrick_generated_sensi', JSON.stringify(generatedConfig));
  }
  renderSensi(els.generatedSensi, generatedConfig);

  els.btnGenerateSensi.addEventListener('click', () => {
    generatedConfig = createRandomSensi();
    localStorage.setItem('nunestrick_generated_sensi', JSON.stringify(generatedConfig));
    renderSensi(els.generatedSensi, generatedConfig);
    notify('nova sensi gerada e salva');
    const rect = els.btnGenerateSensi.getBoundingClientRect();
    fullScreenEffect(rect.left + rect.width / 2, rect.top + rect.height / 2);
  });

  const savedFamousProfile = localStorage.getItem('nunestrick_famous_profile') || 'kawa';
  els.famousProfiles.forEach(profile => {
    const selected = profile.dataset.famous === savedFamousProfile;
    profile.classList.toggle('active', selected);
    profile.setAttribute('aria-pressed', String(selected));
    profile.addEventListener('click', () => {
      els.famousProfiles.forEach(item => {
        const active = item === profile;
        item.classList.toggle('active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      showFamousPreset(profile.dataset.famous);
    });
  });
  showFamousPreset(savedFamousProfile);

  /* Load the key from this app's local storage; migrate older JSON records. */
  const savedKey = readSavedKey();
  if (savedKey) {
    els.keyInput.value = savedKey;
    els.rememberKey.checked = true;
    storeSavedKey(savedKey);
  } else {
    removeSavedKey();
  }

  els.rememberKey.addEventListener('change', () => {
    if (els.rememberKey.checked) {
      if (els.keyInput.value.trim()) storeSavedKey(els.keyInput.value);
    } else {
      removeSavedKey();
    }
  });
  els.keyInput.addEventListener('input', () => {
    if (els.rememberKey.checked && els.keyInput.value.trim()) storeSavedKey(els.keyInput.value);
  });

  els.pasteKey.addEventListener('click', async () => {
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.readText !== 'function') throw new Error('clipboard indisponível');
      const copiedKey = (await navigator.clipboard.readText()).trim();
      if (!copiedKey) {
        els.loginMsg.textContent = 'a área de transferência está vazia';
        return;
      }
      els.keyInput.value = copiedKey;
      els.rememberKey.checked = true;
      storeSavedKey(copiedKey);
      els.loginMsg.textContent = 'key colada e salva neste celular';
    } catch (e) {
      els.loginMsg.textContent = 'não foi possível ler a área de transferência. Segure no campo e toque em Colar.';
      els.keyInput.focus();
    }
  });

  els.btnLogin.addEventListener('click', async () => {
    const key = els.keyInput.value.trim();
    if (!key || ['undefined', 'null'].includes(key.toLowerCase())) { els.loginMsg.textContent = 'cole ou informe uma key válida'; return; }
    if (els.rememberKey.checked) storeSavedKey(key);
    else removeSavedKey();
    els.btnLogin.disabled = true;
    els.loginMsg.textContent = 'validando…';
    try {
      const json = await KEYAUTH.login(key, deviceId);
      if (json && json.success) {
        els.login.classList.remove('active');
        els.login.classList.add('hidden');
        els.panel.classList.remove('hidden');
        els.panel.classList.add('active');
        notify('sessão aberta neste celular');
      } else {
        els.loginMsg.textContent = (json && json.message) || 'key inválida';
      }
    } catch (e) {
      els.loginMsg.textContent = 'erro de conexão com o keyauth';
    } finally {
      els.btnLogin.disabled = false;
    }
  });

  els.masterSwitch.addEventListener('pointerdown', beginMasterDrag);
  els.masterSwitch.addEventListener('pointermove', moveMasterDrag);
  els.masterSwitch.addEventListener('pointerup', event => endMasterDrag(event));
  els.masterSwitch.addEventListener('pointercancel', event => endMasterDrag(event, true));
  els.masterSwitch.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setMaster(!masterOn);
    }
  });

  setupToggle(els.tSensi, null, (on) => notify(on ? 'sensi leve: ativa' : 'sensi leve: desativa'));
  setupToggle(els.tRam, null, (on) => notify(on ? 'ram: limpeza ativa' : 'ram: desativado'));
  setupToggle(els.tLag, null, (on) => {
    notify(on ? 'input lag: reduzido' : 'input lag: normal');
  });

  els.btnApplyHz.addEventListener('click', () => {
    const hz = els.hzSelect.value;
    notify(`hz booster aplicado: ${hz} hz`);
    const rect = els.btnApplyHz.getBoundingClientRect();
    fullScreenEffect(rect.left + rect.width / 2, rect.top + rect.height / 2);
  });

  /* tabs */
  els.tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      els.tabs.forEach(t => t.classList.remove('active'));
      els.panels.forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById('tab-' + tab.dataset.tab).classList.add('active');
    });
  });
}

init();
