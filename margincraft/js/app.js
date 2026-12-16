/* MarginCraft 화면 로직 */
(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }

  var state = {
    mode: 'kr',
    kr: null,
    intl: null,
    krPreset: 'smartstore',
    intlPreset: 'amazonUs'
  };

  var lastResult = null;
  var saveTimer = null;

  /* ---------------- 유틸 ---------------- */
  function segValue(id) {
    var box = $(id);
    var active = box ? box.querySelector('button.is-active') : null;
    if (!active) return 'fixed';
    return active.getAttribute('data-admode') || active.getAttribute('data-costmode') || 'fixed';
  }

  function setSeg(id, attr, value) {
    var box = $(id);
    if (!box) return;
    Array.prototype.forEach.call(box.querySelectorAll('button'), function (btn) {
      var on = btn.getAttribute(attr) === value;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function krw(n, digits) { return MC.fmtKRW(n, digits); }
  function money(n, cur) { return MC.fmtMoney(n, cur); }
  function pct(n, d) { return MC.fmtPct(n, d); }

  /* ---------------- 읽기 / 쓰기 ---------------- */
  function readKR() {
    return {
      salePrice: $('kr-sale').value,
      costPrice: $('kr-cost').value,
      costVatIncluded: $('kr-cost-vat').checked,
      sellerShipping: $('kr-ship').value,
      channelFeePct: $('kr-channel-fee').value,
      paymentFeePct: $('kr-payment-fee').value,
      adMode: segValue('kr-ad-mode'),
      adCost: $('kr-ad').value,
      returnRatePct: $('kr-return-rate').value,
      returnShipping: $('kr-return-ship').value,
      nonResellablePct: $('kr-nonresell').value,
      targetMarginPct: $('kr-target').value
    };
  }

  function readIntl() {
    return {
      currency: $('in-currency').value,
      price: $('in-price').value,
      costMode: segValue('in-cost-mode'),
      fxRate: $('in-fx').value,
      costKRW: $('in-cost-krw').value,
      costFx: $('in-cost-fx').value,
      intlShipping: $('in-ship').value,
      dutyRatePct: $('in-duty').value,
      importVatRatePct: $('in-import-vat').value,
      importVatRefundable: $('in-import-refund').checked,
      referralFeePct: $('in-referral').value,
      fulfillmentFee: $('in-fulfill').value,
      paymentFeePct: $('in-payment-pct').value,
      paymentFixedFee: $('in-payment-fixed').value,
      adMode: segValue('in-ad-mode'),
      adCost: $('in-ad').value,
      returnRatePct: $('in-return-rate').value,
      returnLoss: $('in-return-loss').value,
      targetMarginPct: $('in-target').value
    };
  }

  function setValue(id, v) {
    var el = $(id);
    if (!el) return;
    if (el.type === 'checkbox') el.checked = !!v;
    else el.value = v === null || v === undefined ? '' : v;
  }

  function applyKR(v) {
    if (!v) return;
    setValue('kr-sale', v.salePrice);
    setValue('kr-cost', v.costPrice);
    setValue('kr-cost-vat', v.costVatIncluded !== false);
    setValue('kr-ship', v.sellerShipping);
    setValue('kr-channel-fee', v.channelFeePct);
    setValue('kr-payment-fee', v.paymentFeePct);
    setSeg('kr-ad-mode', 'data-admode', v.adMode === 'percent' ? 'percent' : 'fixed');
    setValue('kr-ad', v.adCost);
    setValue('kr-return-rate', v.returnRatePct);
    setValue('kr-return-ship', v.returnShipping);
    setValue('kr-nonresell', v.nonResellablePct);
    setValue('kr-target', v.targetMarginPct);
    syncAdModeUi('kr');
  }

  function applyIntl(v) {
    if (!v) return;
    setValue('in-currency', v.currency || 'USD');
    setValue('in-price', v.price);
    setSeg('in-cost-mode', 'data-costmode', v.costMode === 'fx' ? 'fx' : 'krw');
    setValue('in-fx', v.fxRate);
    setValue('in-cost-krw', v.costKRW);
    setValue('in-cost-fx', v.costFx);
    setValue('in-ship', v.intlShipping);
    setValue('in-duty', v.dutyRatePct);
    setValue('in-import-vat', v.importVatRatePct);
    setValue('in-import-refund', v.importVatRefundable !== false);
    setValue('in-referral', v.referralFeePct);
    setValue('in-fulfill', v.fulfillmentFee);
    setValue('in-payment-pct', v.paymentFeePct);
    setValue('in-payment-fixed', v.paymentFixedFee);
    setSeg('in-ad-mode', 'data-admode', v.adMode === 'percent' ? 'percent' : 'fixed');
    setValue('in-ad', v.adCost);
    setValue('in-return-rate', v.returnRatePct);
    setValue('in-return-loss', v.returnLoss);
    setValue('in-target', v.targetMarginPct);
    syncCurrencyUi();
    syncAdModeUi('intl');
  }

  /* ---------------- 모드/통화 UI 동기화 ---------------- */
  function syncAdModeUi(which) {
    var mode = segValue(which === 'kr' ? 'kr-ad-mode' : 'in-ad-mode');
    if (which === 'kr') $('kr-ad-suffix').textContent = mode === 'percent' ? '%' : '원';
    else $('in-ad-suffix').textContent = mode === 'percent' ? '%' : MC.CURRENCY_SYMBOL[$('in-currency').value] || '';
  }

  function syncCurrencyUi() {
    var cur = $('in-currency').value;
    var sym = MC.CURRENCY_SYMBOL[cur] || '';
    $('in-fx-cur').textContent = cur;
    $('in-price-cur').textContent = sym;
    $('in-cost-fx-cur').textContent = sym;
    $('in-ship-cur2').textContent = sym;
    $('in-fulfill-cur').textContent = sym;
    $('in-payment-fixed-cur').textContent = sym;
    $('in-return-loss-cur').textContent = sym;
    syncAdModeUi('intl');
  }

  function syncCostModeUi() {
    var mode = segValue('in-cost-mode');
    $('in-cost-krw-field').hidden = mode === 'fx';
    $('in-cost-fx-field').hidden = mode !== 'fx';
  }

  function setMode(mode) {
    state.mode = mode === 'intl' ? 'intl' : 'kr';
    $('form-kr').hidden = state.mode !== 'kr';
    $('form-intl').hidden = state.mode !== 'intl';
    Array.prototype.forEach.call(document.querySelectorAll('.mc-mode__btn'), function (btn) {
      var on = btn.getAttribute('data-mode') === state.mode;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    update();
  }

  /* ---------------- 프리셋 ---------------- */
  function buildPresets() {
    var krBox = $('kr-presets');
    Object.keys(MC_PRESETS.KR).forEach(function (key) {
      var preset = MC_PRESETS.KR[key];
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-btn';
      btn.textContent = preset.label;
      btn.setAttribute('data-preset', key);
      btn.setAttribute('aria-pressed', 'false');
      krBox.appendChild(btn);
    });
    krBox.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-preset]');
      if (!btn) return;
      var key = btn.getAttribute('data-preset');
      applyKrPreset(key);
    });

    var inBox = $('in-presets');
    Object.keys(MC_PRESETS.INTL).forEach(function (key) {
      var preset = MC_PRESETS.INTL[key];
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-btn';
      btn.textContent = preset.label;
      btn.setAttribute('data-preset', key);
      btn.setAttribute('aria-pressed', 'false');
      inBox.appendChild(btn);
    });
    inBox.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-preset]');
      if (!btn) return;
      applyIntlPreset(btn.getAttribute('data-preset'));
    });
  }

  function markPreset(boxId, key) {
    Array.prototype.forEach.call($(boxId).querySelectorAll('button'), function (btn) {
      var on = btn.getAttribute('data-preset') === key;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function applyKrPreset(key) {
    var preset = MC_PRESETS.KR[key];
    if (!preset) return;
    state.krPreset = key;
    setValue('kr-channel-fee', preset.values.channelFeePct);
    setValue('kr-payment-fee', preset.values.paymentFeePct);
    var note = $('kr-preset-note');
    note.textContent = preset.label + ' · ' + preset.note;
    note.hidden = false;
    markPreset('kr-presets', key);
    update();
  }

  function applyIntlPreset(key) {
    var preset = MC_PRESETS.INTL[key];
    if (!preset) return;
    state.intlPreset = key;
    var v = preset.values;
    if (v.currency) { setValue('in-currency', v.currency); syncCurrencyUi(); }
    if (v.referralFeePct !== undefined) setValue('in-referral', v.referralFeePct);
    if (v.fulfillmentFee !== undefined) setValue('in-fulfill', v.fulfillmentFee);
    if (v.paymentFeePct !== undefined) setValue('in-payment-pct', v.paymentFeePct);
    if (v.paymentFixedFee !== undefined) setValue('in-payment-fixed', v.paymentFixedFee);
    if (v.dutyRatePct !== undefined) setValue('in-duty', v.dutyRatePct);
    if (v.importVatRatePct !== undefined) setValue('in-import-vat', v.importVatRatePct);
    if (v.importVatRefundable !== undefined) setValue('in-import-refund', v.importVatRefundable);
    var note = $('in-preset-note');
    note.textContent = preset.label + ' · ' + preset.note;
    note.hidden = false;
    markPreset('in-presets', key);
    update();
  }

  /* ---------------- 렌더링 ---------------- */
  function updateMobileBar(profitText, marginText, isLoss) {
    var bar = $('mobile-bar');
    if (!bar) return;
    $('bar-profit').textContent = profitText;
    $('bar-margin').textContent = marginText;
    bar.classList.toggle('is-loss', !!isLoss);
  }

  function renderWarnings(list) {
    var box = $('warnings');
    box.innerHTML = '';
    (list || []).forEach(function (w) {
      var div = document.createElement('div');
      div.className = 'mc-warn mc-warn--' + (w.level || 'info');
      var strong = document.createElement('strong');
      strong.textContent = w.level === 'danger' ? '주의' : w.level === 'warn' ? '확인' : '안내';
      div.appendChild(strong);
      div.appendChild(document.createTextNode(w.text));
      box.appendChild(div);
    });
  }

  function row(label, value, opts) {
    opts = opts || {};
    var tr = document.createElement('tr');
    if (opts.cls) tr.className = opts.cls;
    var th = document.createElement('th');
    th.scope = 'row';
    th.textContent = label;
    if (opts.sub) th.style.fontWeight = '400';
    var td = document.createElement('td');
    td.className = 'num' + (opts.neg ? ' neg' : '');
    td.textContent = value;
    tr.appendChild(th);
    tr.appendChild(td);
    return tr;
  }

  function deriveItem(label, value, note) {
    var div = document.createElement('div');
    div.className = 'mc-derive__item';
    var l = document.createElement('p');
    l.className = 'mc-derive__label';
    l.textContent = label;
    var v = document.createElement('p');
    v.className = 'mc-derive__value';
    v.textContent = value;
    div.appendChild(l);
    div.appendChild(v);
    if (note) {
      var n = document.createElement('p');
      n.className = 'mc-derive__note';
      n.textContent = note;
      div.appendChild(n);
    }
    return div;
  }

  function renderKR(r) {
    var card = $('kpi-card');
    card.classList.toggle('is-loss', r.profit < 0);
    $('kpi-label').textContent = '개당 순이익 (부가세 제외, 세전)';
    $('kpi-profit').textContent = krw(r.profit);
    $('kpi-profit-sub').textContent = '반품 ' + pct(r.inputs.returnRatePct, 1) + ' 반영 시 ' + krw(r.expectedProfit) + ' · 마진 ' + pct(r.expectedMarginPct, 1);
    $('kpi-margin').textContent = pct(r.marginPct, 1);
    $('kpi-bep').textContent = r.bepPrice === null ? '계산 불가' : krw(r.bepPrice);
    updateMobileBar(krw(r.profit), pct(r.marginPct, 1), r.profit < 0);

    var body = $('breakdown-body');
    body.innerHTML = '';
    body.appendChild(row('매출 (공급가액)', krw(r.supplyRevenue), { cls: 'is-total' }));
    body.appendChild(row('− 채널·결제 수수료', '−' + krw(r.feeBase), { neg: true }));
    body.appendChild(row('  (판매가 기준 ' + pct(r.inputs.channelFeePct + r.inputs.paymentFeePct, 2) + ')', '−' + krw(r.feeGross), { cls: 'is-sub', sub: true }));
    body.appendChild(row('− 광고비', '−' + krw(r.adBase), { neg: true }));
    body.appendChild(row('− 매입 원가', '−' + krw(r.costBase), { neg: true }));
    body.appendChild(row('− 셀러 배송비', '−' + krw(r.shippingBase), { neg: true }));
    body.appendChild(row('= 개당 순이익', krw(r.profit), { cls: 'is-total' }));
    body.appendChild(row('부가세 납부액 (참고)', krw(r.vatPayable), { cls: 'is-sub', sub: true }));
    $('breakdown-note').textContent = 'VAT 제외 기준';

    var d = $('derive');
    d.innerHTML = '';
    d.appendChild(deriveItem('목표 마진 ' + pct(r.inputs.targetMarginPct, 1) + ' 판매가', r.targetPrice === null ? '계산 불가' : krw(r.targetPrice), '부가세 포함 가격'));
    d.appendChild(deriveItem('반품 반영 기대이익', krw(r.expectedProfit), '반품률 ' + pct(r.inputs.returnRatePct, 1) + ' · 마진 ' + pct(r.expectedMarginPct, 1)));
    d.appendChild(deriveItem('손익분기 ROAS', r.bepRoas === null ? '계산 불가' : r.bepRoas.toFixed(1) + '배', r.currentRoas === null ? '광고 허용 한도까지' : '현재 ' + r.currentRoas.toFixed(1) + '배'));
    d.appendChild(deriveItem('채널 정산 예정액', krw(r.settlement), '수수료 차감 후 입금액'));
    d.appendChild(deriveItem('반품 1건 손실', krw(r.returnLoss), '회수 배송비 + 재판매 불가'));
    d.appendChild(deriveItem('반품 반영 손익분기', r.bepReturnPrice === null ? '계산 불가' : krw(r.bepReturnPrice), '이 가격 아래는 손실'));

    $('basis-note').textContent = '판매가에 부가세 10% 포함 · 수수료는 판매가 기준 · 매입가는 ' +
      (r.inputs.costVatIncluded ? '부가세 포함' : '부가세 별도') + ' · 광고비는 ' +
      (r.inputs.adMode === 'percent' ? '매출의 ' + pct(r.inputs.adCost, 1) : '건당 ' + krw(r.inputs.adCost));

    renderWarnings(r.warnings);
  }

  function renderIntl(r) {
    var cur = r.currency;
    var card = $('kpi-card');
    card.classList.toggle('is-loss', r.profit < 0);
    $('kpi-label').textContent = '개당 순이익 (세전)';
    var val = $('kpi-profit');
    val.innerHTML = '';
    val.appendChild(document.createTextNode(money(r.profit, cur)));
    var small = document.createElement('small');
    small.textContent = '≈ ' + krw(r.profitKRW);
    val.appendChild(small);
    $('kpi-profit-sub').textContent = '반품 반영 시 ' + money(r.expectedProfit, cur) + ' (≈ ' + krw(r.expectedProfitKRW) + ') · 마진 ' + pct(r.expectedMarginPct, 1);
    $('kpi-margin').textContent = pct(r.marginPct, 1);
    $('kpi-bep').textContent = r.bepPrice === null ? '계산 불가' : money(r.bepPrice, cur);
    updateMobileBar(money(r.profit, cur), pct(r.marginPct, 1), r.profit < 0);

    var body = $('breakdown-body');
    body.innerHTML = '';
    body.appendChild(row('판매가', money(r.inputs.price, cur), { cls: 'is-total' }));
    body.appendChild(row('− 플랫폼 수수료', '−' + money(r.referralFee, cur), { neg: true }));
    body.appendChild(row('− 결제 수수료', '−' + money(r.paymentFee, cur), { neg: true }));
    body.appendChild(row('− 풀필먼트·출고', '−' + money(r.fulfillmentFee, cur), { neg: true }));
    body.appendChild(row('− 광고비', '−' + money(r.adCost, cur), { neg: true }));
    body.appendChild(row('− 랜디드코스트', '−' + money(r.landedCost, cur), { neg: true }));
    body.appendChild(row('  (관세 ' + money(r.duty, cur) + ' · 수입부가세 ' + money(r.importVat, cur) + ')', r.inputs.importVatRefundable ? '환급 가정' : '원가 반영', { cls: 'is-sub', sub: true }));
    body.appendChild(row('= 개당 순이익', money(r.profit, cur), { cls: 'is-total' }));
    $('breakdown-note').textContent = cur + ' 기준';

    var d = $('derive');
    d.innerHTML = '';
    d.appendChild(deriveItem('목표 마진 ' + pct(r.inputs.targetMarginPct, 1) + ' 판매가', r.targetPrice === null ? '계산 불가' : money(r.targetPrice, cur), '반품 제외 기준'));
    d.appendChild(deriveItem('반품 반영 기대이익', money(r.expectedProfit, cur), '≈ ' + krw(r.expectedProfitKRW)));
    d.appendChild(deriveItem('손익분기 ROAS', r.bepRoas === null ? '계산 불가' : r.bepRoas.toFixed(1) + '배', '광고 허용 한도'));
    d.appendChild(deriveItem('랜디드코스트', money(r.landedCost, cur), '≈ ' + krw(r.landedCostKRW)));
    d.appendChild(deriveItem('원화 환산 순이익', krw(r.profitKRW), '환율 ' + MC.fmtNum(r.fxRate) + '원'));
    d.appendChild(deriveItem('반품 반영 손익분기', r.bepReturnPrice === null ? '계산 불가' : money(r.bepReturnPrice, cur), '이 가격 아래는 손실'));

    $('basis-note').textContent = '환율 ' + MC.fmtNum(r.fxRate) + '원/' + cur + ' · 관세 ' + pct(r.inputs.dutyRatePct, 1) +
      ' · 수입 부가세 ' + pct(r.inputs.importVatRatePct, 1) + (r.inputs.importVatRefundable ? ' (환급 가정)' : ' (원가 반영)') +
      ' · 광고비는 ' + (r.inputs.adMode === 'percent' ? '매출의 ' + pct(r.inputs.adCost, 1) : '건당 ' + money(r.inputs.adCost, cur));

    renderWarnings(r.warnings);
  }

  /* ---------------- 인쇄 리포트 ---------------- */
  function buildReport(r) {
    var now = new Date();
    var stamp = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) + ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes());
    var isKr = r.mode === 'kr';
    var meta = $('rp-meta');
    meta.textContent = '생성 ' + stamp + ' · ' + (isKr ? '국내 모드' : '해외 모드 (' + r.currency + ')') + ' · 입력값은 브라우저에서만 계산되었습니다.';

    var kpi = $('rp-kpi');
    kpi.innerHTML = '';
    var items = isKr
      ? [
        ['개당 순이익', krw(r.profit)],
        ['마진율', pct(r.marginPct, 1)],
        ['손익분기 판매가', r.bepPrice === null ? '—' : krw(r.bepPrice)],
        ['목표 마진 판매가', r.targetPrice === null ? '—' : krw(r.targetPrice)]
      ]
      : [
        ['개당 순이익', money(r.profit, r.currency) + ' (≈' + krw(r.profitKRW) + ')'],
        ['마진율', pct(r.marginPct, 1)],
        ['손익분기 판매가', r.bepPrice === null ? '—' : money(r.bepPrice, r.currency)],
        ['목표 마진 판매가', r.targetPrice === null ? '—' : money(r.targetPrice, r.currency)]
      ];
    items.forEach(function (it) {
      var div = document.createElement('div');
      var b = document.createElement('b');
      b.textContent = it[1];
      var s = document.createElement('span');
      s.textContent = it[0];
      div.appendChild(b);
      div.appendChild(s);
      kpi.appendChild(div);
    });

    var inputsBody = $('rp-inputs').querySelector('tbody');
    inputsBody.innerHTML = '';
    var resultsBody = $('rp-results').querySelector('tbody');
    resultsBody.innerHTML = '';
    var add = function (tbody, label, value) {
      var tr = document.createElement('tr');
      var th = document.createElement('th');
      th.textContent = label;
      th.style.textAlign = 'left';
      var td = document.createElement('td');
      td.className = 'num';
      td.textContent = value;
      tr.appendChild(th);
      tr.appendChild(td);
      tbody.appendChild(tr);
    };

    if (isKr) {
      add(inputsBody, '판매가 (부가세 포함)', krw(r.inputs.salePrice));
      add(inputsBody, '매입가', krw(r.inputs.costPrice) + (r.inputs.costVatIncluded ? ' (부가세 포함)' : ' (부가세 별도)'));
      add(inputsBody, '셀러 부담 배송비', krw(r.inputs.sellerShipping));
      add(inputsBody, '채널·결제 수수료율', pct(r.inputs.channelFeePct, 2) + ' + ' + pct(r.inputs.paymentFeePct, 2));
      add(inputsBody, '광고비', r.inputs.adMode === 'percent' ? '매출의 ' + pct(r.inputs.adCost, 1) : krw(r.inputs.adCost) + ' / 건');
      add(inputsBody, '반품률 / 회수 배송비 / 재판매 불가', pct(r.inputs.returnRatePct, 1) + ' / ' + krw(r.inputs.returnShipping) + ' / ' + pct(r.inputs.nonResellablePct, 0));
      add(inputsBody, '목표 마진율', pct(r.inputs.targetMarginPct, 1));

      add(resultsBody, '매출 공급가액', krw(r.supplyRevenue));
      add(resultsBody, '채널·결제 수수료 (부가세 제외)', '−' + krw(r.feeBase));
      add(resultsBody, '광고비 (부가세 제외)', '−' + krw(r.adBase));
      add(resultsBody, '매입 원가 (공급가액)', '−' + krw(r.costBase));
      add(resultsBody, '셀러 배송비 (부가세 제외)', '−' + krw(r.shippingBase));
      add(resultsBody, '개당 순이익', krw(r.profit));
      add(resultsBody, '마진율', pct(r.marginPct, 1));
      add(resultsBody, '부가세 납부액 (매출세액 − 매입세액)', krw(r.vatPayable));
      add(resultsBody, '채널 정산 예정액', krw(r.settlement));
      add(resultsBody, '반품 1건 손실', krw(r.returnLoss));
      add(resultsBody, '반품 반영 기대이익', krw(r.expectedProfit) + ' (' + pct(r.expectedMarginPct, 1) + ')');
      add(resultsBody, '손익분기 판매가 / 반품 반영', (r.bepPrice === null ? '—' : krw(r.bepPrice)) + ' / ' + (r.bepReturnPrice === null ? '—' : krw(r.bepReturnPrice)));
      add(resultsBody, '목표 마진 판매가', r.targetPrice === null ? '—' : krw(r.targetPrice));
      add(resultsBody, '손익분기 ROAS', r.bepRoas === null ? '—' : r.bepRoas.toFixed(1) + '배');
    } else {
      var cur = r.currency;
      add(inputsBody, '판매가', money(r.inputs.price, cur));
      add(inputsBody, '매입 원가', r.inputs.costMode === 'fx' ? money(r.inputs.costFx, cur) : krw(r.inputs.costKRW) + ' ÷ ' + MC.fmtNum(r.fxRate) + '원');
      add(inputsBody, '국제 배송비', money(r.inputs.intlShipping, cur));
      add(inputsBody, '관세율 / 수입 부가세율', pct(r.inputs.dutyRatePct, 1) + ' / ' + pct(r.inputs.importVatRatePct, 1) + (r.inputs.importVatRefundable ? ' (환급)' : ' (원가 반영)'));
      add(inputsBody, '플랫폼 / 결제 수수료', pct(r.inputs.referralFeePct, 2) + ' / ' + pct(r.inputs.paymentFeePct, 2) + ' + ' + money(r.inputs.paymentFixedFee, cur));
      add(inputsBody, '풀필먼트·출고비', money(r.inputs.fulfillmentFee, cur));
      add(inputsBody, '광고비', r.inputs.adMode === 'percent' ? '매출의 ' + pct(r.inputs.adCost, 1) : money(r.inputs.adCost, cur) + ' / 건');
      add(inputsBody, '반품률 / 반품 1건 손실', pct(r.inputs.returnRatePct, 1) + ' / ' + money(r.inputs.returnLoss, cur));
      add(inputsBody, '목표 마진율', pct(r.inputs.targetMarginPct, 1));

      add(resultsBody, '랜디드코스트', money(r.landedCost, cur) + ' (≈' + krw(r.landedCostKRW) + ')');
      add(resultsBody, '  관세', money(r.duty, cur));
      add(resultsBody, '  수입 부가세', money(r.importVat, cur));
      add(resultsBody, '플랫폼 수수료', '−' + money(r.referralFee, cur));
      add(resultsBody, '결제 수수료', '−' + money(r.paymentFee, cur));
      add(resultsBody, '풀필먼트·출고비', '−' + money(r.fulfillmentFee, cur));
      add(resultsBody, '광고비', '−' + money(r.adCost, cur));
      add(resultsBody, '개당 순이익', money(r.profit, cur) + ' (≈' + krw(r.profitKRW) + ')');
      add(resultsBody, '마진율', pct(r.marginPct, 1));
      add(resultsBody, '반품 반영 기대이익', money(r.expectedProfit, cur) + ' (' + pct(r.expectedMarginPct, 1) + ')');
      add(resultsBody, '손익분기 판매가 / 반품 반영', (r.bepPrice === null ? '—' : money(r.bepPrice, cur)) + ' / ' + (r.bepReturnPrice === null ? '—' : money(r.bepReturnPrice, cur)));
      add(resultsBody, '목표 마진 판매가', r.targetPrice === null ? '—' : money(r.targetPrice, cur));
      add(resultsBody, '손익분기 ROAS', r.bepRoas === null ? '—' : r.bepRoas.toFixed(1) + '배');
    }

    $('rp-note').textContent = '계산 기준: ' + $('basis-note').textContent + '. 부가세·관세·수수료율은 실제 정산서와 다를 수 있으므로 의사결정 참고용으로 사용하세요.';
  }

  function pad(n) { return String(n).length < 2 ? '0' + n : String(n); }

  /* ---------------- 계산/저장 ---------------- */
  function update(skipSave) {
    var r = state.mode === 'kr' ? MC.calcKR(readKR()) : MC.calcIntl(readIntl());
    lastResult = r;
    if (state.mode === 'kr') renderKR(r); else renderIntl(r);
    buildReport(r);
    if (!skipSave) scheduleSave();
  }

  function scheduleSave() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(persist, 350);
  }

  function persist() {
    var ok = MC_STORE.save({
      mode: state.mode,
      kr: readKR(),
      intl: readIntl(),
      krPreset: state.krPreset,
      intlPreset: state.intlPreset
    });
    var now = new Date();
    $('save-flag').textContent = ok ? '자동 저장 ' + pad(now.getHours()) + ':' + pad(now.getMinutes()) : '저장 불가(시크릿 모드)';
  }

  /* ---------------- CSV ---------------- */
  function downloadCSV() {
    if (!lastResult) return;
    var r = lastResult;
    var rows = [];
    var isKr = r.mode === 'kr';
    rows.push(['MarginCraft 마진 계산 결과']);
    rows.push(['생성일시', new Date().toISOString()]);
    rows.push(['모드', isKr ? '국내(부가세 10%)' : '해외 ' + r.currency]);
    rows.push([]);
    rows.push(['구분', '항목', '값']);

    function push(section, label, value) { rows.push([section, label, value]); }
    if (isKr) {
      push('입력', '판매가(부가세 포함)', r.inputs.salePrice);
      push('입력', '매입가', r.inputs.costPrice);
      push('입력', '매입가 부가세 포함', r.inputs.costVatIncluded ? 'Y' : 'N');
      push('입력', '셀러 배송비', r.inputs.shippingGross);
      push('입력', '채널 수수료율(%)', r.inputs.channelFeePct);
      push('입력', '결제 수수료율(%)', r.inputs.paymentFeePct);
      push('입력', '광고비(' + (r.inputs.adMode === 'percent' ? '%' : '원/건') + ')', r.inputs.adCost);
      push('입력', '반품률(%)', r.inputs.returnRatePct);
      push('입력', '반품 회수 배송비', r.inputs.returnShipping);
      push('입력', '재판매 불가율(%)', r.inputs.nonResellablePct);
      push('입력', '목표 마진율(%)', r.inputs.targetMarginPct);
      push('결과', '매출 공급가액', r.supplyRevenue);
      push('결과', '수수료(부가세 제외)', r.feeBase);
      push('결과', '광고비(부가세 제외)', r.adBase);
      push('결과', '원가(공급가액)', r.costBase);
      push('결과', '배송비(부가세 제외)', r.shippingBase);
      push('결과', '개당 순이익', r.profit);
      push('결과', '마진율(%)', r.marginPct);
      push('결과', '부가세 납부액', r.vatPayable);
      push('결과', '채널 정산 예정액', r.settlement);
      push('결과', '반품 1건 손실', r.returnLoss);
      push('결과', '반품 반영 기대이익', r.expectedProfit);
      push('결과', '손익분기 판매가', r.bepPrice === null ? '' : r.bepPrice);
      push('결과', '손익분기 판매가(반품 반영)', r.bepReturnPrice === null ? '' : r.bepReturnPrice);
      push('결과', '목표 마진 판매가', r.targetPrice === null ? '' : r.targetPrice);
      push('결과', '손익분기 ROAS(배)', r.bepRoas === null ? '' : r.bepRoas);
    } else {
      push('입력', '통화', r.currency);
      push('입력', '판매가', r.inputs.price);
      push('입력', '원가 방식', r.inputs.costMode === 'fx' ? '외화' : '원화');
      push('입력', '매입 원가(원)', r.inputs.costKRW);
      push('입력', '매입 원가(외화)', r.inputs.costFx);
      push('입력', '환율(원/' + r.currency + ')', r.fxRate);
      push('입력', '국제 배송비', r.inputs.intlShipping);
      push('입력', '관세율(%)', r.inputs.dutyRatePct);
      push('입력', '수입 부가세율(%)', r.inputs.importVatRatePct);
      push('입력', '수입 부가세 환급', r.inputs.importVatRefundable ? 'Y' : 'N');
      push('입력', '플랫폼 수수료율(%)', r.inputs.referralFeePct);
      push('입력', '결제 수수료율(%)', r.inputs.paymentFeePct);
      push('입력', '결제 고정 수수료', r.inputs.paymentFixedFee);
      push('입력', '풀필먼트비', r.inputs.fulfillmentFee);
      push('입력', '광고비(' + (r.inputs.adMode === 'percent' ? '%' : r.currency + '/건') + ')', r.inputs.adCost);
      push('입력', '반품률(%)', r.inputs.returnRatePct);
      push('입력', '반품 1건 손실', r.inputs.returnLoss);
      push('입력', '목표 마진율(%)', r.inputs.targetMarginPct);
      push('결과', '상품 원가(외화)', r.goodsCost);
      push('결과', '관세', r.duty);
      push('결과', '수입 부가세', r.importVat);
      push('결과', '랜디드코스트', r.landedCost);
      push('결과', '랜디드코스트(원)', r.landedCostKRW);
      push('결과', '플랫폼 수수료', r.referralFee);
      push('결과', '결제 수수료', r.paymentFee);
      push('결과', '광고비', r.adCost);
      push('결과', '개당 순이익(외화)', r.profit);
      push('결과', '개당 순이익(원)', r.profitKRW);
      push('결과', '마진율(%)', r.marginPct);
      push('결과', '반품 반영 기대이익', r.expectedProfit);
      push('결과', '손익분기 판매가', r.bepPrice === null ? '' : r.bepPrice);
      push('결과', '목표 마진 판매가', r.targetPrice === null ? '' : r.targetPrice);
      push('결과', '손익분기 ROAS(배)', r.bepRoas === null ? '' : r.bepRoas);
    }

    var csv = '\uFEFF' + MC.toCSV(rows);
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    var d = new Date();
    a.href = url;
    a.download = 'margincraft-' + (r.mode === 'kr' ? 'kr' : r.currency.toLowerCase()) + '-' +
      d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes()) + '.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  /* ---------------- 인쇄 ---------------- */
  function doPrint() {
    if (lastResult) buildReport(lastResult);
    document.body.classList.add('is-printing');
    setTimeout(function () {
      window.print();
    }, 60);
  }

  /* ---------------- 초기화 ---------------- */
  function resetAll() {
    MC_STORE.clear();
    applyKR(MC_PRESETS.SAMPLE_KR);
    applyIntl(MC_PRESETS.SAMPLE_INTL);
    applyKrPreset('smartstore');
    applyIntlPreset('amazonUs');
    state.mode = 'kr';
    setMode('kr');
    $('save-flag').textContent = '입력을 초기화했습니다';
  }

  function bind() {
    Array.prototype.forEach.call(document.querySelectorAll('.mc-mode__btn'), function (btn) {
      btn.addEventListener('click', function () { setMode(btn.getAttribute('data-mode')); });
    });

    ['kr', 'in'].forEach(function (prefix) {
      var box = $(prefix + '-ad-mode');
      box.addEventListener('click', function (e) {
        var btn = e.target.closest('button[data-admode]');
        if (!btn) return;
        setSeg(prefix + '-ad-mode', 'data-admode', btn.getAttribute('data-admode'));
        syncAdModeUi(prefix === 'kr' ? 'kr' : 'intl');
        update();
      });
    });

    $('in-cost-mode').addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-costmode]');
      if (!btn) return;
      setSeg('in-cost-mode', 'data-costmode', btn.getAttribute('data-costmode'));
      syncCostModeUi();
      update();
    });

    $('in-currency').addEventListener('change', function () {
      var cur = $('in-currency').value;
      setValue('in-fx', MC.DEFAULT_FX[cur] || 1450);
      syncCurrencyUi();
      update();
    });

    var formIds = ['kr-sale', 'kr-cost', 'kr-cost-vat', 'kr-ship', 'kr-channel-fee', 'kr-payment-fee', 'kr-ad',
      'kr-return-rate', 'kr-return-ship', 'kr-nonresell', 'kr-target',
      'in-price', 'in-fx', 'in-cost-krw', 'in-cost-fx', 'in-ship', 'in-duty', 'in-import-vat', 'in-import-refund',
      'in-referral', 'in-fulfill', 'in-payment-pct', 'in-payment-fixed', 'in-ad', 'in-return-rate', 'in-return-loss', 'in-target'];
    formIds.forEach(function (id) {
      var el = $(id);
      if (!el) return;
      el.addEventListener('input', function () { update(); });
      el.addEventListener('change', function () { update(); });
    });

    $('btn-sample').addEventListener('click', function () {
      if (state.mode === 'kr') applyKR(MC_PRESETS.SAMPLE_KR);
      else applyIntl(MC_PRESETS.SAMPLE_INTL);
      update();
    });
    $('btn-reset').addEventListener('click', resetAll);
    $('btn-csv').addEventListener('click', downloadCSV);
    $('btn-print').addEventListener('click', doPrint);
    $('btn-print2').addEventListener('click', doPrint);
    window.addEventListener('afterprint', function () { document.body.classList.remove('is-printing'); });
  }

  function init() {
    buildPresets();
    bind();
    syncCurrencyUi();
    syncCostModeUi();

    var saved = MC_STORE.load();
    if (saved) {
      applyKR(saved.kr || MC_PRESETS.SAMPLE_KR);
      applyIntl(saved.intl || MC_PRESETS.SAMPLE_INTL);
      state.krPreset = saved.krPreset || 'smartstore';
      state.intlPreset = saved.intlPreset || 'amazonUs';
      $('save-flag').textContent = '이전 입력을 불러왔습니다';
    } else {
      applyKR(MC_PRESETS.SAMPLE_KR);
      applyIntl(MC_PRESETS.SAMPLE_INTL);
    }
    markPreset('kr-presets', state.krPreset);
    markPreset('in-presets', state.intlPreset);
    var krPreset = MC_PRESETS.KR[state.krPreset];
    if (krPreset) { $('kr-preset-note').textContent = krPreset.label + ' · ' + krPreset.note; $('kr-preset-note').hidden = false; }
    var inPreset = MC_PRESETS.INTL[state.intlPreset];
    if (inPreset) { $('in-preset-note').textContent = inPreset.label + ' · ' + inPreset.note; $('in-preset-note').hidden = false; }

    setMode(saved && saved.mode === 'intl' ? 'intl' : 'kr');
    update(true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.MC_APP = {
    getState: function () { return state; },
    getResult: function () { return lastResult; },
    setMode: setMode,
    update: function () { update(true); }
  };
})();
