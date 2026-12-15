/* QuoteCraft — 설정 (브랜드 · 업셀 · Pro 플래그) — 배포 전 이 파일만 수정하면 됩니다. */
window.QC_CONFIG = {
  brand: {
    name: 'QuoteCraft',
    tagline: '한·영 견적서 & 인보이스, 1분 만에 무료로',
    metaDescription: '프리랜서·1인 사업자를 위한 무료 견적서·인보이스 생성기. 한국어 견적서와 영문 인보이스를 입력 즉시 A4 미리보기로 완성하고 PDF로 저장하세요. 회원가입·서버 없이 브라우저에서 바로.',
    siteUrl: 'https://id7004e.github.io/story/quotecraft/'
  },

  /* 업셀: 이미 판매 중인 1인 사업자 운영 OS (검로드) */
  upsell: {
    enabled: true,
    eyebrow: '이 도구를 만든 사람의 다른 상품',
    title: '1인 사업자 운영 OS',
    body: '계약서, 세금계산서, 견적 템플릿, 월별 정산 시트까지 — 프리랜서 사업 운영에 필요한 문서를 한 번에 정리한 번들입니다.',
    points: ['계약·정산 문서 템플릿 30종', '월별 매출/세금 관리 시트', 'AI 프롬프트 워크플로 포함'],
    priceNote: '$29 · 30% 할인 쿠폰',
    couponCode: 'LAUNCH30',
    ctaLabel: '할인가로 둘러보기',
    url: 'https://id7004e.gumroad.com/l/solo-freelancer-os',
    couponUrl: 'https://id7004e.gumroad.com/l/solo-freelancer-os?wanted=true&code=LAUNCH30'
  },

  /* Pro 준비: 지금은 비활성. 결제 버튼은 만들지 않고 기능 소개만 노출 */
  pro: {
    enabled: false,
    label: 'Pro 준비 중',
    features: ['로고 업로드 · 브랜드 컬러', '워터마크 없는 출력', '견적서 → 인보이스 자동 변환', '무제한 임시저장 · 팀 공유']
  },

  limits: {
    maxItems: 50,
    maxDrafts: 20
  },

  storage: {
    maxDrafts: 20
  },

  print: {
    pageTitlePrefix: 'QuoteCraft'
  }
};
