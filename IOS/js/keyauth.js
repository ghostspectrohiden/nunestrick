/* keyauth client — nunestrick */
const KEYAUTH = {
  name: 'nunestrick',
  ownerid: 'kQOAZEERof',
  version: '1.0',
  base: 'https://prod.keyauth.com/api/1.2/',
  fallbackBase: 'https://keyauth.win/api/1.2/',

  sessionid: null,

  async request(params) {
    const query = new URLSearchParams(params);
    let lastError;
    for (const base of [this.base, this.fallbackBase]) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      try {
        const response = await fetch(base + '?' + query.toString(), {
          method: 'GET',
          cache: 'no-store',
          credentials: 'omit',
          signal: controller.signal
        });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return await response.json();
      } catch (error) {
        lastError = error;
      } finally {
        clearTimeout(timeout);
      }
    }
    throw new Error('Falha de rede ao conectar ao KeyAuth: ' + (lastError?.message || 'erro desconhecido'));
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

/* Store identifiers and the remembered key in persistent Safari storage. */
const PERSISTENT_STORE = {
  databaseName: 'nunestrick-private-store',
  storeName: 'values',
  databasePromise: null,

  openDatabase() {
    if (!('indexedDB' in window)) return Promise.reject(new Error('IndexedDB indisponível'));
    if (!this.databasePromise) {
      this.databasePromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(this.databaseName, 1);
        request.onupgradeneeded = () => {
          const database = request.result;
          if (!database.objectStoreNames.contains(this.storeName)) {
            database.createObjectStore(this.storeName);
          }
        };
        request.onsuccess = () => {
          const database = request.result;
          database.onversionchange = () => database.close();
          resolve(database);
        };
        request.onerror = () => reject(request.error || new Error('Falha ao abrir armazenamento'));
        request.onblocked = () => reject(new Error('Armazenamento bloqueado'));
      });
    }
    return this.databasePromise;
  },

  async get(key) {
    try {
      const database = await this.openDatabase();
      const value = await new Promise((resolve, reject) => {
        const transaction = database.transaction(this.storeName, 'readonly');
        const request = transaction.objectStore(this.storeName).get(key);
        request.onsuccess = () => resolve(request.result ?? null);
        request.onerror = () => reject(request.error);
      });
      if (value !== null) return value;
    } catch (e) {}
    try { return localStorage.getItem(key); } catch (e) { return null; }
  },

  async set(key, value) {
    let localSaved = false;
    try { localStorage.setItem(key, value); localSaved = true; } catch (e) {}
    try {
      const database = await this.openDatabase();
      await new Promise((resolve, reject) => {
        const transaction = database.transaction(this.storeName, 'readwrite');
        transaction.objectStore(this.storeName).put(value, key);
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error || new Error('Falha ao salvar'));
      });
      return true;
    } catch (e) {
      return localSaved;
    }
  },

  async remove(key) {
    try { localStorage.removeItem(key); } catch (e) {}
    try {
      const database = await this.openDatabase();
      await new Promise((resolve, reject) => {
        const transaction = database.transaction(this.storeName, 'readwrite');
        transaction.objectStore(this.storeName).delete(key);
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error || new Error('Falha ao remover'));
      });
    } catch (e) {}
  }
};

/* Keep existing HWIDs from localStorage; otherwise create one once and persist it. */
const DEVICE = {
  storageKey: 'nunestrick_device_id',

  isValid(value) {
    return typeof value === 'string' && value.length >= 20 && !['undefined', 'null'].includes(value.toLowerCase());
  },

  async get() {
    let id = await PERSISTENT_STORE.get(this.storageKey);
    if (!this.isValid(id)) {
      id = 'nunestrick_' + this.createPersistentId();
    }
    await PERSISTENT_STORE.set(this.storageKey, id);
    return id;
  },

  createPersistentId() {
    const bytes = new Uint8Array(32);
    if (globalThis.crypto?.getRandomValues) {
      globalThis.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  }
};
