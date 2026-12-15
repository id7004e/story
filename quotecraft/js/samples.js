/* QuoteCraft — 원클릭 샘플 문서 3종 */
(function (global) {
  'use strict';

  function build(today) {
    var calc = global.QC.calc;
    var base = today || global.QC.model.todayISO();

    var webQuote = global.QC.model.normalizeDoc({
      mode: 'quote',
      meta: {
        docNo: 'Q-' + base.replace(/-/g, '') + '-01',
        issueDate: base,
        dueDate: calc.addDaysISO(base, 30),
        currency: 'KRW'
      },
      supplier: {
        name: '스튜디오 하늘',
        bizNo: '214-88-01234',
        ceo: '김하늘',
        address: '서울시 마포구 양화로 45, 3층',
        contact: '010-2345-6789',
        email: 'hello@studiohaneul.kr'
      },
      supplierAccount: '국민은행 123-456-789012 (예금주: 김하늘)',
      client: {
        name: '주식회사 모닝브루',
        bizNo: '123-45-67890',
        ceo: '박준영',
        address: '서울시 성동구 성수이로 12, 5층',
        contact: '02-1234-5678',
        email: 'project@morningbrew.co.kr'
      },
      items: [
        { name: '브랜드 웹사이트 기획 및 설계', spec: 'IA · 와이어프레임 · 시안 2종', qty: 1, unitPrice: 2500000 },
        { name: '프론트엔드 개발 (React)', spec: '반응형 · 8페이지', qty: 1, unitPrice: 4800000 },
        { name: '콘텐츠 등록 및 QA', spec: '페이지당', qty: 8, unitPrice: 120000 },
        { name: '런칭 후 1개월 유지보수', spec: '월 단위', qty: 1, unitPrice: 500000 }
      ],
      tax: { mode: 'exclusive', rate: 10 },
      discount: { type: 'none', value: 0 },
      payment: { method: 'bank', details: '계약금 30% / 중도금 40% / 잔금 30%' },
      options: { koreanWords: true, englishWords: false, brandFooter: true },
      notes: '· 견적 금액은 부가세 별도입니다.\n· 유효기간 내 계약 시 금액이 확정됩니다.\n· 일정은 계약 후 8주를 기준으로 합니다.'
    });

    var designInvoice = global.QC.model.normalizeDoc({
      mode: 'invoice',
      meta: {
        docNo: 'INV-' + base.replace(/-/g, '') + '-07',
        issueDate: base,
        dueDate: calc.addDaysISO(base, 14),
        currency: 'USD'
      },
      supplier: {
        name: 'Mono Studio',
        bizNo: '214-88-01234',
        ceo: 'Haneul Kim',
        address: '45 Yanghwa-ro, Mapo-gu, Seoul 04037, Korea',
        contact: '+82 10 2345 6789',
        email: 'billing@monostudio.kr'
      },
      supplierAccount: 'Wise — billing@monostudio.kr',
      client: {
        name: 'Northwind Coffee Co.',
        bizNo: '',
        ceo: 'Sarah Whitfield',
        address: '1200 NW Marshall St, Portland, OR 97209, USA',
        contact: '+1 503 555 0142',
        email: 'ap@northwindcoffee.com'
      },
      items: [
        { name: 'Brand identity design', spec: 'Logo, palette, typography guide', qty: 1, unitPrice: 2400 },
        { name: 'Packaging design', spec: '3 SKUs', qty: 3, unitPrice: 450 },
        { name: 'Webflow landing page', spec: 'Design + build, 1 page', qty: 1, unitPrice: 1800 }
      ],
      tax: { mode: 'none', rate: 0 },
      discount: { type: 'percent', value: 10 },
      payment: { method: 'wise', details: 'Wise: billing@monostudio.kr\nAccount holder: Haneul Kim' },
      options: { koreanWords: false, englishWords: true, brandFooter: true },
      notes: 'Payment due within 14 days. Please include the invoice number in the transfer reference.'
    });

    var coachingQuote = global.QC.model.normalizeDoc({
      mode: 'quote',
      meta: {
        docNo: 'Q-' + base.replace(/-/g, '') + '-02',
        issueDate: base,
        dueDate: calc.addDaysISO(base, 21),
        currency: 'KRW'
      },
      supplier: {
        name: '리드업 커리어랩',
        bizNo: '312-45-67890',
        ceo: '이서준',
        address: '서울시 강남구 테헤란로 88, 7층',
        contact: '010-8765-4321',
        email: 'coach@leadup.kr'
      },
      supplierAccount: '신한은행 110-123-456789 (예금주: 이서준)',
      client: {
        name: '최민지',
        bizNo: '',
        ceo: '',
        address: '서울시 송파구 올림픽로 300',
        contact: '010-5555-1234',
        email: 'minji.choi@example.com'
      },
      items: [
        { name: '1:1 커리어 코칭', spec: '회당 60분', qty: 4, unitPrice: 150000 },
        { name: '이력서 · 포트폴리오 클리닉', spec: '회당 90분', qty: 2, unitPrice: 180000 },
        { name: '모의 면접 및 피드백', spec: '1회 60분', qty: 1, unitPrice: 220000 }
      ],
      tax: { mode: 'inclusive', rate: 10 },
      discount: { type: 'none', value: 0 },
      payment: { method: 'bank', details: '1회차 진행 전 전액 입금' },
      options: { koreanWords: true, englishWords: false, brandFooter: true },
      notes: '· 표시 금액은 부가세 포함 금액입니다.\n· 일정 변경은 24시간 전까지 가능합니다.'
    });

    return [
      { id: 'web-quote', label: '웹개발 견적서', hint: '프리랜서 · 부가세 별도', doc: webQuote },
      { id: 'design-invoice', label: '디자인 인보이스', hint: '영문 · USD · 10% 할인', doc: designInvoice },
      { id: 'coaching-quote', label: '컨설팅 견적서', hint: '부가세 포함 · 1:1 코칭', doc: coachingQuote }
    ];
  }

  global.QC = global.QC || {};
  global.QC.samples = { build: build };
})(typeof globalThis !== 'undefined' ? globalThis : this);
