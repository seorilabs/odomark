# 재설계 UI 검수 1

새 화면·UI 개편(`test-plan.json`의 `redesign: true`, L3) 회차 기록이다. 회차 2·3은 이 회차가 끝난 뒤 따로 계획한다.

## 실행 전 계획

- 설계 ID·조건 ID·후보 SHA·변경점: `2026-12-02-odomark-v1`, AC-5·AC-7, `6acefd8b314c3d014c06e8c1b1f8dde2a1915d97`. 새 앱 전체 화면(Garage, History, Stats, Settings, 입력 시트 7개, 가져오기 흐름).
- 계획 작성 시각·실행 순서·통과 기준: 2026-12-02T16:06:00Z 작성. 아래 표의 순서대로 실행한다. 기능과 UX 각각 "주요 결함 없음"이면 통과다. 주요 결함은 기록이 틀리게 저장되거나 사라짐, 숫자가 틀림, 사용자가 다음 행동을 알 수 없음, 핵심 작업을 끝낼 수 없음을 뜻한다. 사소한 문구·배치 문제는 개선 제안으로 남기고 판정에 반영하지 않는다.
- 구현자·다른 리뷰 에이전트·페르소나·필요 시 UX 전문가: 구현자 `odomark-author-agent`(이 세션의 구현 에이전트). 검수자 `odomark-review-round-1`(구현 대화 내용을 받지 않은 새 리뷰 에이전트). 페르소나: 요구사항 검수자, 처음 쓰는 사용자(차 한 대를 가진 미국 운전자, 다른 앱 사용 경험 없음). UX 전문가는 판단이 갈리는 항목이 나오면 2회차에 추가한다.
- 실제 환경·격리 계정·데이터·저장 경로: RN Web 개발 서버 `http://localhost:8091`(후보 SHA 작업 트리, Expo dev). 공용 Playwright Chromium, 회차 전용 새 브라우저 컨텍스트(빈 localStorage, 키 접두사 `odomark.web.kv.`). 뷰포트 390x844 기본, 일부 항목 360x640. 언어 `?lang=en`. 가져오기 파일은 저장소의 합성 픽스처 `packages/product-core/tests/fixtures/`. 증거는 `scratchpad/qa/round-1/`에 저장하고 검수 뒤 NAS로 옮긴다.
- 핵심 기능 전체 목록: `vehicles-and-garage-home`, `fuel-log-and-economy`, `service-and-expense-log`, `history-timeline`, `stats-charts`, `reminders-and-notifications`, `csv-import`, `local-data-backup-export`, `service-history-pdf`, `ads-and-consent`, `startup-settings-i18n`.
- 이어받는 영향 없는 기반 기능: 없음(첫 출시).

웹 검수 런타임의 한계: 광고는 자리표시자와 가드 판정 기록(`window.__odomarkAds`), 알림은 예약 계획 기록(`window.__odomarkNotifications`), PDF는 HTML 다운로드(`window.__odomarkLastExport`), 파일 공유는 다운로드로 대체된다. 실제 AdMob·UMP·알림 발송·PDF 생성은 AC-8 실기기 항목이다.

| 항목 | 기능 기대 결과 | UX 기대 결과 | 오류·복구 재현 | 남길 증거 |
|---|---|---|---|---|
| 1. 첫 실행 (`startup-settings-i18n`, `vehicles-and-garage-home`) | 빈 상태에서 차 추가와 가져오기 두 길이 보인다 | 앱이 무엇을 하는지와 첫 행동이 한 화면에서 이해된다 | 이름 없이 저장하면 이유가 보이고 입력이 남는다 | 스크린샷 |
| 2. 차량 2대 등록·전환 (`vehicles-and-garage-home`) | 단위·통화가 차량별로 저장되고 전환하면 화면 수치가 그 차량 기준으로 바뀐다 | 지금 어떤 차를 보는지 항상 알 수 있다 | 기록이 생긴 뒤 단위를 바꾸려 하면 막히고 이유가 보인다 | 스크린샷 |
| 3. 주유 10건 (`fuel-log-and-economy`) | 가득·부분·누락 표시에 따라 연비가 손계산과 맞는다(부분은 다음 가득에 합산, 누락 뒤 구간 제외) | 셋 중 두 값만 넣으면 나머지가 계산되는 것이 이해된다 | 이전보다 작은 주행거리, 빈 값, 음수에서 오류와 복구 | 입력값·손계산표·스크린샷 |
| 4. 정비·기타 비용 (`service-and-expense-log`) | 여러 정비 종류를 한 번에 기록하고 비용·정비소가 저장된다 | 기록 직후 다음 정비 알림을 만들지 묻는 흐름이 자연스럽다 | 취소, 수정, 삭제 확인 | 스크린샷 |
| 5. 정비 예정 (`reminders-and-notifications`) | 거리·기간 중 먼저 오는 쪽으로 남은 양과 상태(OK, Soon, Overdue, Not logged yet)가 맞고 순서가 급한 것부터다 | 카드 하나로 무엇을 언제 해야 하는지 안다 | 알림 권한 거부(`?notify=denied`) 시 안내 | 카드 스크린샷, `__odomarkNotifications` |
| 6. History (`history-timeline`) | 월별 묶음, 종류 필터, 항목 열어 수정·삭제가 맞게 반영된다 | 목록에서 기록 종류와 금액이 바로 구분된다 | 삭제 확인 취소 | 스크린샷 |
| 7. Stats (`stats-charts`) | 연비 추세와 월별 비용이 기록과 맞고 기간 선택이 반영된다 | 차트가 읽히고 축·평균이 겹치지 않는다 | 기록이 적을 때 빈 상태 | 스크린샷 |
| 8. 가져오기 (`csv-import`) | Fuelio 픽스처 미리보기 수(주유 5, 정비 2, 기타 1, 건너뜀 1)와 반영, 같은 파일 재가져오기 시 중복 0건 추가, 범용 CSV 열 지정 | 무엇이 들어오고 무엇이 빠지는지 반영 전에 안다 | 잘못된 파일, 단위 확인 필요 안내 | 스크린샷 |
| 9. 내보내기·백업·복원·전체 삭제 (`local-data-backup-export`) | CSV 3종 내용, JSON 백업을 복원하면 같은 데이터, 전체 삭제 후 첫 화면, 새로고침 후 유지 | 위험한 작업은 확인을 거치고 결과가 보인다 | 손상된 저장 데이터(localStorage 값을 깨뜨림)에서 복구 화면 | `__odomarkLastExport` 요약, 스크린샷 |
| 10. 정비 이력서 (`service-history-pdf`) | 보상형 광고 확인 뒤 차량의 정비 기록이 담긴 문서가 만들어진다 | 광고를 보는 이유가 미리 설명된다 | 광고 실패(`?rewarded=fail`) 시 이유 안내 | `__odomarkLastExport` 요약 |
| 11. 광고 배치 (`ads-and-consent`) | 입력 중과 가져오기·백업에는 전면 광고 판정이 없다. 저장 뒤에만 가드 판정이 기록된다 | 배너가 입력이나 주요 버튼을 가리지 않는다 | 동의 없음(`?consent=0`)에서 광고 요청 없음, EEA(`?consent=eea`)에서 광고 선택 메뉴 | `__odomarkAds`, 스크린샷 |

## 실행 후 관찰·판정

- 시작·종료 시각·실제 후보 SHA: 2026-12-02T16:05:59Z ~ 2026-12-02T16:25:32Z, `6acefd8b314c3d014c06e8c1b1f8dde2a1915d97` (서버 작업 트리 HEAD와 일치, `apps/`·`packages/` 변경 없음 확인)
- 검수 환경: 공용 Playwright(1.63) Chromium, 단계마다 새 브라우저 컨텍스트, `en-US`, 시간대 `America/New_York`(앱의 오늘 = 2026-12-02), 기본 390x844, 일부 360x640과 다크. 1~11번은 한 사용자의 연속 여정으로, 각 단계는 앞 단계 localStorage를 넘겨받은 새 컨텍스트에서 실행했다. 검수자 스크립트와 증거는 `scratchpad/qa/round-1/`(`scripts/`, `shots/`, `dumps/`, `logs/`)에 있다. 브라우저 콘솔 오류는 0건이다.

| 항목 | 실제 관찰·증거 | 기능/UX 문제·사용자 영향 | 수정 제안 | 판정 |
|---|---|---|---|---|
| 1. 첫 실행 | 빈 저장소에서 "Know when your car needs service", `Add your car`, `Import from Fuelio, Drivvo or CSV`, 오프라인 안내가 한 화면에 보인다(390x844, 360x640, 다크). 가져오기 버튼은 가져오기 시트를 연다. 이름 없이 Save를 누르면 "Enter a name"이 칸 아래 뜨고 시트가 유지되며 Make·Model·Year 입력값이 남고 Save가 비활성된다. 이름을 넣으면 저장되고 "Vehicle saved". 차량만 있을 때 Garage에 `Not set` 카드와 "Log your first fill-up" 안내. 미국 지역 기본값 mi·US gal·mpg (US)·USD. 증거: `01-welcome-390x844.png`, `01-welcome-360x640.png`, `01-welcome-dark-390.png`, `01-welcome-import-sheet.png`, `01-vehicle-name-error.png`, `01-garage-vehicle-only.png`, `s01-observations.json` | 사소: `Not set` 카드 제목과 버튼이 모두 "Set a reminder" | 카드 제목을 "No reminders yet"처럼 상태 문장으로 | 통과 |
| 2. 차량 2대 | My Camry(mi, US gal, mpg (US), USD)와 Cabin Golf(km, L, L/100 km, CAD)가 차량별로 저장된다. 칩을 바꾸면 Garage 수치(31.3 mpg (US), 46,592 mi ↔ 기록 없음), 입력 시트 단위(mi/US gal/USD ↔ km/L/CAD), History 목록이 그 차량 기준으로 바뀐다. 선택 칩, 큰 차량 이름, 시트 상단 차량 이름으로 지금 보는 차를 알 수 있다. 기록이 있는 Camry 편집에서 Distance·Fuel volume 칩이 흐려져 눌러도 바뀌지 않고 "Distance and volume units are fixed once records exist, so your history stays correct."가 보인다. 증거: `02-golf-vehicle-sheet.png`, `02-golf-fill-sheet-units.png`, `02-garage-camry-after-2-fills.png`, `02-camry-units-locked-msg.png`, `s02-observations.json`, `s02b-observations.json` | 사소: 통화는 기록 뒤에도 경고 없이 바뀌고 지난 금액이 변환 없이 새 통화로 표시된다($42.00 → €42.00). History 칩 늘어짐은 6번에 적는다 | 통화 변경 시 "기존 금액은 변환되지 않음" 안내 또는 잠금 | 통과 |
| 3. 주유 10건 | Cabin Golf에 10건(가득 6, 부분 3, 누락 표시 1)을 넣었다. 손계산 `dumps/03-handcalc.csv`와 모두 일치: 저장 토스트 7 / 6.6 / 6.9 / (누락 구간은 "Fill-up saved"만) / 6.8 / 5.8 L/100 km, Garage "5.8 L/100 km, 0.9 L/100 km better than the tank before, Average 6.5"(손계산 5.8333, −0.9359, 6.4861), Stats `economy-chart` aria-label 12개월 4 tanks 6.4(6.4029), 6개월 3 tanks 6.3(6.3360), 전체 5 tanks 6.5. 부분 주유는 다음 가득 구간에 합산(#2→#4 930 km, 61.2 L), 누락 뒤 구간(#5→#6) 제외. mi 차량도 31.3 → 31.5 mpg (US)로 손계산(360/11.5, 340/10.8)과 일치. 두 값을 넣으면 단가 칸 아래 "Calculated: CA$63.86", "Calculated: 42.5 L"이 보여 나머지 계산이 이해된다. 오류: 빈 저장 → Required 2개, 저장 0건; 20400(직전 20,550) → "Lower than the previous reading (20,550 km)"; 음수·문자 → "Can't be negative", "Must be more than 0", "Enter a number"; 고친 뒤 저장 성공. 증거: `03-err-empty-save.png`, `03-err-lower-odometer.png`, `03-err-negative-values.png`, `03-fill-4-vol-price-calculated.png`, `03-fill-5-total-price-calculated.png`, `03-garage-golf-after-10.png`, `03-stats-golf-12m.png`, `s03-observations.json` | 사소 4건: 오류가 보여도 첫 Save 전까지 버튼 활성(설계는 저장 비활성), 세 값을 모두 넣으면 입력한 단가 1.55가 말없이 1.6으로 저장, 과거 날짜에 이후 기록보다 큰 주행거리를 넣어도 경고 없이 저장되어 연비가 왜곡(`03b-*`), "7 L/100 km"처럼 소수 자리 불일치 | 오류 시 Save 비활성, 세 값 불일치 안내, 이후 기록보다 크면 "Higher than the next reading" 경고, 연비 소수 1자리 고정 | 통과 |
| 4. 정비·기타 비용 | Engine oil, Oil filter, Air filter를 한 번에 기록하고 비용 89.99, 정비소 Quick Lube, 메모가 저장된다. 저장 직후 "Remind you next time? Set an interval for Engine oil…" 대화상자 → Set reminder → 항목이 미리 고른 규칙 시트, 미리보기 "Next: 47,000 mi or Dec 15, 2026, whichever comes first". Not now → "Service saved". 기타 비용 Insurance $620, Parking $12(빈 금액은 Required). 취소: 정비 시트에 입력 후 닫으면 저장 0건. 수정: History에서 비용 95.49로 고치면 반영되고 다시 묻지 않는다. 삭제: Delete → 확인창 Cancel이면 유지, Delete면 삭제와 "Record deleted". 증거: `04-add-sheet.png`, `04-service-1-filled.png`, `04-service-1-remind-prompt.png`, `04-reminder-oil-preview.png`, `04-expense-delete-confirm.png`, `04-history-after-edit-delete.png`, `s04-observations.json` | 없음(여러 항목 중 규칙 없는 첫 항목만 묻는 것은 설계대로) | — | 통과 |
| 5. 정비 예정 | 추정 주행거리 46,328 mi(19.44 mi/일) 기준 카드가 손계산과 같다: Tire rotation Overdue "328 mi over", Engine oil Soon "13 days left, 672 mi left, Due Dec 15, 2026, Whichever comes first", Air filter OK "195 days left, 10,672 mi left", Brake fluid "Not logged yet". 순서는 Overdue → Soon → OK → Not logged이고 4번째는 "1 more reminder"로 접힌다. 카드의 Log service로 타이어 정비를 기록하면 OK "7,500 mi left"로 바뀐다. `__odomarkNotifications`: Engine oil 2026-12-15 09:00, Air filter 2027-06-15 09:00, 정비 뒤 Tire rotation 2028-01-01 추가, Overdue·Not logged는 예약 없음. 간격 없이 저장하면 "Enter a distance, a number of months or both". `?notify=denied`: 새 규칙을 Notify me 켠 채 저장하면 시트가 닫히고 "Reminder saved"만 보인다. 권한 denied, 예약 0건인데 안내가 없고, 규칙을 다시 열어도 없으며 스위치를 껐다 켜야만 안내 문구가 나온다. 증거: `05-garage-reminders.png`, `05-card-*.png`, `05-reminder-interval-error.png`, `05-denied-after-save.png`, `05-denied-toggle-message.png`, `s05-observations.json` | 주요(UX): 알림 거부 안내가 거부 순간에 보이지 않아 사용자는 알림이 온다고 믿고 시스템 설정에서 켜야 한다는 다음 행동을 모른다. 사소: Overdue 카드에 "Around Dec 2, 2026"(오늘), Not logged yet 카드에 같은 문구 두 번 | 권한이 denied면 시트를 닫지 말고 안내를 보이거나 저장 뒤 토스트와 카드에 알림 꺼짐 표시. 시트를 열 때 현재 권한을 읽어 안내. Overdue에는 날짜 줄 숨김 | 실패 |
| 6. History | 월 머리글 아래 최신순, 아이콘과 제목(Fill-up, Fill-up · Partial, Fill-up · After a missed fill-up, 정비 항목명, 비용 분류), 오른쪽 금액으로 종류와 금액이 바로 구분된다. 필터 All/Fill-ups/Services/Other costs 결과가 맞다. 주유 항목을 열어 총액을 41.00으로 고치면 목록 $41.00, 단가 3.565로 반영된다. 삭제 확인 Cancel이면 유지, Delete면 삭제되고 Garage 연비가 원래 값(31.5)으로 돌아온다. 오래된 달은 스크롤하면 나타난다(가상화, `06b-*`). 차량이 2대 이상이면 상단 차량 칩이 세로로 늘어나 390x844에서 약 320pt, 360x640에서 약 200pt를 차지하고 목록은 1.5~3행만 보인다(라이트·다크 동일). 증거: `02-history-camry.png`, `06-history-golf-390.png`, `06-history-camry-360x640.png`, `06-history-camry-dark.png`, `06-edit-fill-up.png`, `06-delete-confirm.png`, `s06-observations.json` | 주요(UX): 칩 늘어짐으로 History가 깨진 화면처럼 보이고 작은 화면에서 기록을 훑기 어렵다. Garage·Stats의 같은 칩은 정상 | History의 차량 칩 가로 ScrollView에 `flexGrow: 0` 또는 고정 높이 | 실패 |
| 7. Stats | Golf 기간 칩 6개월/12개월/전체에서 연비 요약, 월별 비용 CA$326.05/CA$420.31/CA$538.06, km당 비용 0.12/0.11/0.11이 손계산과 일치. Camry 12개월 $895.78, 최고 November 2026 $657.79, 마일당 $0.21(4,300 mi), 전체 $920.78·$0.12 일치. 막대는 연료·정비·기타로 쌓이고 범례가 있으며, 평균 점선과 날짜 축이 겹치지 않는다(390, 360, 다크). 기록이 적으면 가득 구간 1개일 때 "Not enough fill-ups yet", 기록이 없으면 비용도 빈 상태. 증거: `03-stats-golf-12m.png`, `07-stats-camry-12m-bottom.png`, `07-stats-camry-360x640.png`, `07-stats-camry-dark-costs.png`, `07-stats-empty-camry-one-tank.png`, `07-stats-empty-golf.png`, `s07-observations.json` | 사소: 빈 상태 문구 "Economy needs two full-tank fill-ups"가 실제 조건(가득 3번, 구간 2개)과 달라 가득 2번을 넣은 사용자는 Garage의 Last tank와 모순을 본다. 연비 선에 값 축과 점 값이 없어 31.3 → 31.5(0.6%) 차이가 급경사로 보이고 탱크별 값을 다시 볼 곳이 없다. 월별 막대가 빈 달을 건너뛰고 전체 기간에서 "Dec"가 연도 없이 두 번 | 문구를 "three full-tank fill-ups"로 바꾸거나 구간 1개도 점으로 표시. 최소·최대 값 라벨이나 점 탭 시 값, History 주유 행에 구간 연비. 빈 달 0 막대 또는 연도 표기 | 통과 |
| 8. 가져오기 | 잘못된 파일: 빈 파일 "That file is empty.", 텍스트·PNG "Couldn't read that file. Save it as CSV (UTF-8) and try again.", 상태 변화 없음. Fuelio 미리보기 "5 fill-ups, 2 services, 1 other cost", "1 row will be skipped / Line 11: no odometer", 수입 1건·템플릿 1건 제외, 가득 표시 불명 1건 부분 처리 안내, 단위 mi·L·mpg (UK). 미리보기만 보고 닫으면 변화 없음. 반영하면 "Imported 8 records", 새 차량 Test Roadster(64.2 mpg (UK), 손계산 600 mi / 42.5 L 일치). 기존 차량을 대상으로 다시 가져오면 "Imported 0 records. 8 were already here and were skipped.", 건수 불변. 범용 CSV(Fuelly) 열 자동 지정 → 미리보기 3건, 건너뜀 2건(Line 5 date not readable, Line 6 no odometer), "Check these match your old app. The file didn't say for sure." 반영 뒤 부분 주유 유지, 4.5 L/100 km 일치. 가져오기 중 광고 판정 없음. 증거: `08-import-empty-file.png`, `08-import-not-csv.png`, `08-fuelio-preview-top.png`, `08-fuelio-preview-bottom.png`, `08-reimport-existing-target.png`, `08-generic-map.png`, `08-generic-preview.png`, `08-fuelio-preview-360x640.png`, `s08-observations.json` | 사소: 재가져오기 때도 대상 기본값이 "New vehicle"이라 그대로 누르면 같은 이름 차량과 기록 8건이 중복 생성(`08-reimport-default-*`). 열 지정 화면에서 선택된 칩(price, partial_fuelup)이 가로 스크롤 밖이라 안 보이고, Full tank가 반전 열이라는 점과 missed 열 지정이 드러나지 않음 | 파일 차량 이름과 같은 차량이 있으면 그 차량을 기본 대상으로 하거나 중복 경고. 선택 칩을 앞으로 스크롤하거나 드롭다운, 반전 표시 | 통과 |
| 9. 내보내기·백업·복원·전체 삭제 | CSV 3종(`odomark-fuel.csv` 21행, services 6행, expenses 2행, text/csv): 영어 헤더, ISO 날짜, "." 소수, full/missed_before 플래그, work "engine_oil; oil_filter; air_filter" 확인, 행 수가 목록에 미리 보인다. 백업 `odomark-backup-2026-12-02.json`(application/json)의 payload가 백업 시점 상태와 완전히 같고 행에 "Last backup Dec 2, 2026". 이후 차량 1대를 지운 뒤 다른 파일로 복원하면 "That file isn't an Odomark backup.", 백업 파일은 "This backup has 4 vehicles and 29 records…" 확인창에서 Cancel이면 불변, Replace면 상태가 payload와 완전히 같다. 새로고침 뒤 유지. 전체 삭제는 Cancel이면 불변, Delete면 "All data deleted", 첫 화면, 알림 계획 비움, 새로고침 뒤에도 첫 화면. 저장값을 깨뜨리면 복구 화면 "Your saved data couldn't be opened", 원본을 `garage.v1.corrupt.<시각>`으로 보존, 백업 파일로 복원 성공, Start over는 확인 후 빈 상태(손상 사본 유지). 백업·내보내기 중 광고 판정 없음. 증거: `09-settings-csv-expanded.png`, `09-restore-confirm.png`, `09-after-restore.png`, `09-delete-all-confirm.png`, `09-after-delete-all.png`, `09-corrupt-screen.png`, `09-corrupt-screen-dark.png`, `09-corrupt-restored.png`, `dumps/export-*.csv`, `dumps/backup.json`, `s09-observations.json` | 사소: 복원 직후 백업 행이 "Not backed up yet"으로 돌아감. 가져온 기록의 단가가 반올림되지 않아 CSV에 1.5151515151515151로 나감 | 백업을 만들 때 마지막 백업일을 payload에 먼저 반영하거나 복원 시 파일 날짜 표시. 가져오기 단가 반올림 | 통과 |
| 10. 정비 이력서 | Settings 행 "Watch a short ad to create it."과 확인창 "A short ad plays first. The PDF lists every service for My Camry…"로 광고 이유를 미리 알린다. Cancel이면 광고·문서 없음. 확인하면 `__odomarkAds` rewarded_service_history_pdf shown·rewarded true 뒤 `__odomarkLastExport` `odomark-service-history-my-camry.html`(text/html, 1,529자): "My Camry · 2018 Toyota Camry", 생성일, 정비 4건 날짜순 표(주행거리, 작업, 정비소, 비용), Total $179.99(손계산 25 + 95.49 + 34.50 + 25). 정비 없는 차량은 "Log a service for Fuelly Civic first." `?rewarded=fail`: not_loaded, "The ad didn't load, so the PDF wasn't created. Check your connection and try again.", 문서 없음, 다시 시도 가능. `?consent=0`: no_consent로 광고 없이 문서 생성. 실제 PDF와 공유 시트는 AC-8. 증거: `10-settings-report-row.png`, `10-report-confirm.png`, `10-report-rendered.png`, `10-rewarded-fail.png`, `dumps/report-my-camry.html`, `s10-observations.json` | 사소: 동의가 없어도 확인창이 "A short ad plays first"라고 안내 | 동의 없음일 때 문구 분기 | 통과 |
| 11. 광고 배치 | 시트에 입력 중이거나 저장 없이 닫으면 판정 0건. 저장하면 토스트가 먼저 뜨고 약 0.7초 뒤 `interstitial_after_save` 판정 1건(첫 세션 shown 없음, 세션 첫 저장 min_actions_not_met → 두 번째 shown → 이후 min_actions_not_met·cooldown). 차량·규칙 저장, 가져오기, 백업·복원·내보내기, 삭제에는 판정 없음. 배너는 History·Stats 하단에만, 탭 바 위(배너 y 721~777, 탭 바 784~)에 배치되고 Garage·시트·Settings에는 없으며 360x640에서도 입력과 저장 버튼을 가리지 않는다. `?consent=0`: 배너 없음, 저장 뒤 판정은 no_consent(표시 없음). `?consent=eea`: Settings Privacy에 "Ad privacy choices" 행(웹은 탭해도 변화 없음, UMP는 AC-8). 증거: `11-stats-banner-360x640.png`, `11-fill-sheet-360x640-no-banner.png`, `11-history-no-consent.png`, `11-settings-eea-ad-choices.png`, `s11-observations.json`, `s02~s06.json`의 `hooks.ads` | 없음 | — | 통과 |

- 기능 판정: passed
- UX 판정: failed

발견한 문제(심각한 순):

1. 주요(UX) 알림 권한 거부 안내가 거부 순간에 보이지 않는다.
   - 재현: `http://localhost:8091/?lang=en&notify=denied` → 차량 선택 → `+` → Reminder → Cabin filter, Every (months) 12 → Notify me 켠 채 Save.
   - 기대: 계획 5번대로 권한이 꺼졌다는 사실과 "Turn them on in system settings; the reminder still shows on the Garage screen." 안내가 보인다.
   - 실제: 시트가 닫히고 "Reminder saved"만 보인다. 권한 denied, 예약 0건이다. 같은 규칙을 다시 열어도 안내가 없고 Notify me를 껐다 켜야만 보인다. Garage 카드에도 알림 꺼짐 표시가 없다. 원인은 `apps/mobile/src/sheets/ReminderSheet.tsx` 98~100행에서 `setDenied` 직후 `closeSheet`를 호출해 안내가 그려질 틈이 없는 것으로 코드에서 확인했다.
   - 증거: `shots/05-denied-after-save.png`, `shots/05-denied-toggle-message.png`, `dumps/s05-observations.json`(`denied_*`)
2. 주요(UX) 차량이 2대 이상이면 History 상단 차량 칩이 세로로 늘어나 화면의 절반 가까이를 차지한다.
   - 재현: 차량 2대 등록 → History 탭.
   - 기대: 칩 한 줄(약 40pt) 아래로 목록이 이어진다.
   - 실제: 칩 높이가 390x844에서 약 320pt, 360x640에서 약 200pt이고 목록은 1.5~3행만 보인다. 라이트·다크 모두 같고 Garage·Stats의 같은 칩은 정상이다. RN `ScrollView`의 기본 `flexGrow: 1` 때문으로 보여 기기에서도 재현될 가능성이 높다(추정, 기기 미확인).
   - 증거: `shots/02-history-camry.png`, `shots/06-history-golf-390.png`, `shots/06-history-camry-360x640.png`, `shots/06-history-camry-dark.png`
3. 사소 Stats 연비 빈 상태 문구가 실제 조건과 다르다.
   - 재현: 가득 주유 2건만 있는 차량 → Stats.
   - 기대: 그래프가 나오려면 무엇이 필요한지 정확히 안내한다.
   - 실제: "Economy needs two full-tank fill-ups"라고 하지만 이미 2건이 있고 Garage에는 Last tank 31.3 mpg (US)가 보인다. 그래프는 구간 2개(가득 3건)부터 나온다.
   - 증거: `shots/07-stats-empty-camry-one-tank.png`, `shots/02-garage-camry-after-2-fills.png`
4. 사소 같은 파일을 다시 가져올 때 대상 기본값이 "New vehicle"이라 그대로 누르면 차량과 기록이 중복된다.
   - 재현: Fuelio 픽스처를 가져온 뒤 같은 파일을 다시 고르고 바로 `Import 8 records`.
   - 기대: 중복 0건 추가, 아니면 최소한 중복 경고.
   - 실제: 같은 이름 "Test Roadster" 차량이 하나 더 생기고 8건이 다시 들어간다. 기존 차량을 직접 고르면 0건 추가로 정상이다.
   - 증거: `shots/08-reimport-default-target.png`, `shots/08-reimport-default-garage.png`, `dumps/s08-observations.json`(`reimport_default_*`)
5. 사소 과거 날짜 주유의 주행거리가 이후 기록보다 커도 경고가 없다.
   - 재현: Cabin Golf(이후 기록 22,100~24,800 km)에 2026-06-01, 32,100 km, 40 L 입력.
   - 기대: 이후 기록보다 크다는 인라인 경고.
   - 실제: 경고 없이 저장되고 토스트 "0.5 L/100 km this tank", Garage Last tank 0.5, Average 2.6으로 바뀐다.
   - 증거: `shots/03b-backdated-high-odometer-no-warning.png`, `shots/03b-garage-after-backdated.png`, `dumps/s03b-observations.json`
6. 사소 연비 차트에 값 축과 점 값이 없다. 0.2 mpg 차이가 급경사로 보이고, 탱크별 연비는 저장 토스트와 Garage의 마지막 탱크 말고는 다시 볼 곳이 없다(History에도 없음). 증거: `shots/07-stats-camry-12m-bottom.png`, `shots/03-stats-golf-12m.png`
7. 사소 입력 오류가 보이는데도 첫 Save 전까지 저장 버튼이 활성이다(설계: 저장 비활성). 누르면 저장되지 않고 그때 비활성된다. 증거: `shots/03-err-lower-odometer.png`, `dumps/s03-observations.json`
8. 사소 양·총액·단가를 모두 넣으면 입력한 단가가 말없이 총액÷양으로 바뀐다(2026-08-10, 1.55 입력 → 1.6 저장). 증거: `dumps/s03-observations.json`의 `stored_fuel`
9. 사소 기록이 있는 차량의 통화를 바꾸면 지난 금액이 변환 없이 새 통화로 표시된다($42.00 → €42.00). 경고가 없다. 증거: `shots/02b-currency-change-no-warning.png`, `dumps/s02b-observations.json`
10. 사소 정비 카드 문구: Overdue 카드에 "Around Dec 2, 2026"(오늘), Not logged yet 카드에 같은 문구 두 번, Not set 카드 제목과 버튼이 같은 "Set a reminder". 증거: `shots/05-card-tire_rotation.png`, `shots/05-card-brake_fluid.png`, `shots/01-garage-vehicle-only.png`
11. 사소 범용 CSV 열 지정 화면에서 선택된 칩이 가로 스크롤 밖에 있어 보이지 않고, Full tank 반전과 missed 열 지정이 드러나지 않는다. 증거: `shots/08-generic-map.png`
12. 사소 월별 비용 막대가 비용 없는 달을 건너뛰고, 전체 기간에서 2025년 12월과 2026년 12월이 모두 "Dec"로만 표시된다. 증거: `dumps/s07-observations.json`(`camry_0.costs_card`)
13. 사소 복원 직후 백업 행이 "Not backed up yet"으로 돌아간다. 증거: `dumps/s09-observations.json`(`backup_row_after_restore`)
14. 사소 광고 동의가 없을 때도 이력서 확인창이 "A short ad plays first"라고 안내한다(실제로는 광고 없이 생성). 증거: `dumps/s10-observations.json`(`noconsent_*`)
15. 사소 가져온 기록의 단가가 반올림되지 않아 CSV에 1.5151515151515151처럼 나간다. 증거: `dumps/export-odomark-fuel.csv`
16. 사소 연비 표시 소수 자리가 일정하지 않다("7 L/100 km" 대 "6.6 L/100 km"). 증거: `dumps/s03-observations.json`(`fills[1]`)

웹에서 판단하지 않은 것: 실제 AdMob 4종 표시, UMP 동의 화면, 알림 발송, PDF 렌더링과 공유 시트, 기기 파일 선택기는 AC-8 실기기 항목으로 남긴다.

## 수정·재확인·남은 문제

구현자 수정(재확인 대상 SHA는 아래 커밋):

| 문제 | 수정 | 확인 |
|---|---|---|
| 1. 알림 거부 안내 | 시트를 열 때 권한을 묻지 않고 읽어 거부면 안내를 바로 보인다. 저장할 때 거부되면 "Reminder saved" 대신 거부 안내 문구를 토스트로 보이고, 긴 토스트는 7초 유지한다(`ReminderSheet.tsx`, `Feedback.tsx`). | 재확인 요청 |
| 2. History 차량 칩 늘어짐 | 차량 칩 가로 ScrollView에 `flexGrow: 0, flexShrink: 0`(`VehicleSwitcher.tsx`). | 구현자 확인: 390x844와 360x640에서 칩 줄 높이 60pt 이하 |
| 3. 연비 빈 상태 문구 | 가득 구간 1개부터 차트를 그려 "가득 주유 2번" 문구와 실제 조건을 맞춘다(`StatsScreen.tsx`). | 재확인 요청 |
| 4. 재가져오기 중복 | 파일의 차량 이름과 같은 차량이 있으면 그 차량을 기본 대상으로 고른다(`ImportSheet.tsx`). | 재확인 요청 |
| 5. 이후 기록보다 큰 주행거리 | `nextOdometer`와 `higher_than_next` 오류를 추가하고 주유·정비 시트에 연결, 15개 언어 문구(`garage.ts`, `validation.ts`, 단위 테스트 2건). | 단위 테스트 통과, 재확인 요청 |
| 6. 연비 차트 값 축 | 위·아래 격자선에 값 라벨을 넣고, 범위에 최소 폭(최댓값의 20%)을 둬 작은 차이가 급경사로 보이지 않게 한다(`Charts.tsx`). | 재확인 요청 |
| 7. 오류 중 Save 활성 | 입력 오류가 보이는 순간 Save를 비활성한다(주유·정비 시트). | 재확인 요청 |
| 9. 통화 변경 안내 | 금액 기록이 있는 차량의 통화를 바꾸면 "지난 금액은 환산되지 않음" 안내를 보인다(15개 언어). | 재확인 요청 |
| 10. 정비 카드 문구 | Overdue에서 추정 날짜 줄을 숨기고, Not logged yet 카드는 행동 문장만 두고, Not set 카드 제목을 "Get told when service is due"로 바꾼다(`GarageScreen.tsx`). | 재확인 요청 |
| 12. 월별 비용 막대 | 비용 없는 달도 0 막대로 채우고(`monthlyCosts`, 단위 테스트), 연도를 넘으면 월에 두 자리 연도를 붙이며, 라벨 겹침을 막는다. | 단위 테스트 통과, 재확인 요청 |
| 13. 복원 뒤 백업 행 | 백업 파일에 그날 백업일을 먼저 기록한다(`SettingsScreen.tsx`). | 재확인 요청 |
| 15. 가져온 단가 자릿수 | 가져올 때 단가를 소수 셋째 자리로 반올림(`import/index.ts`, 단위 테스트). | 단위 테스트 통과 |
| 16. 연비 소수 자리 | 연비를 항상 소수 한 자리(100 이상은 정수)로 표시(`format.ts`의 `economy`). | 구현자 QA 흐름 72건 통과 |

이번에 고치지 않고 남기는 사소한 문제와 이유:

- 8. 양·총액·단가를 모두 넣으면 단가가 총액÷양으로 바뀜: 세 값이 서로 맞지 않을 때 무엇을 믿을지는 설계 판단이 필요하다. 저장값은 영수증 총액과 양에 맞으므로 데이터 손상은 없다.
- 11. 범용 CSV 열 지정 화면의 선택 칩 가시성: 자동 지정 결과와 미리보기 건수로 반영 전에 확인할 수 있다. 다음 개선 후보로 남긴다.
- 14. 광고 동의가 없을 때 이력서 확인창 문구: 실제로는 광고 없이 문서가 만들어져 사용자가 손해 보지 않는다. 다음 개선 후보로 남긴다.

검수자 재확인:

- 시작·종료 시각·실제 후보 SHA: 2026-12-02T16:46:05Z ~ 2026-12-02T16:56:01Z, `d5e9b739b22308663f8eafce05b416cdc136ef6b` (작업 트리 clean, 서버 `http://localhost:8091`)
- 방법: 1회차와 같은 검수자 스크립트로 1~9번 여정을 새 후보에서 처음부터 다시 실행했다(빈 저장소 → 차량 2대 → 주유 13건 → 정비·비용 → 정비 예정 → History → Stats → 가져오기 → 백업·복원·전체 삭제). 의도적으로 바뀐 단계만 고쳤다. 예를 들어 오류가 보일 때는 Save 비활성 여부를 먼저 읽고 손가락처럼 좌표를 눌러 저장되지 않는지 확인했다. 증거는 `scratchpad/qa/round-1/recheck/`(`scripts/`, `shots/`, `dumps/`, `logs/`)에 있고, 아래 파일 이름은 이 폴더 기준이다. 브라우저 콘솔 오류는 0건이다.

| 문제 | 재확인 결과·증거 | 판정 |
|---|---|---|
| 1. 알림 거부 안내 (주요) | `?notify=denied`에서 새 규칙을 Notify me 켠 채 저장하면 "Notifications are off for Odomark. Turn them on in system settings; the reminder still shows on the Garage screen." 토스트가 뜬다. 5초 뒤에도 남아 있고 8초 뒤 사라진다. 같은 세션에서 그 규칙을 다시 열거나 새 규칙 시트를 열면 스위치를 건드리지 않아도 안내가 바로 보인다. 권한을 아직 묻지 않은 첫 시트에는 안내가 없는데, 거부된 적이 없으므로 맞다. 360x640 다크에서도 같다. 증거: `shots/05-denied-after-save.png`, `shots/05-denied-edit-open-message.png`, `shots/05-denied-new-sheet-open-message.png`, `shots/05-denied-after-save-dark-360.png`, `dumps/s05-observations.json`(`denied_*`) | 통과 |
| 2. History 차량 칩 늘어짐 (주요) | 차량 칩 높이 40pt, 필터 줄 y=108이다. 390x844 라이트·다크에서 기록 6~7행, 360x640 라이트·다크에서 3~4행이 완전히 보인다(1회차 320pt·1.5행). Garage·Stats 칩도 40pt로 그대로다. 증거: `shots/06-history-camry-390-light.png`, `shots/06-history-camry-360-light.png`, `shots/06-history-camry-390-dark.png`, `shots/06-history-camry-360-dark.png`, `shots/06-history-golf-*.png`, `dumps/s06-observations.json`(`layout_*`) | 통과 |
| 3. 연비 빈 상태 문구 | 가득 주유 2건(구간 1개)인 Camry에서 점 1개, 평균선, 값 축이 있는 차트가 나온다. 가득 주유가 없는 Golf만 "Economy needs two full-tank fill-ups"를 보여 Garage와 모순이 없다. 증거: `shots/07-stats-empty-camry-one-tank.png`, `shots/07-stats-empty-golf.png` | 통과 |
| 4. 재가져오기 중복 | 같은 Fuelio 파일을 다시 골라 대상을 건드리지 않고 반영하면 "Imported 0 records. 8 were already here and were skipped."가 뜨고 차량·기록 수가 그대로다(1회차는 차량 1대, 기록 8건 중복). 기본 대상은 Test Roadster로 선택되어 있다. 첫 가져오기는 New vehicle 그대로다. 증거: `shots/08b-reimport-default-target-visible.png`, `dumps/s08-observations.json`(`reimport_default_*`), `dumps/s08b-observations.json` | 통과 |
| 5. 이후 기록보다 큰 주행거리 | Golf에 2026-06-01, 32,100 km를 넣으면 "Higher than a later reading (22,100 km)"가 뜨고 Save가 비활성된다. 눌러도 저장 0건이다. 21,900 km로 고치면 저장된다. 정비 시트(Camry 2026-10-10, 47,000 mi)도 "Higher than a later reading (45,560 mi)"와 저장 0건이다. 증거: `shots/03b-backdated-high-odometer-warning.png`, `shots/03b-service-higher-than-next.png`, `dumps/s03b-observations.json` | 통과 |
| 6. 연비 차트 값 축 | 위·아래 격자선에 값 라벨이 붙는다(Camry 35.5 / 27.3 mpg (US), Golf 7.3 / 5.5 L/100 km). 31.3 → 31.5 차이가 거의 수평으로 보여 급경사 착시가 없어졌다. 라벨은 평균선, 점, 날짜 축과 겹치지 않는다(390, 360, 다크). 증거: `shots/07-economy-chart-camry-all.png`, `shots/07-economy-chart-golf-all.png`, `shots/07-stats-camry-360x640-costs.png`, `shots/07-stats-camry-dark.png` | 통과 |
| 7. 오류 중 Save 활성 | 직전보다 낮은 주행거리를 넣고 음수·문자를 넣자마자 Save가 비활성되고(`lower_odo_disabled_before_tap`, `negative_disabled_before_tap` = true), 눌러도 저장 0건이다. 빈 시트에서 첫 Save는 눌러져 Required를 보이고, 고친 뒤에는 다시 활성된다. 증거: `shots/03-err-lower-odometer.png`, `shots/03-err-negative-values.png`, `dumps/s03-observations.json`(`errors`) | 통과 |
| 9. 통화 변경 안내 | 기록이 있는 Camry에서 EUR을 고르면 통화 칸 아래 "Past amounts keep their numbers. Changing the currency doesn't convert them."이 보인다. 증거: `shots/02b-currency-change-no-warning.png`, `dumps/s02b-observations.json` | 통과 |
| 10. 정비 카드 문구 | Overdue 카드는 "328 mi over / Last done Dec 1, 2025"로 날짜 줄이 없다. Not logged yet 카드는 상태 표시와 "Log a Brake fluid service to start counting."만 있다. Not set 카드 제목은 "Get told when service is due", 버튼은 "Set a reminder"다. 나머지 카드 수치와 알림 계획(Dec 15, 2026과 Jun 15, 2027의 09:00, 정비 뒤 Jan 1, 2028 추가)은 1회차와 같다. 증거: `shots/05-card-tire_rotation.png`, `shots/05-card-brake_fluid.png`, `shots/01-garage-vehicle-only.png`, `dumps/s05-observations.json` | 통과 |
| 12. 월별 비용 막대 | Camry 전체 기간은 13개월(Dec 25 ~ Dec 26), Golf 전체 기간은 12개월(Nov 25 ~ Oct 26)로 빈 달이 0 막대로 채워져 시간 간격이 고르다. 손계산 월별 합계와 총액 $920.78, CA$538.06이 일치한다. 연도를 넘으면 "Dec 25", "Dec 26"처럼 연도가 붙는다. 새 사소 문제 A, B가 있다. 증거: `shots/07-cost-chart-camry-all.png`, `shots/07-cost-chart-golf-all.png`, `dumps/s07-observations.json` | 통과 |
| 13. 복원 뒤 백업 행 | 백업 파일 `settings.lastManualBackupIso`가 2026-12-02이다. 복원 직후 행이 "Last backup Dec 2, 2026"이다. 백업 payload와 백업 직전 상태의 차이는 이 값 하나뿐이다. 증거: `dumps/backup.json`, `dumps/s09-observations.json`(`backup_row_after_restore`) | 통과 |
| 15·16. 단가 반올림, 연비 소수 | 가져온 단가가 1.515, 1.548로 저장되고 CSV에도 그렇게 나간다. 토스트는 "7.0 L/100 km", Garage는 "75.0 mpg (US)"처럼 소수 한 자리다. 증거: `dumps/export-odomark-fuel.csv`, `dumps/s03-observations.json`(`fills`), `dumps/s06-observations.json` | 통과 |
| 회귀: 주유 저장 | 1회차와 같은 주유 13건의 저장값(날짜, 주행거리, 양, 총액, 단가, 가득·누락)이 1회차와 완전히 같다. Garage 카드(5.8, 0.9 better, 평균 6.5 / 31.5, 0.2 better, 31.4), 주행거리 추정(26,271 km, 46,328 mi), Stats aria-label(6.4 / 6.3 / 6.5), 기간별 총액과 km당 비용이 1회차·손계산과 같다. History 편집·삭제와 필터 결과도 1회차와 같다. 증거: `dumps/s03-observations.json`, `dumps/s06-observations.json`, `shots/03-garage-golf-after-10.png` | 통과 |
| 회귀: 정비·비용 저장 | 정비 3건, 다음 정비 알림 제안, 규칙 미리보기, 비용 2건, 취소, 편집, 삭제의 토스트와 저장값이 1회차와 같다. 증거: `dumps/s04-observations.json`, `shots/04-*.png` | 통과 |
| 회귀: Stats 차트 | 기간별 aria-label 총액과 최고 월, 마일·km당 비용이 1회차와 같다. 달 수만 빈 달이 포함된 만큼 늘었다(Camry 12개월 5 → 7개월, 전체 6 → 13개월). 증거: `dumps/s07-observations.json`, `shots/07-stats-*.png` | 통과 |
| 회귀: 가져오기 | 빈 파일, 텍스트, PNG 오류 문구, Fuelio·범용 CSV 미리보기 문구, 반영 건수, 기존 차량 지정 재가져오기 0건이 1회차와 같다. Roadster 64.2 mpg (UK), Civic 4.5 L/100 km도 같다. 증거: `dumps/s08-observations.json`, `shots/08-*.png` | 통과 |
| 회귀: 백업·복원·전체 삭제 | CSV 3종의 행 수와 헤더가 같다. 복원 결과는 백업 payload와 같고, 새로고침 뒤에도 유지된다. 전체 삭제와 손상 데이터 복구 화면도 1회차와 같다. 증거: `dumps/s09-observations.json`, `shots/09-*.png` | 통과 |

재확인 중 새로 찾은 사소한 문제(이번 수정과 함께 생겼거나 드러남, 출시 차단 아님):

- A. 비용 막대 라벨이 가장 큰 달을 빼먹는다.
  - 재현: Camry → Stats → 12 months 또는 6 months. 390x844와 360x640, 라이트·다크 모두 같다.
  - 실제: x축에 Jun, Aug, Sep, Oct, Dec만 나오고 $657.79 막대(November) 아래에 달 이름이 없다.
  - 원인 추정: `pickAxisLabels`는 마지막 라벨이 오른쪽 끝에 붙는다고 보고 겹침을 계산하지만, `labelX`는 막대 가운데에 그린다. 그래서 겹치지 않는 Nov를 뺀다.
  - 증거: `shots/07-stats-camry-dark.png`, `shots/07-stats-camry-360x640-costs.png`
- B. "Dec 25", "Oct 26" 같은 월·두 자리 연도 라벨이 같은 화면 연비 차트의 날짜 라벨("Oct 20" = 10월 20일)과 같은 모양이라 날짜로 읽힐 수 있다. "Dec '25"처럼 표기하면 구분된다. 증거: `shots/07-cost-chart-camry-all.png`, `shots/07-economy-chart-camry-all.png`
- C. 구간 1개 차트의 스크린 리더 문구가 "Fuel economy over 1 tanks from Oct 20, 2026 to Oct 20, 2026"이다. `stats.economySummary`에 `_one` 변형이 없다. 증거: `dumps/s07-observations.json`(`empty_camry_one_segment.economy_aria`)
- D. 재가져오기 때 자동으로 고른 대상 칩(Test Roadster)이 시트 아래로 밀려 스크롤 전에는 보이지 않는다. 버튼은 "Import 8 records"인데 실제로는 8건 모두 중복으로 건너뛰어 0건이 들어간다. 데이터 문제는 없다. 증거: `shots/08b-reimport-default-target-visible.png`, `dumps/s08-observations.json`(`reimport_default_toast`)

남은 gate:
- 웹 스텁은 권한 상태를 페이지 세션 안에서만 기억한다. 그래서 앱을 다시 연 뒤 시트를 열자마자 거부 안내가 보이는지는 실제 OS 권한을 읽는 기기에서만 확인된다. AC-8 실기기 항목(알림 권한·발송)에 함께 둔다. 실제 AdMob, UMP, PDF 렌더링과 공유 시트도 1회차와 같이 AC-8에 남는다.
- 구현자가 남긴 8, 11, 14번은 사소로 유지한다.

1회차 최종 판정(재확인 반영):

- 기능 판정: passed
- UX 판정: passed (주요 2건 해소, 새 문제 A~D는 사소)

구현자 후속 수정(재확인의 새 사소 문제, 2회차 검수자가 함께 본다):

- A. 라벨 고르기가 각 라벨을 실제로 그리는 위치로 겹침을 계산하고, 금액이 붙는 가장 큰 막대의 달을 먼저 고른다(`Charts.tsx`). Camry 전체 기간에서 Nov가 보인다.
- B. 연도를 넘는 기간은 첫 막대와 1월 막대에만 네 자리 연도를 붙인다("Dec 2025", "Jan 2026"). 나머지 달은 달 이름만 쓴다.
- C. 구간이 1개면 별도 문구 `stats.economySummarySingle`("Fuel economy for one tank on {{date}}: {{value}}.")을 15개 언어로 읽는다.
- D. 가져오기 대상 고르기를 "Found in the file" 바로 아래로 올리고, 고른 차량에 대해 미리 병합해 본 중복 건수를 "Already in this vehicle and skipped: N"으로 보인다. 버튼은 새로 들어갈 건수만 세고 0건이면 비활성이다. "Nothing in this file could be imported."는 파일 자체에 기록이 없을 때만 보인다.
- 확인: `pnpm run check` 통과(i18n 15개 언어 x 329키), 구현자 QA 흐름 73건 통과, 검수자 스크립트 s07·s08b 재실행 화면 확인.
