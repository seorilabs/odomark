# 설계: Odomark v1 — 오프라인 차량 정비 예정·주유 기록장

- 설계 ID·버전: `2026-12-02-odomark-v1`, v1.0
- 상태: 승인
- 승인: [approval.md](approval.md). 승인 커밋은 이 설계를 `main`에 넣은 커밋이다.
- 기획 원본: AppFactory `plans/odomark-spec.md` v1.0 (작업 공간 기록). 구현 중 실행 정본은 이 문서다.

## 목적·범위·근거

### 해결하는 일

차를 직접 관리하는 운전자는 두 가지를 반복해서 겪는다.

1. 엔진오일, 타이어 위치 교환, 브레이크액처럼 "주행거리 또는 기간 중 먼저 오는 쪽"으로 정해지는 정비를 기억에 의존하다 넘긴다.
2. 기록이 앱에 갇히거나 사라진다. 2026년 Google Play 리뷰에서 반복되는 불만이다.
   - Drivvo (5M+): "exporting my data has been locked behind a paywall" (2026-11-29). 개발사 답글 "Data export has always been part of the paid plans" (2026-10-13).
   - Fuelio (5M+): "my phone died… I have lost all this data" (2026-10).
   - Simply Auto (500K+): 마지막 업데이트 2024-10-10.

Odomark는 계정·서버·구독 없이 **다음 정비 예정**을 홈의 중심에 두고, 주유·정비·기타 비용을 기록하며, **다른 앱 기록을 가져오고 언제든 무료로 내보내는** 오프라인 앱이다. 시장이 포화돼 있어 첫 포지션은 "떠나려는 Fuelio·Drivvo 사용자가 기록을 들고 옮겨 오는 곳"이다.

### 범위

| 포함 | 제외 (이유) |
| --- | --- |
| 차량 여러 대 무료 | 전기차 충전(kWh) — 단위·요금 체계가 달라 v1을 넘는다 |
| 주유(가득·부분·이전 누락), 정비, 기타 비용 | OBD, GPS 주행 기록 — 권한·기기 의존 |
| 정비 예정 규칙(거리/기간 중 먼저) + 로컬 알림 | 영수증 OCR, 사진 첨부 |
| 연비 추세, 월별 비용, 거리당 비용 | 클라우드 동기화, 계정, 환율 환산 |
| Fuelio·Drivvo Android 전용 가져오기, 범용 CSV 열 매핑 | Simply Auto·aCar 전용 지원(형식 미확인) |
| CSV·JSON 내보내기, JSON 복원(무료, 광고 없음) | Fuelio·Drivvo 수입(income) 기록 |
| 정비 이력서 PDF(보상형) | |

### SpoolLog와의 차별 (같은 Play 계정, 같은 "기록장" 유형)

| 축 | SpoolLog | Odomark |
| --- | --- | --- |
| 핵심 일 | 필라멘트 잔량, 출력 원가 | 다음 정비 예정, 기록 이전 |
| 데이터 | Spool, PrintJob | Vehicle, FuelEntry, ServiceEntry, ExpenseEntry, ReminderRule |
| 홈 | 스풀 잔량 게이지 목록 | 차량별 "Next up" 정비 진행 막대 |
| 테마 | 다크 차콜 + 오렌지 | 라이트 우선 종이색 + 레이싱 그린, 고정폭 숫자 |
| 아이콘 | 필라멘트 스풀 | 주행거리계 숫자창 + 눈금 표시 |
| 보상형 | 견적서, 11번째 스풀부터 | 정비 이력서 PDF만 |

## 사용자 흐름·화면 상태

```mermaid
flowchart LR
  A[첫 실행] -->|Add your car| B[차량 시트]
  A -->|Import from another app| I[가져오기]
  B --> G[Garage 홈]
  I -->|미리보기 확인| G
  G -->|Log fill-up| F[주유 시트] -->|저장 + 구간 연비 토스트| G
  G -->|+ 메뉴| S[정비 시트] -->|규칙 없으면 Remind me?| R[규칙 시트] --> G
  G -->|Not set 카드| R
  G --> H[History] -->|항목 탭| F
  G --> T[Stats]
  G -->|Settings| X[설정: 단위·데이터·광고 개인정보·삭제]
```

| 화면 | 목적 | 주 CTA | 시각화 | 광고 |
| --- | --- | --- | --- | --- |
| Garage | 선택한 차의 다음 정비와 최근 상태 | `Log fill-up` | 차량 칩, Next up 카드 3개(진행 막대 + 남은 km·일 + 상태 라벨), 최근 연비와 직전 대비, 추정 주행거리 | 없음 |
| History | 기록을 찾아 고치거나 지움 | 항목 탭 → 편집 | 유형 칩(주유·정비·비용), 월 구분 타임라인 | 하단 배너 |
| Stats | 연비와 비용 흐름 | 기간 칩 | 연비 선 그래프, 월별 비용 누적 막대(범례), 거리당 비용 | 하단 배너 |
| Settings | 단위·데이터 이동·개인정보 | `Import data` | 데이터 섹션, 백업 상태, 광고 개인정보, 전체 삭제 | 없음 |

입력 시트:
- 주유: 날짜, 주행거리(직전 값 표시, 더 작으면 경고), 양·총액·단가 중 둘(나머지 자동), `Full tank`(기본 켬), `Missed a previous fill-up`.
- 정비: 날짜, 주행거리, 항목 다중 선택, 금액, 정비소. 선택 항목에 규칙이 없으면 저장 뒤 한 번 "Remind me next time?".
- 비용: 날짜, 분류 칩, 금액.
- 규칙: 항목, `Every ___ km`, `Every ___ months`(하나 이상), 미리보기 "Next: 55,600 km or 2027-05-20 (whichever first)". 앱은 기본 주기를 제시하지 않는다(차종마다 다르고 잘못된 정비 조언이 됨).

상태:
- 첫 실행: `Add your car` + `Import from Fuelio, Drivvo or CSV`. 예시 데이터 없음.
- 차량만 있음: "Log your first fill-up" 안내, Next up은 `Not set` 카드.
- Stats 데이터 부족: 가득 주유 구간 2개 미만이면 그래프 대신 빈 상태와 필요한 행동.
- 입력 오류: 음수, 0, 직전보다 작은 주행거리, 숫자 아님 → 칸 아래 인라인 문구, 저장 비활성.
- 가져오기 오류: 형식 미인식 → 범용 열 매핑, 건너뛴 행은 줄 번호와 이유.
- 작은 화면(360x640)과 큰 글자에서 시트는 스크롤되고 저장 버튼은 키보드 위에 남는다.

승인 때 검토한 와이어프레임 페이지는 작업자 로컬(`~/Pages/2026-12-02-odomark-design/`)에만 있고 저장소에는 넣지 않는다. 구현 기준은 이 문서의 표와 아래 토큰이다.

| 토큰 | 라이트 | 다크 |
| --- | --- | --- |
| 배경 | `#F6F4EE` | `#14171A` |
| 표면 | `#FFFFFF` | `#1D2125` |
| 선 | `#DDD8CC` | `#2E3439` |
| 브랜드 | `#1E5B45` | `#5FB08F` |
| 글자 | `#1B1F23` | `#E8E6E1` |
| OK / Soon / Overdue | `#5B6B7A` / `#C98A12` / `#C2412D` | `#9AA9B6` / `#E2A93A` / `#E8705C` |

상태는 색과 라벨(`OK`, `Soon`, `Overdue`, `Not set`)과 남은 km·일을 항상 함께 쓴다. 숫자는 tabular.

## 구조·책임·의존성

```text
packages/product-core/src/   순수 TS (플랫폼 SDK import 금지, check:architecture)
  model.ts          엔터티 타입, GarageState
  units.ts          거리·부피·연비 단위 변환
  validation.ts     입력 검증
  garage.ts         상태 변경 순수 함수(추가·수정·삭제·차량 보관)
  economy.ts        가득 주유 구간 연비
  costs.ts          월별·거리당 비용
  odometer.ts       현재 주행거리 추정
  reminders.ts      예정 판정과 알림 예약 계획
  service-types.ts  정비 항목 프리셋(기본 주기 없음)
  csv.ts            관대한 CSV 토크나이저
  import/           fuelio.ts, drivvo.ts, generic.ts, index.ts(형식 감지·중복 제거·병합)
  export.ts         유형별 CSV
  report.ts         정비 이력서 HTML(PDF 원본)
  backup.ts         app-core createBackupEnvelope/parseBackupEnvelope 래퍼
apps/mobile/src/
  App.tsx, theme/, components/, screens/, sheets/, state/
  platform/runtime(.web).tsx       useAppBootstrap·AnchoredBanner / 웹 검수용 localStorage·가드
  platform/notifications(.web).ts expo-notifications 로컬 예약 / 웹 기록용 대체
  platform/files(.web).ts         expo-document-picker·expo-sharing·expo-print / 웹 대체
```

- 재사용: `@seorilabs/app-core`(AdFrequencyGuard, BackupEnvelope, i18n), `@seorilabs/app-mobile-kit`(useAppBootstrap, AnchoredBanner, SqliteKvStorage, UMP).
- 새 네이티브 의존성: `expo-notifications`, `expo-print`, `expo-document-picker` (Expo SDK 58 공식 모듈). 서버·외부 API 없음(OPS = 0).
- RN Web은 개발 검수 런타임 전용이다. 웹 배포는 하지 않는다.

## 데이터·인터페이스·실패 처리

### 엔터티

- `Vehicle`: `id`, `name`, `make?`, `model?`, `year?`, `fuelType`(`gasoline|diesel|lpg|cng|hybrid|other`), `distanceUnit`(`km|mi`), `volumeUnit`(`L|galUS|galUK`), `economyUnit`(`L/100km|km/L|mpgUS|mpgUK`), `currency`(ISO 4217), `archived`, `createdAtIso`
- `FuelEntry`: `id`, `vehicleId`, `dateIso`, `odometer`, `volume`, `totalCost?`, `unitPrice?`, `isFull`, `missedBefore`, `note?`
- `ServiceEntry`: `id`, `vehicleId`, `dateIso`, `odometer?`, `serviceTypeIds[]`, `cost?`, `shop?`, `note?`
- `ExpenseEntry`: `id`, `vehicleId`, `dateIso`, `category`(`insurance|tax_registration|parking|toll|wash|fine|other`), `amount`, `note?`
- `ReminderRule`: `id`, `vehicleId`, `serviceTypeId`, `everyDistance?`, `everyMonths?`, `enabled`, `notify`
- 값은 차량의 입력 단위 그대로 저장하고 계산 때 km·L로 변환한다.

### 계산

- 단위: 1 mi = 1.609344 km, 1 US gal = 3.785411784 L, 1 UK gal = 4.54609 L. 왕복 오차 < 0.01%.
- 연비(가득 주유 구간): 가득 F(n)과 직전 가득 F(n−1) 사이 거리 = `odo(n) − odo(n−1)`, 연료 = F(n−1) 다음부터 F(n)까지 모든 양(부분 포함). 구간에 `missedBefore`가 있거나 거리가 0 이하이면 제외한다. 평균은 유효 구간 연료 합 ÷ 거리 합.
- 비용: 월별 연료·정비·기타 합, 거리당 비용 = 기간 비용 ÷ 기간 주행거리.
- 주행거리 추정: 최근 기록 + 최근 90일 일평균 × 경과일. 기록 2건 미만이면 추정하지 않는다.
- 예정 판정: 마지막 수행 = 해당 항목을 포함한 가장 최근 정비. 거리 예정 = 마지막 주행거리 + 주기, 기간 예정 = 마지막 날짜 + 개월. 먼저 오는 쪽을 대표로 쓴다. 상태 `ok` / `soon`(남은 거리 ≤ 주기의 10% 또는 남은 기간 ≤ 14일) / `overdue` / `never_done`.
- 알림 예약: 기간 기준 예정일 09:00, 거리 기준은 추정 날짜 09:00. 기록이 바뀔 때마다 그 차량 알림을 다시 계산해 바꾼다. 과거 시각이면 예약하지 않고 앱 안 `Overdue`로만 보인다.

### 저장

- `SqliteKvStorage`에 키 `garage.v1` 하나로 `GarageState` JSON을 저장한다(스키마 버전 필드 포함). 쓰기는 상태 변경마다 한 번.
- 시작 시 파싱 실패하면 원본 문자열을 `garage.v1.corrupt.<시각>`으로 보존하고 빈 상태로 시작하지 않고 오류 화면에서 "백업에서 복원"을 안내한다.
- Android Auto Backup을 `allowBackup: true`로 명시한다.

### 가져오기 (근거: 공개 실제 내보내기 파일, Fuelio 공식 샘플, MIT 변환기 `Programistyk/FuelioImport`)

- Fuelio: 차량마다 파일 하나, 섹션 `## Vehicle`·`## Log`·`## CostCategories`·`## Costs`(따옴표 유무 모두). 열은 헤더 이름(단위 접미어 무시)으로 찾는다. 단위는 Vehicle 코드(`DistUnit` 0 km·1 mi, `FuelUnit` 0 L·1 US gal·2 Imp gal, `ConsumptionUnit` 0 L/100km·1 mpg US·2 mpg Imp·3 km/L, 그 외 기본값). `Data` 날짜, `Full` 1 가득·0 부분(2는 부분으로 가져오고 건수 표시), `Missed`, `Price (optional)` 총액, `VolumePrice` 단가. 비용은 `CostTypeID` 기준: 1·2·9 → 정비, 4 → tax_registration, 5 parking, 6 wash, 7 toll, 8 fine, 31 insurance, 그 외 → other(원래 이름은 메모). `isTemplate=1` 건너뜀, `isIncome=1` 건너뛰고 건수 표시, `Odo=0` 값 없음.
- Drivvo Android: 섹션 `##Refuelling`·`##Expense`·`##Service`(별칭 `#Reabastecimiento`·`#Servicio`). 헤더가 번역되므로 앞쪽 열은 위치(주유 0 주행거리·1 날짜·2 연료·3 단가·4 총액·5 양·6 가득, 지출·정비 0 주행거리·1 날짜·2 총액·3 종류). 가득 여부는 언어별 예/아니오 목록, 날짜 `yyyy-MM-dd HH:mm:ss`와 `d/m/Y`, 주행거리 `0.0`은 값 없음. 같은 날짜·주행거리의 정비 행은 한 기록으로 묶는다. `"…" 2` 헤더를 견디는 토크나이저 사용. 웹 내보내기는 범용 매핑.
- 범용: 헤더 → 열 매핑(날짜, 주행거리, 양, 총액, 가득, 메모), 날짜 형식과 소수점 선택. LubeLogger·Fuelly 헤더는 별칭 프리셋.
- 공통: 감지 → 미리보기(건수, 건너뛸 행과 이유) → 확인 후 병합. 같은 차량·날짜·주행거리·양은 중복으로 건너뛴다. 새 차량으로 가져오거나 기존 차량에 합칠 수 있다.
- 실패: 파일 읽기 실패·빈 파일·지원하지 않는 인코딩 → 오류 문구와 범용 매핑 안내. 부분 실패는 반영하지 않고 미리보기에서 보여 준다(확인 전에는 상태를 바꾸지 않는다).

### 내보내기·복원

- JSON 백업: `createBackupEnvelope("odomark", GarageState)`. 복원은 `parseBackupEnvelope`로 검증한 뒤 "현재 데이터를 바꿉니다" 확인 후 교체한다.
- CSV: 주유·정비·비용 파일 3개, 헤더 영어 고정, 날짜 ISO, 소수점 `.`.
- 정비 이력서 PDF: 차량 정보, 정비 표, 총 정비비, 생성일. 보상형 광고 완료 후 1회 생성. 광고를 불러오지 못하면 사유를 알리고 다시 시도하게 한다(기능을 몰래 열거나 막아 두지 않음).

## 품질 요구사항

- 성능: 기록 1만 건(약 2MB)에서 RN Web 개발 런타임 기준 Garage 첫 표시 1.5초 이내를 측정해 기록한다. 실기기 수치는 실기기 단계에서 관찰만 한다.
- 개인정보: 개발자 서버 수집 없음. 기록은 기기 안에만 있고 사용자가 직접 내보낸다. 광고 SDK 수집은 Data Safety에 신고한다.
- 권한: `POST_NOTIFICATIONS`(첫 규칙 생성 때 이유 화면 뒤 요청). 위치·마이크 차단 유지. 정확 알람 권한 쓰지 않음.
- 접근성: 모든 버튼에 역할과 라벨, 그래프는 요약 문장 제공, 터치 영역 48dp 이상, 큰 글자에서 잘림 없음.
- 언어: 15개(`en`, `ko`, `ja`, `de`, `fr`, `es`, `pt-BR`, `it`, `nl`, `pl`, `tr`, `id`, `vi`, `zh-Hans`, `zh-Hant`), `check:i18n` 통과.

## 광고와 알림

`AdFrequencyGuard` 기본값(첫 세션 면제, 세션 내 2회 작업 후, 120초 쿨다운, 보상형 후 180초 유예, App Open 일 2회·30분).

| 형식 | 위치 | 금지 |
| --- | --- | --- |
| 배너 | History, Stats 하단 | Garage, 입력 시트, 가져오기 |
| 전면 | 저장 완료 토스트 뒤, 가드 허용 시 | 입력 중, 저장 전, 가져오기 미리보기 중 |
| 보상형 | 정비 이력서 PDF | 가져오기·내보내기·백업·복원·차량 수 |
| App Open | 백그라운드 복귀 | 첫 세션 |
| 로컬 알림 | 예정일 09:00 | 푸시·FCM |

## 대안·주요 결정

| 결정 | 선택 | 대안과 이유 |
| --- | --- | --- |
| 이름 | Odomark | GarageLog(Play 동명 6개), WrenchBook(iOS 동명 프로젝트) |
| 알림 | 로컬 알림 포함 | 앱 안 표시만 — 경쟁 앱 모두 알림 제공, 가치 하락 |
| 저장 | KV 한 키에 JSON 문서 | 테이블 스키마 — 1만 건 2MB 수준에서 이득 작고 공용 백업과 맞지 않음 |
| 기본 정비 주기 | 제시하지 않음 | 프리셋 주기 — 차종별 차이로 잘못된 조언 위험 |
| Drivvo | 전용 파서 | 내보내기가 유료라 대상은 적지만 형식 근거가 있고 이전 수요가 분명 |

## 인수조건·테스트·검수

| ID | 통과 기준 | 방법·환경 | 격리 데이터 | 증거 |
| --- | --- | --- | --- | --- |
| AC-1 | 단위 변환, 가득 구간 연비(부분 합산, 누락·역행 제외), 평균, 비용, 주행거리 추정, 예정 4상태, 알림 계획, 백업 왕복 | vitest, dev | 고정 시계·픽스처 | `pnpm run test:core` |
| AC-2 | Fuelio·Drivvo 파서가 합성 픽스처와 MIT 실제 샘플을 정확히 읽고, 건너뛴 행과 이유가 맞다 | vitest, dev | `tests/fixtures/` | 테스트 출력 |
| AC-3 | `pnpm run check`, `check:release`, `prepare:android` 통과 | dev, CI | 깨끗한 체크아웃 | 명령 출력, `Static Checks` |
| AC-4 | 15개 언어 키 일치 | dev | — | `check:i18n` |
| AC-5 | 첫 실행 → 차량 2대 → 주유 10건(부분·누락 포함) → 연비가 손계산과 일치 → 정비 → 예정 카드 갱신 → 규칙 → 가져오기 미리보기·반영 → 내보내기 내용 → JSON 복원 → 전체 삭제 → 새로고침 뒤 복원 | RN Web + Playwright, 360x640·390x844·큰 글자·다크 | 새 브라우저 프로필 | 스크린샷·로그(NAS) |
| AC-6 | 기록 1만 건에서 Garage 첫 표시 시간 측정 | RN Web | 생성 픽스처 | 측정값 |
| AC-7 | 독립 UI/UX 검수 3회 통과 | 다른 에이전트, RN Web | 회차별 격리 | 회차 보고서 |
| AC-8 | Play 내부 테스트 빌드에서 테스트 광고 4종과 가드, UMP 동의, 재시작 뒤 데이터 유지, 알림 권한·예약 알림, PDF 생성·공유, 파일 선택기 가져오기 | Android 실기기(별도 승인), 다른 에이전트 | 새 설치 | 실기기 기록 |
| AC-9 | 15개 언어 문구·스크린샷 검수, Data Safety·IARC·대상 연령·광고 신고, `before-release` 통과, 심사 승인, 공개, live 확인 | Play Console·API readback | — | readback 기록 |

- TDD: product-core 전부(계산·파서·백업)는 실패하는 테스트부터. 화면은 TDD 대신 RN Web 실제 실행과 독립 검수로 확인한다.

| 항목 | 값 |
| --- | --- |
| 등급 | L3 (첫 출시, 전체 회귀) |
| 실행 환경 | 개발 환경 + Android 실기기 |
| 하한 낮춤 | 없음. 첫 출시와 플랫폼 기능 실기기 하한은 낮출 수 없다 |
| 새 화면 | 예, 독립 검수 3회 |
| 출시 | Google Play, 공개, rollout 1 |

## 적용·운영·되돌리기

1. 이 설계를 `main`에 병합(승인 커밋).
2. 구현 PR: product-core(TDD) → 모바일 화면 → RN Web 검수 → 독립 검수 3회 → `mcode` → `Static Checks` → 병합.
3. 출시 준비: 개인정보처리방침 확인, AdMob 앱·광고 단위, Play Console 앱(`Seolee Apps`), 업로드 키(기존 identity 재사용 확인 후 생성·백업 검증), GitHub `google-play` Environment, 15개 언어 문구·스크린샷.
4. `Initialize Release Version Ledger` → `Release Tag` → `Deploy Google Play`(내부 테스트) → 실기기(별도 승인) → `before-release` → 프로덕션 → 공개 → live 확인.
- 되돌리기: 출시 후 결함은 수정 버전으로 대응한다. 저장 스키마는 `schemaVersion`으로 이관하며 이전 버전을 읽지 못하면 원본을 보존한다.
- 운영: 서버 없음. 90일 판정일에 Play Console·AdMob 지표로 확장 여부를 판단한다.

## 승인·추적

- 승인: [approval.md](approval.md)
- 작업 공간 원장: AppFactory `portfolio.md`의 `odomark` 행
- PR·검수·릴리스 링크는 진행하면서 이 절에 추가한다.
