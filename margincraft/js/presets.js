/* MarginCraft 채널 프리셋과 샘플 입력값
   수수료율은 2026년 기준 공개된 일반 요율을 기본값으로 넣었습니다.
   카테고리·계약 조건에 따라 달라지므로 도구에서 직접 고쳐 쓰도록 안내합니다. */
var MC_PRESETS = (function () {
  'use strict';

  var KR = {
    smartstore: {
      label: '스마트스토어',
      note: '매출연동 수수료 3.63%(부가세 포함) 기준',
      values: { channelFeePct: 3.63, paymentFeePct: 0 }
    },
    coupang: {
      label: '쿠팡',
      note: '카테고리 수수료 평균 10.8% 기준(판매자 배송)',
      values: { channelFeePct: 10.8, paymentFeePct: 0 }
    },
    elevenst: {
      label: '11번가',
      note: '카테고리 수수료 12% 기준',
      values: { channelFeePct: 12, paymentFeePct: 0 }
    },
    gmarket: {
      label: 'G마켓·옥션',
      note: '카테고리 수수료 12% 기준',
      values: { channelFeePct: 12, paymentFeePct: 0 }
    },
    ownmall: {
      label: '자사몰(PG)',
      note: '채널 수수료 0% + 카드 PG 3.3% 기준',
      values: { channelFeePct: 0, paymentFeePct: 3.3 }
    },
    offline: {
      label: '오프라인·도매',
      note: '채널 수수료 없음',
      values: { channelFeePct: 0, paymentFeePct: 0 }
    }
  };

  var INTL = {
    amazonUs: {
      label: 'Amazon US (FBA)',
      note: 'Referral 15% + FBA $5.50, 미국 관세 0% 가정',
      values: {
        currency: 'USD', referralFeePct: 15, fulfillmentFee: 5.5,
        paymentFeePct: 0, paymentFixedFee: 0, dutyRatePct: 0,
        importVatRatePct: 0, importVatRefundable: true
      }
    },
    amazonEu: {
      label: 'Amazon EU (FBA)',
      note: 'Referral 15% + FBA €6.20, 관세 12%·수입 부가세 20%',
      values: {
        currency: 'EUR', referralFeePct: 15, fulfillmentFee: 6.2,
        paymentFeePct: 0, paymentFixedFee: 0, dutyRatePct: 12,
        importVatRatePct: 20, importVatRefundable: true
      }
    },
    shopify: {
      label: 'Shopify (US)',
      note: 'Shopify Payments 2.9% + $0.30, 자체 배송 $4.50',
      values: {
        currency: 'USD', referralFeePct: 0, fulfillmentFee: 4.5,
        paymentFeePct: 2.9, paymentFixedFee: 0.3, dutyRatePct: 0,
        importVatRatePct: 0, importVatRefundable: true
      }
    },
    gumroad: {
      label: 'Gumroad (디지털)',
      note: 'Gumroad 수수료 10%, 배송·관세 없음',
      values: {
        currency: 'USD', referralFeePct: 10, fulfillmentFee: 0,
        paymentFeePct: 0, paymentFixedFee: 0, dutyRatePct: 0,
        importVatRatePct: 0, importVatRefundable: true
      }
    },
    etsy: {
      label: 'Etsy',
      note: '거래 수수료 6.5% + 결제 3% + $0.25',
      values: {
        currency: 'USD', referralFeePct: 6.5, fulfillmentFee: 0,
        paymentFeePct: 3, paymentFixedFee: 0.25, dutyRatePct: 0,
        importVatRatePct: 0, importVatRefundable: true
      }
    }
  };

  var SAMPLE_KR = {
    salePrice: 29900,
    costPrice: 11000,
    costVatIncluded: true,
    sellerShipping: 3000,
    channelFeePct: 3.63,
    paymentFeePct: 0,
    adMode: 'percent',
    adCost: 5,
    returnRatePct: 5,
    returnShipping: 3000,
    nonResellablePct: 30,
    targetMarginPct: 25
  };

  var SAMPLE_INTL = {
    currency: 'USD',
    price: 29.99,
    costMode: 'krw',
    costKRW: 12000,
    costFx: 8,
    fxRate: 1450,
    intlShipping: 4.5,
    dutyRatePct: 0,
    importVatRatePct: 0,
    importVatRefundable: true,
    referralFeePct: 15,
    fulfillmentFee: 5.5,
    paymentFeePct: 0,
    paymentFixedFee: 0,
    adMode: 'percent',
    adCost: 10,
    returnRatePct: 4,
    returnLoss: 9.5,
    targetMarginPct: 20
  };

  return { KR: KR, INTL: INTL, SAMPLE_KR: SAMPLE_KR, SAMPLE_INTL: SAMPLE_INTL };
})();

if (typeof module !== 'undefined' && module.exports) { module.exports = MC_PRESETS; }
