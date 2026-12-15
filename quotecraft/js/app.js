/* QuoteCraft — UI 컨트롤러 (정적 웹앱, 서버 없음) */
(function () {
  'use strict';

  var cfg = window.QC_CONFIG || {};
  var C = window.QC;
  var calc = C.calc;
  var model = C.model;

  var appEl = document.getElementById('app');
  var formPanel = document.getElementById('form-panel');
  var pageEl = document.getElementById('page');
  var warningsEl = document.getElementById('warnings');
  var itemsBody = document.getElementById('items-body');
  var toastEl = document.getElementById('toast');
  var saveFlagEl = document.getElementById('save-flag');
  var previewStateEl = document.getElementById('preview-state');
  var previewFootEl = document.getElementById('preview-foot');
  var draftDialog = document.getElementById('draft-dialog');
  var draftNameInput = document.getElementById('draft-name');
  var draftListEl = document.getElementById('draft-list');
  var fileInput = document.getElementById('file-import');

  var ORIGINAL_TITLE = document.title;
  var doc = null;
  var samples = [];
  var saveTimer = null;
  var toastTimer = null;
  var renderPending = false;

  var store = createStore();

  function createStore() {
    var backend = null;
    try {
      backend = window.localStorage;
      var probe = '__quotecraft_probe__';
      backend.setItem(probe, '1');
      backend.removeItem(probe);
    } catch (err) {
      backend = memoryBackend();
    }
    return C.storage.createStore(backend, { maxDrafts: (cfg.limits && cfg.limits.maxDrafts) || 20 });
  }

  function memoryBackend() {
    var data = {};
    return {
      getItem: function (key) { return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null; },
      setItem: function (key, value) { data[key] = String(value); },
      removeItem: function (key) { delete data[key]; }
    };
  }

  function $(id) { return document.getElementById(id); }
  function esc(value) { return C.render.esc(value); }

  /* ---------------- 상태 ---------------- */

  function setDoc(next, options) {
    doc = model.normalizeDoc(next);
    syncForm();
    updateAll();
    scheduleSave();
  }

  function scheduleSave() {
    if (saveFlagEl) saveFlagEl.textContent = '저장 중…';
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var ok = store.setCurrent(doc);
      if (saveFlagEl) saveFlagEl.textContent = ok ? '자동 저장됨' : '저장 실패';
    }, 500);
  }

  /* ---------------- 폼 동기화 ---------------- */

  function getPath(obj, path) {
    return path.split('.').reduce(function (acc, key) {
      return acc && typeof acc === 'object' ? acc[key] : undefined;
    }, obj);
  }

  function setPath(obj, path, value) {
    var keys = path.split('.');
    var target = obj;
    for (var i = 0; i < keys.length - 1; i++) {
      if (!target[keys[i]] || typeof target[keys[i]] !== 'object') target[keys[i]] = {};
      target = target[keys[i]];
    }
    target[keys[keys.length - 1]] = value;
  }

  function syncForm() {
    var fields = formPanel.querySelectorAll('[data-path]');
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      var value = getPath(doc, el.dataset.path);
      if (el.type === 'checkbox') {
        el.checked = !!value;
      } else if (el.tagName === 'SELECT') {
        el.value = value === undefined || value === null ? '' : String(value);
      } else {
        el.value = value === undefined || value === null ? '' : String(value);
      }
    }
    renderItems();
    updateModeUI();
    updateTaxUI();
    updateDiscountUI();
  }

  function renderItems() {
    var html = doc.items.map(function (item, index) {
      return '<tr class="item-row" data-row="' + index + '">' +
        '<td><input type="text" data-item-index="' + index + '" data-field="name" value="' + esc(item.name) + '" placeholder="예: 웹사이트 개발" aria-label="품목명 ' + (index + 1) + '"></td>' +
        '<td><input type="text" data-item-index="' + index + '" data-field="spec" value="' + esc(item.spec) + '" placeholder="규격" aria-label="규격 ' + (index + 1) + '"></td>' +
        '<td><input type="number" min="0" step="any" inputmode="decimal" data-item-index="' + index + '" data-field="qty" value="' + esc(item.qty) + '" aria-label="수량 ' + (index + 1) + '"></td>' +
        '<td><input type="number" min="0" step="any" inputmode="decimal" data-item-index="' + index + '" data-field="unitPrice" value="' + esc(item.unitPrice) + '" aria-label="단가 ' + (index + 1) + '"></td>' +
        '<td class="item-row__amount">—</td>' +
        '<td><button type="button" class="icon-btn" data-remove-item="' + index + '" aria-label="품목 ' + (index + 1) + ' 삭제" title="삭제">×</button></td>' +
        '</tr>';
    }).join('');
    itemsBody.innerHTML = html;
    var hint = $('item-hint');
    if (hint) hint.textContent = '품목 ' + doc.items.length + '개 · 최대 ' + ((cfg.limits && cfg.limits.maxItems) || 50) + '개';
    updateItemAmounts();
  }

  function updateItemAmounts() {
    var totals = model.totalsOf(doc);
    var rows = itemsBody.querySelectorAll('.item-row');
    for (var i = 0; i < rows.length; i++) {
      var cell = rows[i].querySelector('.item-row__amount');
      var line = totals.lines[i];
      if (cell) cell.textContent = line ? calc.formatMoney(line.amount, totals.currency) : '—';
    }
  }

  /* ---------------- 파생 UI ---------------- */

  function updateAll() {
    updateItemAmounts();
    updateLiveTotals();
    schedulePreview();
  }

  function updateLiveTotals() {
    var totals = model.totalsOf(doc);
    var supplyEl = $('live-supply');
    var taxEl = $('live-tax');
    var totalEl = $('live-total');
    if (supplyEl) supplyEl.textContent = calc.formatMoney(totals.supplyAmount, totals.currency);
    if (taxEl) {
      taxEl.textContent = doc.tax.mode === 'none'
        ? '면세'
        : calc.formatMoney(totals.taxAmount, totals.currency);
    }
    if (totalEl) totalEl.textContent = calc.formatMoney(totals.total, totals.currency);
  }

  function schedulePreview() {
    if (renderPending) return;
    renderPending = true;
    var run = function () {
      renderPending = false;
      renderPreview();
    };
    if (typeof window.requestAnimationFrame === 'function') window.requestAnimationFrame(run);
    else setTimeout(run, 16);
  }

  function renderPreview() {
    var warnings = model.validateDoc(doc);
    if (warnings.length) {
      warningsEl.hidden = false;
      warningsEl.innerHTML = '<strong>확인해 주세요</strong><ul>' +
        warnings.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>';
    } else {
      warningsEl.hidden = true;
      warningsEl.innerHTML = '';
    }
    pageEl.innerHTML = C.render.renderDocument(doc);
    pageEl.className = 'page page--' + doc.mode;

    var totals = model.totalsOf(doc);
    var meta = doc.mode === 'invoice' ? 'Invoice' : '견적서';
    previewStateEl.textContent = 'A4 미리보기 · ' + meta + ' · ' + calc.currencyLabel(totals.currency);
    previewFootEl.textContent = '총 ' + calc.formatMoney(totals.total, totals.currency) +
      ' · ' + (doc.tax.mode === 'none' ? '부가세 없음' :
        doc.tax.mode === 'inclusive' ? '부가세 포함' : '부가세 별도') +
      ' · 인쇄 시 입력 화면은 인쇄되지 않습니다';
  }

  function updateModeUI() {
    var buttons = document.querySelectorAll('[data-mode]');
    for (var i = 0; i < buttons.length; i++) {
      var active = buttons[i].dataset.mode === doc.mode;
      buttons[i].classList.toggle('is-active', active);
      buttons[i].setAttribute('aria-pressed', active ? 'true' : 'false');
    }
    var isInvoice = doc.mode === 'invoice';
    $('label-docno').textContent = isInvoice ? '문서번호 / Invoice No.' : '문서번호 / 견적번호';
    $('label-issue').textContent = isInvoice ? '발행일 / Issue Date' : '견적일자';
    $('label-due').textContent = isInvoice ? '납기일 / Due Date' : '유효기간 / Valid Until';
  }

  function updateTaxUI() {
    var rateEl = formPanel.querySelector('[data-path="tax.rate"]');
    if (!rateEl) return;
    var off = doc.tax.mode === 'none';
    rateEl.disabled = off;
    rateEl.style.opacity = off ? '0.5' : '1';
    var modeEl = formPanel.querySelector('[data-path="tax.mode"]');
    if (modeEl) modeEl.value = doc.tax.mode;
  }

  function updateDiscountUI() {
    var valueEl = formPanel.querySelector('[data-path="discount.value"]');
    if (!valueEl) return;
    var off = doc.discount.type === 'none';
    valueEl.disabled = off;
    valueEl.style.opacity = off ? '0.5' : '1';
    if (doc.discount.type === 'percent') {
      valueEl.max = '100';
      valueEl.step = '0.1';
    } else {
      valueEl.removeAttribute('max');
      valueEl.step = '0.01';
    }
    var typeEl = formPanel.querySelector('[data-path="discount.type"]');
    if (typeEl) typeEl.value = doc.discount.type;
  }

  /* ---------------- 이벤트 ---------------- */

  function bindEvents() {
    formPanel.addEventListener('input', onFieldInput);
    formPanel.addEventListener('change', onFieldInput);
    itemsBody.addEventListener('input', onItemInput);
    itemsBody.addEventListener('click', onItemClick);

    document.querySelectorAll('[data-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () { switchMode(btn.dataset.mode); });
    });

    document.querySelectorAll('.mobile-tabs__btn').forEach(function (btn) {
      btn.addEventListener('click', function () { switchTab(btn.dataset.tab); });
    });

    $('btn-add-item').addEventListener('click', addItem);
    $('btn-new').addEventListener('click', newDoc);
    $('btn-print').addEventListener('click', doPrint);
    $('btn-export').addEventListener('click', exportJson);
    $('btn-import').addEventListener('click', function () { fileInput.click(); });
    fileInput.addEventListener('change', importJsonFile);
    $('btn-profile-save').addEventListener('click', saveProfile);
    $('btn-profile-load').addEventListener('click', loadProfile);
    $('btn-draft-save').addEventListener('click', function () { openDraftDialog(); });
    $('btn-draft-open').addEventListener('click', function () { openDraftDialog(); });
    $('btn-draft-confirm').addEventListener('click', confirmDraftSave);
    draftDialog.addEventListener('click', function (event) {
      if (event.target === draftDialog) closeDraftDialog();
    });
    draftDialog.querySelectorAll('[data-close]').forEach(function (btn) {
      btn.addEventListener('click', closeDraftDialog);
    });
    draftListEl.addEventListener('click', onDraftListClick);

    window.addEventListener('beforeprint', function () {
      switchTab('preview');
      renderPreview();
    });
    window.addEventListener('afterprint', function () {
      document.title = ORIGINAL_TITLE;
    });

    document.addEventListener('keydown', function (event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        var ok = store.setCurrent(doc);
        showToast(ok ? '현재 문서를 자동 저장했습니다.' : '저장에 실패했습니다.');
      }
    });
  }

  function onFieldInput(event) {
    var el = event.target;
    if (!el || !el.dataset || !el.dataset.path) return;
    var path = el.dataset.path;
    var value;
    if (el.type === 'checkbox') {
      value = el.checked;
    } else if (el.type === 'number') {
      value = el.value === '' ? 0 : calc.nonNegative(el.value);
    } else {
      value = el.value;
    }
    setPath(doc, path, value);
    if (path === 'tax.mode') updateTaxUI();
    if (path === 'discount.type') updateDiscountUI();
    if (path === 'meta.currency') {
      updateLiveTotals();
    }
    updateAll();
    scheduleSave();
  }

  function onItemInput(event) {
    var el = event.target;
    if (!el || el.dataset.itemIndex === undefined) return;
    var index = Number(el.dataset.itemIndex);
    var field = el.dataset.field;
    var item = doc.items[index];
    if (!item || !field) return;
    if (field === 'qty' || field === 'unitPrice') {
      item[field] = el.value === '' ? 0 : calc.nonNegative(el.value);
    } else {
      item[field] = el.value;
    }
    updateAll();
    scheduleSave();
  }

  function onItemClick(event) {
    var btn = event.target.closest('[data-remove-item]');
    if (!btn) return;
    var index = Number(btn.dataset.removeItem);
    if (doc.items.length <= 1) {
      doc.items[0] = { name: '', spec: '', qty: 1, unitPrice: 0 };
    } else {
      doc.items.splice(index, 1);
    }
    renderItems();
    updateAll();
    scheduleSave();
  }

  function addItem() {
    var max = (cfg.limits && cfg.limits.maxItems) || 50;
    if (doc.items.length >= max) {
      showToast('품목은 최대 ' + max + '개까지 추가할 수 있습니다.');
      return;
    }
    doc.items.push({ name: '', spec: '', qty: 1, unitPrice: 0 });
    renderItems();
    updateAll();
    scheduleSave();
    var inputs = itemsBody.querySelectorAll('[data-field="name"]');
    if (inputs.length) inputs[inputs.length - 1].focus();
  }

  function switchMode(mode) {
    if (mode !== 'invoice' && mode !== 'quote') return;
    if (doc.mode === mode) return;
    doc.mode = mode;
    var prefix = mode === 'invoice' ? 'INV-' : 'Q-';
    var other = mode === 'invoice' ? /^Q-/ : /^INV-/;
    if (!doc.meta.docNo || other.test(doc.meta.docNo)) {
      doc.meta.docNo = doc.meta.docNo ? doc.meta.docNo.replace(other, prefix)
        : prefix + doc.meta.issueDate.replace(/-/g, '');
    }
    if (mode === 'invoice') {
      doc.options.englishWords = true;
      doc.options.koreanWords = false;
    } else {
      doc.options.koreanWords = doc.meta.currency === 'KRW';
      doc.options.englishWords = false;
    }
    syncForm();
    updateAll();
    scheduleSave();
    showToast(mode === 'invoice' ? '영문 인보이스로 전환했습니다.' : '한국어 견적서로 전환했습니다.');
  }

  function switchTab(tab) {
    appEl.dataset.tab = tab === 'preview' ? 'preview' : 'input';
    document.querySelectorAll('.mobile-tabs__btn').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.tab === appEl.dataset.tab);
    });
  }

  /* ---------------- 문서 동작 ---------------- */

  function newDoc() {
    var ok = window.confirm('새 문서를 만들까요?\n현재 문서는 임시저장하지 않으면 사라집니다.');
    if (!ok) return;
    setDoc(model.defaultDoc(doc.mode, model.todayISO()));
    showToast('새 문서를 만들었습니다.');
  }

  function doPrint() {
    switchTab('preview');
    renderPreview();
    document.title = model.displayDocNo(doc) + ' — ' +
      (doc.mode === 'invoice' ? 'Invoice' : '견적서') + ' | QuoteCraft';
    window.print();
    document.title = ORIGINAL_TITLE;
  }

  function exportJson() {
    try {
      var blob = new Blob([store.exportDoc(doc)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = model.safeFileName(doc) + '.json';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
      showToast('JSON 파일로 내보냈습니다.');
    } catch (err) {
      showToast('내보내기에 실패했습니다.');
    }
  }

  function importJsonFile() {
    var file = fileInput.files && fileInput.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var result = store.importDoc(reader.result);
      fileInput.value = '';
      if (!result.ok) {
        showToast(result.error);
        return;
      }
      var ok = window.confirm('현재 문서를 가져온 문서로 바꿀까요?');
      if (!ok) return;
      setDoc(result.doc);
      showToast('문서를 가져왔습니다.');
    };
    reader.onerror = function () {
      fileInput.value = '';
      showToast('파일을 읽지 못했습니다.');
    };
    reader.readAsText(file, 'utf-8');
  }

  function saveProfile() {
    var ok = store.saveProfile(doc.supplier, doc.supplierAccount);
    showToast(ok ? '내 공급자 정보를 이 브라우저에 저장했습니다.' : '저장에 실패했습니다.');
  }

  function loadProfile() {
    var profile = store.loadProfile();
    if (!profile) {
      showToast('저장된 내 정보가 없습니다. 먼저 "내 정보 저장"을 눌러 주세요.');
      return;
    }
    doc.supplier = profile.supplier;
    if (profile.supplierAccount) doc.supplierAccount = profile.supplierAccount;
    syncForm();
    updateAll();
    scheduleSave();
    showToast('저장된 내 정보를 불러왔습니다.');
  }

  /* ---------------- 임시저장 ---------------- */

  function defaultDraftName() {
    var client = doc.client.name.trim() || '고객 미입력';
    return model.displayDocNo(doc) + ' · ' + client;
  }

  function openDraftDialog() {
    if (!doc) return;
    draftNameInput.value = defaultDraftName();
    renderDraftList();
    if (typeof draftDialog.showModal === 'function') {
      if (!draftDialog.open) draftDialog.showModal();
    } else {
      draftDialog.setAttribute('open', '');
    }
  }

  function closeDraftDialog() {
    if (typeof draftDialog.close === 'function' && draftDialog.open) draftDialog.close();
    else draftDialog.removeAttribute('open');
  }

  function confirmDraftSave() {
    var result = store.saveDraft(draftNameInput.value || defaultDraftName(), doc);
    if (!result.ok) {
      showToast('저장 공간이 부족해 임시저장에 실패했습니다.');
      return;
    }
    renderDraftList();
    showToast('"' + result.name + '" 이름으로 저장했습니다.');
  }

  function renderDraftList() {
    var drafts = store.listDrafts();
    if (!drafts.length) {
      draftListEl.innerHTML = '<li class="draft-empty">아직 저장된 문서가 없습니다.</li>';
      return;
    }
    draftListEl.innerHTML = drafts.map(function (draft) {
      var when = draft.savedAt ? new Date(draft.savedAt).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
      return '<li class="draft-item" data-draft-id="' + esc(draft.id) + '">' +
        '<div class="draft-item__main">' +
          '<div class="draft-item__name">' + esc(draft.name) + '</div>' +
          '<div class="draft-item__meta">' + (draft.mode === 'invoice' ? 'Invoice' : '견적서') + ' · ' +
            esc(calc.formatMoney(draft.total, draft.currency)) + ' · ' + esc(when) + '</div>' +
        '</div>' +
        '<div class="draft-item__actions">' +
          '<button type="button" class="btn btn--small" data-draft-load="' + esc(draft.id) + '">불러오기</button>' +
          '<button type="button" class="icon-btn" data-draft-delete="' + esc(draft.id) + '" aria-label="삭제" title="삭제">×</button>' +
        '</div>' +
      '</li>';
    }).join('');
  }

  function onDraftListClick(event) {
    var loadBtn = event.target.closest('[data-draft-load]');
    if (loadBtn) {
      var loaded = store.loadDraft(loadBtn.dataset.draftLoad);
      if (!loaded) {
        showToast('문서를 찾지 못했습니다.');
        return;
      }
      setDoc(loaded);
      closeDraftDialog();
      showToast('저장된 문서를 불러왔습니다.');
      return;
    }
    var deleteBtn = event.target.closest('[data-draft-delete]');
    if (deleteBtn) {
      if (!window.confirm('이 임시저장 문서를 삭제할까요?')) return;
      store.deleteDraft(deleteBtn.dataset.draftDelete);
      renderDraftList();
      showToast('삭제했습니다.');
    }
  }

  /* ---------------- 정적 콘텐츠 ---------------- */

  function renderSampleButtons() {
    samples = C.samples.build();
    var row = $('sample-row');
    row.innerHTML = samples.map(function (sample, index) {
      return '<button type="button" class="sample-chip" data-sample="' + index + '">' +
        '<strong>' + esc(sample.label) + '</strong>' +
        '<small>' + esc(sample.hint) + '</small>' +
      '</button>';
    }).join('');
    row.addEventListener('click', function (event) {
      var btn = event.target.closest('[data-sample]');
      if (!btn) return;
      var sample = samples[Number(btn.dataset.sample)];
      if (!sample) return;
      setDoc(sample.doc);
      switchTab('preview');
      showToast('"' + sample.label + '" 샘플을 불러왔습니다. 자유롭게 수정하세요.');
    });
  }

  function renderUpsell() {
    var upsell = cfg.upsell || {};
    var el = $('upsell');
    if (!upsell.enabled || !upsell.url) {
      el.hidden = true;
      return;
    }
    el.hidden = false;
    el.innerHTML =
      '<p class="upsell__eyebrow">' + esc(upsell.eyebrow || '') + '</p>' +
      '<h2 class="upsell__title">' + esc(upsell.title || '') + '</h2>' +
      '<p class="upsell__body">' + esc(upsell.body || '') + '</p>' +
      '<ul class="upsell__points">' + (upsell.points || []).map(function (point) {
        return '<li>' + esc(point) + '</li>';
      }).join('') + '</ul>' +
      '<div class="upsell__cta-row">' +
        '<a class="upsell__cta" href="' + esc(upsell.couponUrl || upsell.url) + '" target="_blank" rel="noopener">' +
          esc(upsell.ctaLabel || '자세히 보기') + ' <span aria-hidden="true">→</span>' +
        '</a>' +
        '<span class="upsell__price">' + esc(upsell.priceNote || '') + ' ' +
          '<span class="coupon">' + esc(upsell.couponCode || '') + '</span>' +
        '</span>' +
      '</div>' +
      '<p class="hint" style="margin-top:8px">결제는 검로드(Gumroad)에서 처리되며, 이 도구는 계속 무료입니다.</p>';
  }

  function renderProTeaser() {
    var pro = cfg.pro || {};
    var el = $('pro-teaser');
    if (!pro.features || !pro.features.length) {
      el.hidden = true;
      return;
    }
    el.hidden = false;
    el.innerHTML =
      '<div class="pro-teaser__head">' +
        '<span class="pro-badge">' + esc(pro.enabled ? 'Pro' : '준비 중') + '</span>' +
        '<p class="pro-teaser__title">' + esc(pro.label || 'Pro 기능') + '</p>' +
      '</div>' +
      '<ul>' + pro.features.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' +
      '<p class="hint" style="margin:8px 0 0">무료 버전은 지금처럼 모든 문서를 제한 없이 만들 수 있습니다.</p>';
  }

  function showToast(message) {
    clearTimeout(toastTimer);
    toastEl.textContent = message;
    toastEl.hidden = false;
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 3200);
  }

  /* ---------------- 시작 ---------------- */

  function boot() {
    renderSampleButtons();
    renderUpsell();
    renderProTeaser();
    bindEvents();

    var restored = null;
    try { restored = store.getCurrent(); } catch (err) { restored = null; }
    var start = restored || C.samples.build()[0].doc;
    setDoc(start);
    if (!restored) showToast('웹개발 견적서 샘플로 시작합니다. 내용을 수정해 보세요.');
    renderPreview();
  }

  boot();
})();
