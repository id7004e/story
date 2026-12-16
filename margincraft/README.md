# MarginCraft — 셀러 마진·랜디드코스트 계산기

국내(스마트스토어·쿠팡·오픈마켓·자사몰)와 해외(Amazon·Shopify·Gumroad·Etsy) 셀러를 위한
정적 마진 계산 웹앱입니다. 서버·빌드 단계가 없고 GitHub Pages에서 그대로 동작합니다.

- 라이브: https://id7004e.github.io/story/margincraft/
- 저장소 경로: `id7004e/story` → `margincraft/`

## 구조

```
index.html                  계산기 (국내/해외 모드, 결과, 인쇄용 리포트)
about.html / terms.html / privacy.html
guides/index.html           가이드 허브
guides/guide-kr-market-fees.html
guides/guide-amazon-landed-cost.html
guides/guide-breakeven-ads.html
guides/guide-target-margin.html
css/site.css                공통 색·타이포·아티클 스타일
css/app.css                 계산기 화면 스타일 (+ 인쇄 CSS)
js/calc.js                  순수 계산 엔진 (테스트 대상)
js/presets.js               채널 프리셋·샘플 입력
js/storage.js               localStorage 저장
js/app.js                   DOM 바인딩·렌더·CSV·인쇄
tests/run_js_tests.py       계산 엔진 단위 테스트 (QuickJS)
tests/browser_check.py      Playwright Chromium 실기 검증
verify/                     검증 스크린샷·PDF·결과 JSON
sitemap.xml / robots.txt / ads.txt
```

## 계산 모델 요약

- 국내: 판매가는 부가세 포함, 마진은 공급가액(부가세 제외) 기준.
  수수료는 판매가 × 요율, 부가세는 매출세액 − 매입세액으로 별도 표시.
- 해외: 랜디드코스트 = 상품 원가 + 국제 배송 + 관세 + (환급 불가 시 수입 부가세).
- 공통: 손익분기 판매가 = 고정비 × (1+부가세) ÷ (1 − 수수료율 − 광고율),
  목표 판매가도 같은 분모에서 목표 마진을 한 번 더 뺀다.
- 자세한 수식은 `index.html`의 "계산식" 절에 그대로 공개되어 있다.

## 검증

```bash
python3 tests/run_js_tests.py        # 계산 엔진 단위 테스트
python3 tests/browser_check.py       # Chromium 실기 검증 (스크린샷은 verify/)
```

`tests/browser_check.py`는 로컬 정적 서버를 띄우고 Chromium으로 접속해
계산 정확성, 콘솔 에러 0건, 모바일/데스크톱 레이아웃, 인쇄 CSS를 확인합니다.

## 배포

```bash
# id7004e/story 저장소의 margincraft/ 폴더로 복사 후 커밋·푸시
```

GitHub Pages는 `main` 브랜치 루트를 그대로 서빙하므로 별도 빌드가 없습니다.
