(function (global) {
  "use strict";

  const CACHE_KEY = "prayerCache";
  const DB_NAME = "KaiSalahDB";
  const DB_VERSION = 1;
  const STORE_NAME = "state";

  function read(key, fallback) {
    try {
      const value = global.localStorage.getItem(key);
      return value === null ? fallback : value;
    } catch (_err) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      global.localStorage.setItem(key, String(value));
    } catch (_err) {
      // Ignore storage quota errors on restricted devices.
    }
  }

  const KaiSalahStorage = {
    getCalcMethod() {
      return read("calcMethod", "2");
    },

    hasCalcMethod() {
      try {
        return global.localStorage.getItem("calcMethod") !== null;
      } catch (_err) {
        return false;
      }
    },

    setCalcMethod(value) {
      write("calcMethod", value);
    },

    getAsrSchool() {
      return read("asrSchool", "0");
    },

    setAsrSchool(value) {
      write("asrSchool", value);
    },

    getAddress() {
      return read("locAddress", "");
    },

    setAddress(value) {
      write("locAddress", value);
    },

    getNotifEnabled() {
      return read("notifEnabled", "true") !== "false";
    },

    setNotifEnabled(value) {
      write("notifEnabled", Boolean(value));
    },

    getAdhanEnabled() {
      return read("adhanEnabled", "true") !== "false";
    },

    setAdhanEnabled(value) {
      write("adhanEnabled", Boolean(value));
    },

    getCachedSchedule() {
      try {
        return JSON.parse(global.localStorage.getItem(CACHE_KEY) || "{}");
      } catch (_err) {
        return {};
      }
    },

    setCachedSchedule(cache) {
      try {
        global.localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
      } catch (_err) {
        // Ignore storage quota errors on restricted devices.
      }
    },

    syncToIndexedDB(cache, isNotifOn) {
      if (!("indexedDB" in global)) return;
      const req = global.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (event) => {
        event.target.result.createObjectStore(STORE_NAME);
      };
      req.onsuccess = (event) => {
        const db = event.target.result;
        const tx = db.transaction(STORE_NAME, "readwrite");
        const store = tx.objectStore(STORE_NAME);
        store.put(cache, CACHE_KEY);
        store.put(isNotifOn, "notifEnabled");
      };
    }
  };

  global.KaiSalahStorage = KaiSalahStorage;
})(window);
