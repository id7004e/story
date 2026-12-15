# QuoteCraft — 한·영 1분 견적서 · 인보이스 웹툴

프리랜서·1인 사업자를 위한 **무료 견적서(한국어) / 인보이스(영문) 생성기**입니다.
서버·회원가입·유료 API 없이 **순수 정적 파일(HTML/CSS/Vanilla JS)** 만으로 동작하며, Cloudflare Pages·GitHub Pages·Vercel 어디에나 그대로 올릴 수 있습니다.

- 배포판 데모: 폴더를 정적 호스팅에 올리면 바로 사용 가능 (`index.html`)
- 지출: **0원** (외부 요청 0건, 폰트는 시스템 폰트 사용)

---

## 1. 핵심 기능

### 문서 모드 2종
| 모드 | 내용 |
| --- | --- |
| 🇰🇷 **한국어 견적서** | 공급자/공급받는자(상호·사업자등록번호·대표자·주소·연락처·이메일·계좌), 견적번호·견적일자·유효기간, 품목/규격/수량/단가/공급가액, 부가세(별도 10% · 포함 · 면세), 할인, 총 합계(₩ 콤마 + **일금 …원정** 병기), 비고, 서명/인장란 |
| 🌐 **영문 인보이스** | Invoice No. / Issue Date / Due Date / Currency(USD·EUR·KRW·JPY), Bill From / Bill To, Line Items, Subtotal·Discount·Tax·Total, Payment Instructions(PayPal/Wise/Bank), Amount in words |

### 실시간 A4 미리보기 & PDF
- 데스크톱: 좌측 입력 폼 + 우측 **실제 A4 비율(210×297mm)** 미리보기 (모바일: 입력/미리보기 탭 전환)
- `PDF 저장 / 인쇄` → 브라우저 인쇄 대화상자에서 **PDF로 저장**. `@media print`에서 입력 UI가 완전히 숨고, A4 여백·표 테두리·한글 폰트가 그대로 출력됩니다.
- 인쇄 시 문서 제목이 `견적번호 — 견적서/Invoice | QuoteCraft` 로 바뀌어 **PDF 파일명**이 문서 번호로 저장됩니다.

### 서버 없는 편의 기능
- 입력 즉시 `localStorage` 자동 저장 → 새로고침해도 이어서 작성
- **내 공급자 정보 저장/불러오기**
- **임시저장 / 불러오기** (이름 지정, 최대 20개)
- **JSON 내보내기 / 가져오기** (다른 기기로 이동, 백업)
- **원클릭 샘플 3종**: 웹개발 견적서 · 영문 디자인 인보이스 · 컨설팅 견적서(부가세 포함)

### 수익화 연결 (지출 0원)
- 하단 사이드에 **1인 사업자 운영 OS** 업셀 배너: <https://id7004e.gumroad.com/l/solo-freelancer-os> · 30% 쿠폰 `LAUNCH30` (쿠폰이 자동 적용되는 링크)
- 무료 기능은 제한 없음. 가짜 결제 버튼 없음.
- Pro 기능은 `js/config.js`의 `pro.enabled` 플래그로 분리되어 있어, 결제 연동 시 UI만 켜면 됩니다.

---

## 2. 실행 방법

### 가장 간단하게
`index.html`을 브라우저로 열면 끝입니다. (파일을 직접 열어도 localStorage 저장이 동작합니다.)

### 로컬 서버로 확인 (권장)
```bash
cd projects/quote-invoice-webtool
python3 -m http.server 8765
# 브라우저에서 http://localhost:8765
```

빌드 단계, 패키지 설치, 환경변수는 없습니다.

---

## 3. 파일 구조

```
quote-invoice-webtool/
├─ index.html                 # 화면 + 입력 폼 + A4 미리보기
├─ privacy.html               # 개인정보처리방침 템플릿 (AdSense 대비)
├─ css/styles.css             # UI + A4 문서 + 인쇄(@media print) 스타일
├─ js/
│  ├─ config.js               # 브랜드·업셀 링크/쿠폰·Pro 플래그·제한값 (배포 전 수정 지점)
│  ├─ calc.js                 # 계산·포맷 엔진 (부가세/할인/통화/한글·영문 금액/날짜)
│  ├─ model.js                # 문서 모델 기본값·정규화·검증
│  ├─ render.js               # 견적서/인보이스 HTML 렌더러 (이스케이프 포함)
│  ├─ storage.js              # localStorage 저장소 (자동저장·프로필·임시저장·JSON)
│  ├─ samples.js              # 샘플 문서 3종
│  └─ app.js                  # UI 컨트롤러 (이벤트·상태·인쇄·다이얼로그)
├─ tests/
│  ├─ run_js_tests.py         # 단위 테스트 실행기 (QuickJS 내장)
│  ├─ js/                     # harness + 계산/모델/렌더/저장소/샘플 테스트
│  └─ browser_check.py        # 실제 Chromium 브라우저 검증 (Playwright)
├─ verify/                    # 브라우저 검증 산출물 (스크린샷·PDF·리포트)
├─ README.md
└─ DEPLOY_PLAN.md             # 무료 배포 + 수익화(AdSense·검로드·Pro) 가이드
```

---

## 4. 계산 규칙 (테스트로 고정된 동작)

### 부가세 3모드
| 모드 | 공급가액 | 부가세 | 합계 |
| --- | --- | --- | --- |
| 별도(exclusive) | 소계 − 할인 | 공급가액 × 세율 | 공급가액 + 부가세 |
| 포함(inclusive) | 합계 ÷ (1 + 세율) | 합계 − 공급가액 | 입력 소계 − 할인 |
| 면세(none) | 소계 − 할인 | 0 | 공급가액 |

- 할인은 **부가세 계산 전** 소계에서 차감하며, 소계를 초과하는 할인은 소계까지로 제한합니다.
- 통화별 자릿수: **KRW·JPY 0자리**, **USD·EUR 2자리**. 반올림은 통화 자릿수 기준(부동소수점 오차 보정 포함).
- 음수 수량·단가는 0으로 처리하고, 품목은 최대 100행(입력 UI 50행)까지 안전하게 정규화합니다.

### 한글 금액 병기
`1234567` → `일금 백이십삼만사천오백육십칠원정` (십/백/천 앞의 '일'은 읽는 방식대로 생략, 만/억에는 '일' 유지)
- 옵션으로 끄고 켤 수 있고, 영문 인보이스에는 `Amount in words`(예: `Four thousand nine hundred ninety-five dollars`)를 제공합니다.

### 문서 번호 · 파일명
- 기본 문서번호: `Q-YYYYMMDD` / `INV-YYYYMMDD`, 모드를 바꾸면 접두어가 `Q-` ↔ `INV-`로 자동 정리됩니다.
- JSON 파일명: `quotecraft-{문서번호}.json` (파일명에 쓸 수 없는 문자는 `-`로 치환)

---

## 5. 테스트

### 5-1. 단위 테스트 (296개 단언, 브라우저 불필요)
```bash
cd projects/quote-invoice-webtool
python3 tests/run_js_tests.py
```
- 실제 소스(`js/*.js`)를 **QuickJS 엔진**에 그대로 로드해 검증합니다. (Node.js 불필요)
- 범위: 부가세 3모드·할인·반올림·통화 자릿수·한글/영문 금액·날짜, 문서 정규화·검증, HTML 렌더·이스케이프, localStorage 저장/복원/용량 오류, 샘플 무결성
- 최근 결과: **296 passed, 0 failed**

### 5-2. 실제 브라우저 검증 (44개 체크)
```bash
pip install playwright
python3 -m playwright install chromium
python3 tests/browser_check.py
```
검증 항목: 렌더링·실시간 계산·할인/면세 토글·입력→미리보기 반영·자동저장 복원·임시저장 저장/불러오기·JSON 내보내기/가져오기·품목 추가/삭제·새 문서·영문 인보이스 전환·업셀 링크·가짜 결제 버튼 부재·인쇄 CSS(입력 UI 숨김, A4 폭 793.7px, 여백 0)·PDF 1페이지·PDF 텍스트/폰트 임베드·모바일 탭 전환·콘솔 오류 0건·외부 요청 0건

산출물 (`verify/`):
| 파일 | 내용 |
| --- | --- |
| `01-desktop-quote.png` | 데스크톱 견적서 화면 |
| `02-document-quote.png` | 견적서 A4 문서만 캡처 |
| `03-desktop-invoice.png` | 데스크톱 영문 인보이스 화면 |
| `04-document-invoice.png` | 인보이스 A4 문서만 캡처 |
| `05-print-emulation-invoice.png` | 인쇄 모드 전체 화면 (입력 UI 숨김 확인) |
| `06-pdf-quote.png` / `06-pdf-invoice.png` | 생성된 PDF 1페이지 렌더 |
| `QuoteCraft-quote-sample.pdf` / `QuoteCraft-invoice-sample.pdf` | 실제 인쇄 엔진으로 만든 PDF |
| `07-mobile-input.png` / `08-mobile-preview.png` | 모바일 입력/미리보기 탭 |
| `browser-report.json` | 체크 결과 원본 (44/44) |

> 참고: 이 작업 환경의 원격 브라우저는 루프백 주소에 접근할 수 없어, 동일한 Chromium 인쇄 엔진을 로컬에서 구동해 검증했습니다. `window.print()` 호출(`beforeprint` 발생)과 `page.pdf()`(인쇄 CSS 그대로)를 모두 확인했습니다.

---

## 6. 커스터마이징

### 브랜드·업셀·Pro (`js/config.js` 한 파일)
```js
brand: { name, tagline, metaDescription, siteUrl }
upsell: { enabled, title, body, points, ctaLabel, url, couponUrl, couponCode, priceNote }
pro:    { enabled, features: [...] }   // false → "준비 중" 안내만, 결제 버튼 없음
limits: { maxItems, maxDrafts }
```

### 색상·폰트
`css/styles.css` 상단 `:root` 변수(`--navy`, `--accent`, `--font`)만 바꾸면 문서 전체 톤이 바뀝니다. 폰트는 시스템 폰트 스택이라 추가 다운로드가 없습니다.

### 통화 추가
`js/calc.js`의 `CURRENCIES`에 `{ symbol, decimals, ko, en, enMajor, enMinor }`를 추가하고 `index.html`의 통화 `<option>`을 늘리면 됩니다. (금액 표기·영문 병기·자릿수 반올림이 함께 적용)

### Pro 기능 붙이기
`config.pro.enabled = true` 후, `app.js`에서 로고 업로드·커스텀 컬러 UI를 조건부로 렌더링하면 됩니다. 결제 검증 방식은 `DEPLOY_PLAN.md` 4장 참고.

---

## 7. 개인정보 · 보안

- 모든 입력은 **브라우저 localStorage에만** 저장되며 서버로 전송되지 않습니다. (외부 요청 0건 — 브라우저 테스트로 확인)
- 렌더러는 모든 사용자 입력을 HTML 이스케이프해 저장형 XSS를 막습니다. (테스트 포함)
- 업셀 배너 링크는 `target="_blank" rel="noopener"`로 엽니다.
- `privacy.html`의 문의처·시행일은 실제 값(`id7004e@gmail.com`, 2026-12-15)으로 반영되어 있습니다.

## 8. 알려진 한계 / 다음 단계

- 만들어진 문서는 참고용 견적서·인보이스이며 **세금계산서 발행 기능은 없습니다.**
- PDF는 브라우저 인쇄를 사용하므로, 인쇄 대화상자에서 **머리글/바닥글 끄기**, 배율 **100%**를 권장합니다.
- 다국어 UI(현재 UI는 한국어, 문서는 한/영)는 다음 단계에서 분리 가능합니다.
- Pro(로고·컬러·워터마크 제거), 견적서→인보이스 자동 변환, 서버 기반 공유 링크는 로드맵에 있습니다.
