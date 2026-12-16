/* MarginCraft 저장소 (localStorage) — 입력값만 기기에 저장합니다. 서버 전송 없음. */
var MC_STORE = (function () {
  'use strict';

  var KEY = 'margincraft:v1:v1';
  var VERSION = 1;

  function available() {
    try {
      var t = '__mc__';
      window.localStorage.setItem(t, '1');
      window.localStorage.removeItem(t);
      return true;
    } catch (e) {
      return false;
    }
  }

  function save(state) {
    if (!available()) return false;
    try {
      var payload = { version: VERSION, savedAt: new Date().toISOString(), state: state };
      window.localStorage.setItem(KEY, JSON.stringify(payload));
      return true;
    } catch (e) {
      return false;
    }
  }

  function load() {
    if (!available()) return null;
    try {
      var raw = window.localStorage.getItem(KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== VERSION || !parsed.state) return null;
      return parsed.state;
    } catch (e) {
      return null;
    }
  }

  function clear() {
    if (!available()) return false;
    try {
      window.localStorage.removeItem(KEY);
      return true;
    } catch (e) {
      return false;
    }
  }

  function savedAt() {
    if (!available()) return null;
    try {
      var raw = window.localStorage.getItem(KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return parsed && parsed.savedAt ? parsed.savedAt : null;
    } catch (e) {
      return null;
    }
  }

  return { available: available, save: save, load: load, clear: clear, savedAt: savedAt, KEY: KEY, VERSION: VERSION };
})();

if (typeof module !== 'undefined' && module.exports) { module.exports = MC_STORE; }
