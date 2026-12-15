/* QuoteCraft — localStorage 저장소 (브라우저 · 테스트 공용, 백엔드 주입 가능) */
(function (global) {
  'use strict';

  var KEYS = {
    current: 'quotecraft.current.v1',
    profile: 'quotecraft.profile.v1',
    drafts: 'quotecraft.drafts.v1'
  };

  function createStore(backend, options) {
    var store = backend;
    var opts = options || {};
    var maxDrafts = opts.maxDrafts || 20;
    var now = opts.now || function () { return new Date(); };

    function readJSON(key, fallback) {
      try {
        var raw = store.getItem(key);
        if (!raw) return fallback;
        var parsed = JSON.parse(raw);
        return parsed === null || parsed === undefined ? fallback : parsed;
      } catch (err) {
        return fallback;
      }
    }

    function writeJSON(key, value) {
      try {
        store.setItem(key, JSON.stringify(value));
        return true;
      } catch (err) {
        return false;
      }
    }

    function getCurrent() {
      var raw = readJSON(KEYS.current, null);
      if (!raw || !raw.doc) return null;
      return global.QC.model.normalizeDoc(raw.doc);
    }

    function setCurrent(doc) {
      return writeJSON(KEYS.current, { savedAt: now().toISOString(), doc: doc });
    }

    function saveProfile(supplier, account) {
      var payload = {
        supplier: supplier,
        supplierAccount: account || '',
        savedAt: now().toISOString()
      };
      return writeJSON(KEYS.profile, payload);
    }

    function loadProfile() {
      var raw = readJSON(KEYS.profile, null);
      if (!raw) return null;
      return {
        supplier: global.QC.model.normalizeDoc({ supplier: raw.supplier }).supplier,
        supplierAccount: typeof raw.supplierAccount === 'string' ? raw.supplierAccount : '',
        savedAt: raw.savedAt || ''
      };
    }

    function readDrafts() {
      var raw = readJSON(KEYS.drafts, []);
      return Array.isArray(raw) ? raw : [];
    }

    function listDrafts() {
      return readDrafts()
        .filter(function (draft) { return draft && draft.id && draft.doc; })
        .map(function (draft) {
          var doc = global.QC.model.normalizeDoc(draft.doc);
          return {
            id: draft.id,
            name: draft.name || global.QC.model.displayDocNo(doc),
            savedAt: draft.savedAt || '',
            mode: doc.mode,
            docNo: global.QC.model.displayDocNo(doc),
            total: global.QC.model.totalsOf(doc).total,
            currency: doc.meta.currency
          };
        })
        .sort(function (a, b) { return a.savedAt < b.savedAt ? 1 : -1; });
    }

    function saveDraft(name, doc) {
      var drafts = readDrafts();
      var id = 'd' + now().getTime().toString(36) + Math.random().toString(36).slice(2, 7);
      var entry = {
        id: id,
        name: String(name || '').trim() || global.QC.model.displayDocNo(doc),
        savedAt: now().toISOString(),
        doc: doc
      };
      drafts.unshift(entry);
      while (drafts.length > maxDrafts) drafts.pop();
      var ok = writeJSON(KEYS.drafts, drafts);
      return { ok: ok, id: ok ? id : null, name: entry.name };
    }

    function loadDraft(id) {
      var found = readDrafts().filter(function (draft) { return draft && draft.id === id; })[0];
      if (!found || !found.doc) return null;
      return global.QC.model.normalizeDoc(found.doc);
    }

    function deleteDraft(id) {
      var drafts = readDrafts();
      var next = drafts.filter(function (draft) { return draft && draft.id !== id; });
      if (next.length === drafts.length) return false;
      return writeJSON(KEYS.drafts, next);
    }

    function exportDoc(doc) {
      return JSON.stringify({
        app: 'QuoteCraft',
        schemaVersion: global.QC.model.SCHEMA_VERSION,
        exportedAt: now().toISOString(),
        doc: doc
      }, null, 2);
    }

    function importDoc(text) {
      var parsed;
      try {
        parsed = JSON.parse(String(text));
      } catch (err) {
        return { ok: false, error: 'JSON 형식이 아닙니다. 파일을 다시 확인해 주세요.' };
      }
      if (!parsed || typeof parsed !== 'object') {
        return { ok: false, error: '문서 데이터를 찾을 수 없습니다.' };
      }
      var candidate = parsed.doc && typeof parsed.doc === 'object' ? parsed.doc : parsed;
      if (!candidate.mode && !candidate.items && !candidate.supplier && !candidate.meta) {
        return { ok: false, error: 'QuoteCraft 문서 형식이 아닙니다.' };
      }
      return { ok: true, doc: global.QC.model.normalizeDoc(candidate) };
    }

    return {
      KEYS: KEYS,
      getCurrent: getCurrent,
      setCurrent: setCurrent,
      saveProfile: saveProfile,
      loadProfile: loadProfile,
      listDrafts: listDrafts,
      saveDraft: saveDraft,
      loadDraft: loadDraft,
      deleteDraft: deleteDraft,
      exportDoc: exportDoc,
      importDoc: importDoc
    };
  }

  global.QC = global.QC || {};
  global.QC.storage = { createStore: createStore, KEYS: KEYS };
})(typeof globalThis !== 'undefined' ? globalThis : this);
