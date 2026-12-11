/* keyauth client — nunestrick */
const KEYAUTH = {
  name: 'nunestrick',
  ownerid: 'kQOAZEERof',
  version: '1.0',
  base: 'https://keyauth.win/api/1.2/',

  sessionid: null,

  async request(params) {
    const query = new URLSearchParams(params);
    const res = await fetch(this.base + '?' + query.toString());
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  },

  async init() {
    if (this.sessionid) return { success: true };
    const result = await this.request({
      type: 'init',
      name: this.name,
      ownerid: this.ownerid,
      ver: this.version,
      hash: ''
    });
    if (result && result.success && result.sessionid) {
      this.sessionid = result.sessionid;
    }
    return result;
  },

  async login(key, hwid) {
    const initialized = await this.init();
    if (!initialized || !initialized.success || !this.sessionid) {
      return initialized || { success: false, message: 'não foi possível iniciar a sessão' };
    }
    return this.request({
      type: 'license',
      name: this.name,
      ownerid: this.ownerid,
      key,
      hwid,
      sessionid: this.sessionid
    });
  },

  async check(key, hwid, sessionid = this.sessionid) {
    return this.request({
      type: 'check',
      name: this.name,
      ownerid: this.ownerid,
      pass: key,
      hwid,
      sessionid,
      version: this.version
    });
  }
};

/* device id — stable in safari even after tab close */
const DEVICE = {
  storageKey: 'nunestrick_device_id',

  async get() {
    let id = localStorage.getItem(this.storageKey);
    if (!id || id.length < 20) {
      id = 'nunestrick_' + await this.fingerprint();
      try { localStorage.setItem(this.storageKey, id); } catch (e) {}
    }
    return id;
  },

  async fingerprint() {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    ctx.textBaseline = 'top';
    ctx.font = '14px Arial';
    ctx.fillText('nunestrick-device-print', 2, 2);
    const dimensions = [screen.width, screen.height].sort((a, b) => a - b);
    const parts = [
      navigator.userAgent || '',
      navigator.language || '',
      dimensions.join('x'),
      screen.colorDepth || 0,
      new Date().getTimezoneOffset(),
      canvas.toDataURL()
    ];
    const value = parts.join('|');
    if (globalThis.crypto?.subtle && typeof TextEncoder !== 'undefined') {
      const bytes = new TextEncoder().encode(value);
      const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
      return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
    }
    return this.hash(value);
  },

  hash(value) {
    const states = [0x811c9dc5, 0x01000193, 0xdeadbeef, 0x12345678];
    for (let i = 0; i < value.length; i++) {
      for (let j = 0; j < states.length; j++) {
        states[j] = Math.imul(states[j] ^ value.charCodeAt(i), 16777619 + j * 2) >>> 0;
      }
    }
    return states.map(state => state.toString(16).padStart(8, '0')).join('');
  }
};
