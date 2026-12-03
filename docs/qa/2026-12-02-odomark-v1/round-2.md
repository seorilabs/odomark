# 재설계 UI 검수 2

새 화면·UI 개편(`test-plan.json`의 `redesign: true`, L3) 두 번째 회차 기록이다. 1회차는 [round-1.md](round-1.md)이며 기능·UX 모두 통과했다. 이 회차는 1회차가 정상 흐름 위주로 본 것과 달리 오류, 취소, 복구, 작은 화면, 큰 글자, 긴 번역, 키보드와 접근성을 본다. 3회차는 이 회차가 끝난 뒤 따로 계획한다.

## 실행 전 계획

- 설계 ID·조건 ID·후보 SHA·변경점: `2026-12-02-odomark-v1`, AC-5·AC-7, `2965ebf372dab06e7a897599e9d952537d6b07e2`. 1회차 후보(`6acefd8`) 이후 1회차 주요 2건과 사소 13건 수정, 재확인에서 나온 사소 A~D 수정(round-1.md의 "구현자 후속 수정").
- 계획 작성 시각·실행 순서·통과 기준: 2026-12-03 작성. 아래 표의 순서대로 실행한다. 기능과 UX 각각 "주요 결함 없음"이면 통과다. 주요 결함은 기록이 틀리게 저장되거나 사라짐, 숫자가 틀림, 사용자가 다음 행동을 알 수 없음, 핵심 작업을 끝낼 수 없음, 키보드나 스크린 리더로 핵심 작업을 끝낼 수 없음을 뜻한다. 사소한 문구·배치 문제는 개선 제안으로 남기고 판정에 반영하지 않는다.
- 구현자·다른 리뷰 에이전트·페르소나·필요 시 UX 전문가: 구현자 `odomark-author-agent`. 검수자 `odomark-review-round-2`(1회차 검수자와 다른 새 리뷰 에이전트, 구현 대화 내용을 받지 않음). 페르소나: 작은 저가 Android 폰을 쓰는 독일 운전자(큰 글자 설정, 쉼표 소수), 화면 낭독기와 키보드로 쓰는 사용자, 입력 도중 마음을 바꾸는 사용자.
- 실제 환경·격리 계정·데이터·저장 경로: RN Web 개발 서버 `http://localhost:8091`(후보 SHA 작업 트리, Expo dev). 공용 Playwright Chromium, 항목마다 새 브라우저 컨텍스트(빈 localStorage, 키 접두사 `odomark.web.kv.`). 뷰포트 320x568, 360x640, 390x844. 큰 글자는 `html { zoom: 1.3 }`으로 근사한다. 언어 `?lang=en`, `?lang=de`, `?lang=pl`, `?lang=ko`. 가져오기 파일은 `packages/product-core/tests/fixtures/`. 증거는 `scratchpad/qa/round-2/`에 저장하고 검수 뒤 NAS로 옮긴다.
- 핵심 기능 전체 목록: `vehicles-and-garage-home`, `fuel-log-and-economy`, `service-and-expense-log`, `history-timeline`, `stats-charts`, `reminders-and-notifications`, `csv-import`, `local-data-backup-export`, `service-history-pdf`, `ads-and-consent`, `startup-settings-i18n`.
- 이어받는 영향 없는 기반 기능: 없음(첫 출시).

웹 검수 런타임의 한계: 1회차와 같다. 광고는 자리표시자와 가드 판정 기록(`window.__odomarkAds`), 알림은 예약 계획 기록(`window.__odomarkNotifications`), PDF는 HTML 다운로드(`window.__odomarkLastExport`)로 대체된다. `zoom`은 Android 글꼴 크기 설정을 근사할 뿐 같지 않다. 실제 AdMob, UMP, 알림 발송, PDF, 시스템 글꼴 배율, TalkBack은 AC-8과 별도 기록 대상이다.

| 항목 | 기능 기대 결과 | UX 기대 결과 | 오류·복구 재현 | 남길 증거 |
|---|---|---|---|---|
| 1. 입력 취소와 이탈 (`fuel-log-and-economy`, `service-and-expense-log`, `vehicles-and-garage-home`) | 시트를 X, 바깥 누름, Escape로 닫으면 저장 0건이고 다시 열면 빈 시트다. 저장을 빠르게 두 번 눌러도 1건만 저장된다 | 입력을 버리는 행동이 예상과 같다. 실수로 많이 입력한 내용을 잃는 경로가 있으면 기록한다 | 입력 중 새로고침, 입력 중 탭 전환 | 저장 건수 덤프, 스크린샷 |
| 2. 잘못된 입력과 경계값 (`fuel-log-and-economy`, `service-and-expense-log`, `reminders-and-notifications`) | 0, 음수, 아주 큰 수(주행거리 9,999,999), 소수 자리 많은 수, 미래 날짜, 쉼표 소수(`de`에서 "45,5")가 막히거나 맞게 저장된다 | 오류 문구가 칸 옆에 보이고 고치면 바로 사라진다 | 오류를 고친 뒤 저장 성공 | 저장값 덤프, 스크린샷 |
| 3. 차량 삭제·보관과 연쇄 영향 (`vehicles-and-garage-home`, `history-timeline`, `stats-charts`) | 기록이 있는 차량을 지우면 확인을 거치고 그 차량의 기록·규칙·알림 계획만 사라진다. 마지막 차량을 지우면 첫 화면으로 돌아간다 | 무엇이 함께 지워지는지 미리 안다 | 확인창 Cancel | 덤프, `__odomarkNotifications`, 스크린샷 |
| 4. 작은 화면 320x568과 360x640 (전체 화면) | Garage, History, Stats, Settings, 입력 시트 7개, 가져오기 단계 4개, 확인창에서 버튼이 잘리거나 가려지지 않고 끝까지 스크롤된다 | 핵심 버튼이 손가락 크기(44pt 이상)이고 글자가 의미 없이 잘리지 않는다 | 키보드가 열린 상태를 대신해 높이 568에서 마지막 칸과 Save 접근 | 스크린샷 |
| 5. 큰 글자(zoom 1.3) | 4번과 같은 화면에서 겹침과 잘림이 없다 | 숫자와 단위가 줄바꿈으로 갈라지지 않는다 | — | 스크린샷 |
| 6. 긴 번역 `de`, `pl`과 `ko` | 360x640에서 탭 이름, 카드 제목, 버튼, 차트 라벨, 토스트, 확인창이 잘리거나 겹치지 않는다. 날짜·숫자·통화 형식이 언어에 맞다 | 번역이 화면 목적과 맞고 영어가 섞여 나오지 않는다 | — | 스크린샷 |
| 7. 키보드 | Tab으로 탭 바, 카드 버튼, 시트 칸과 Save에 차례대로 이동하고 Enter·Space로 누를 수 있다. 시트가 열리면 포커스가 시트 안으로 가고 닫히면 연 버튼으로 돌아간다 | 포커스 위치가 보인다 | Escape로 시트·확인창 닫기 | 포커스 순서 기록, 스크린샷 |
| 8. 접근성 이름과 상태 | 아이콘만 있는 버튼, 칩, 스위치, 차트, 카드에 읽을 이름과 선택·켜짐 상태가 있다. 토스트와 오류가 낭독 영역(aria-live 또는 alert)으로 전달된다 | 라이트·다크에서 본문과 보조 글자 대비가 4.5:1 이상, 큰 글자 3:1 이상이다 | — | 접근성 트리 덤프, 대비 계산표 |
| 9. 저장 실패와 복구 (`local-data-backup-export`) | 저장소 쓰기가 실패하면(localStorage `setItem` 예외 주입) 사용자가 알고 입력이 사라지지 않는다. 손상 데이터 복구 화면에서 백업 복원과 새로 시작이 동작한다 | 다음 행동이 보인다 | 예외 해제 뒤 다시 저장 | 스크린샷, 덤프 |
| 10. 가져오기 오류와 취소 (`csv-import`) | 각 단계(파일 선택, 차량 선택, 열 지정, 미리보기)에서 닫거나 뒤로 가면 상태가 변하지 않는다. 열 지정에서 필수 열을 빼면 미리보기가 막힌다. Drivvo 여러 차량 파일에서 차량을 고를 수 있다 | 막히는 이유가 보인다 | 다른 파일 다시 고르기 | 덤프, 스크린샷 |
| 11. 1회차 재확인 사소 A~D | 비용 막대에 금액이 붙는 가장 큰 달의 이름이 보인다. 연도를 넘는 기간에서 달 라벨이 날짜로 읽히지 않는다. 구간이 1개인 연비 차트 낭독 문구가 자연스럽다. 같은 파일 재가져오기에서 대상과 중복 건수가 보이고 새 기록이 없으면 버튼이 꺼진다 | — | — | 스크린샷, aria-label |

## 실행 후 관찰·판정

- 시작·종료 시각·실제 후보 SHA: 2026-12-02T17:07:48Z ~ 2026-12-02T17:45:45Z(KST 2026-12-03 02:07:48 ~ 02:45:45), `2965ebf372dab06e7a897599e9d952537d6b07e2`. 저장소 HEAD는 계획 커밋 `09df002`이고, 시작과 끝에 `git diff 2965ebf HEAD -- apps packages`가 비어 있고 `apps/`·`packages/`에 커밋되지 않은 변경이 없음을 확인했다. 검수 도중 작업 트리에 `play-store/google-play.config.json` 수정이 생겼지만 검수자가 만든 것이 아니고 앱 코드 밖이라 웹 실행에 영향이 없다. 개발 서버 `http://localhost:8091`은 내내 200을 돌려줬고 검수자는 서버를 건드리지 않았다.
- 검수 환경: 공용 Playwright 1.63.0 Chromium 153(headless), 항목마다 새 브라우저 컨텍스트, 화면 배율 2. 언어별 로캘과 시간대는 en-US·America/New_York, de-DE·Europe/Berlin, pl-PL·Europe/Warsaw, ko-KR·Asia/Seoul이다(앱의 오늘은 ko만 2026-12-03, 나머지는 2026-12-02). 뷰포트 320x568, 360x640, 390x844와 다크, 큰 글자 근사 `html { zoom: 1.3 }`을 썼다. 데이터는 검수자 시드를 localStorage에 넣었다: Daily Golf(km, L, EUR, 주유 21건, 정비 3건, 비용 3건, 규칙 4개), Camper Van(mi, US gal, USD, 주유 6건), Weekend Roadster(가득 주유 2건, 연비 구간 1개). de·pl·ko에서는 첫 차량 이름을 "Familienkombi Diesel 2019"로 길게 했다. 스크립트와 증거는 `scratchpad/qa/round-2/`의 `scripts/`, `shots/`(402장), `contact/`(모아보기), `dumps/`, `logs/`, `files/`(검수용 백업과 CSV)에 있다. 브라우저 콘솔 오류는 9번에서 검수자가 일부러 넣은 저장소 예외와 손상 백업에서 난 것 말고는 0건이다. 1회차에서 고친 항목은 11번 A~D만 다시 봤다.

| 항목 | 실제 관찰·증거 | 기능/UX 문제·사용자 영향 | 수정 제안 | 판정 |
|---|---|---|---|---|
| 1. 입력 취소와 이탈 | 차량, 주유, 정비, 비용, 규칙 시트 5종을 각각 X, 바깥 누름, Escape로 닫으면 저장 0건이고 다시 열면 칸이 비어 있다. 차량과 주유를 편집하다 닫으면 값이 그대로다. Save를 같은 자리에서 빠르게 두 번 누르면 5종 모두 1건만 저장된다. 입력 중 새로고침하면 시트와 입력이 사라지고 저장 0건이다. 시트가 열린 동안 탭 바는 배경막과 시트 Save에 가려 누를 수 없다(탭 바 자리를 누르면 그 위의 Save가 눌린다). 증거: `dumps/s01-observations.json`, `shots/01-after-reload-while-typing.png`, `shots/01-after-tab-tap-while-typing.png`, `shots/01-vehicle-double-tap-lands-on-tab.png` | 사소: 두 번째 누름이 닫힌 시트 아래의 탭 바로 떨어져 화면이 바뀐다(차량 저장 뒤 Stats로 이동). 사소: 여러 칸을 채운 시트도 X, 바깥 누름, Escape에서 확인 없이 버려진다. | 저장 직후 닫힘 애니메이션 동안 배경막이 터치를 받게 한다. 입력이 있는 시트를 닫을 때 "입력한 내용을 버릴까요?"를 묻는다. | 통과 |
| 2. 잘못된 입력과 경계값 | de에서 Menge "45,5"는 45.5, Gesamtpreis "80,08"은 80.08로 저장되고 단가 안내 "Berechnet: 1,76 € / L"이 맞다. 주행거리·양의 0, 음수, "abc"는 칸 아래 오류와 함께 저장이 막힌다. 미래 날짜는 달력에서 비활성(`aria-disabled`)이라 눌러도 바뀌지 않는다. 오류를 고치면 문구가 바로 사라지고 저장된다. 정비 항목 없이 저장하면 "Wähle mindestens einen Punkt aus". 증거: `dumps/s02-observations-de.json`, `dumps/s02b-observations.json`, `shots/02-de-second-fill-fixed.png`, `shots/02-de-calendar-future.png` | 주요: 천 단위 기호를 넣은 숫자가 1,000분의 1 값으로 저장된다(문제 2). 사소: 9,999,999 km가 경고 없이 저장된다(문제 11). 규칙 개월 "0,4"가 0개월로 저장된다(문제 10). 비용 -3, 규칙 거리 0, 연식 1800에서 오류가 보이는데 Save가 켜져 있다(문제 9). 360x640에서 규칙 칸 오류가 footer에 가린다(문제 15). | 주행거리는 정수 칸으로 보고 언어의 묶음 기호를 지운 뒤 읽는다. 금액은 언어의 소수 기호만 소수점으로 인정하고, 다른 기호 뒤에 숫자가 정확히 3자리면 묶음 기호로 읽거나 모호하다고 막는다. | 실패 |
| 3. 차량 삭제·보관과 연쇄 영향 | 확인창 "Delete Daily Golf? All fill-ups, services, costs and reminders for this vehicle will be erased." Cancel이면 아무것도 바뀌지 않고 시트가 남는다. Delete면 Daily Golf의 주유·정비·비용·규칙만 지워지고 다른 두 차량의 기록은 원래와 완전히 같다. 알림 계획에서 `vA:rA0`만 빠지고 `vB:rB0`은 남는다. 선택 차량은 Camper Van, 토스트 "Vehicle deleted", History와 Stats도 남은 차량 기준이다. Settings에서 나머지 두 대를 지우면 알림 계획은 []이고 Garage 탭과 새로고침 뒤 화면은 첫 화면이다. 보관 기능은 화면에 없다(모델의 `archived`만 있음). 증거: `dumps/s03-observations.json`, `shots/03-delete-confirm.png`, `shots/03-after-delete-last-vehicle.png`, `shots/03-garage-tab-after-delete-last.png` | 사소: 마지막 차량을 지워도 Settings 화면에 머물러 계획의 "첫 화면으로 돌아간다"와 다르다. 확인창이 지워질 건수를 말하지 않고 백업을 권하지 않는다(문제 12). | 마지막 차량 삭제 뒤 Garage 탭으로 옮긴다. 확인창에 "주유 21건, 정비 3건, 비용 3건, 알림 4개"와 백업 권유를 넣는다. | 통과 |
| 4. 작은 화면 320x568과 360x640 | 320x568, 360x640, 360x640 다크에서 Garage, History, Stats, Settings, 시트 7종(차량, 기록 추가, 주유, 정비, 비용, 규칙, 가져오기), 가져오기 4단계, 확인창 2종(시트 위, 단독)을 맨 위와 맨 아래에서 찍었다. 잘린 글자와 가로 넘침이 0건이고 시트 footer의 Save와 Delete는 항상 화면 안에 있다. 높이 568에서도 마지막 칸(Note)까지 스크롤되고 Save를 누를 수 있다. 증거: `contact/04-*.png`, `dumps/s04-04-320.json`, `dumps/s04-04-360.json`, `dumps/s04-04-360dark.json` | 사소: 모든 칩이 40pt, 320에서 달력 날짜 칸이 38x44로 계획의 44pt보다 작다(문제 16). History 행에서 숫자와 단위가 줄바꿈으로 갈라진다("40"과 "L", `shots/04-320-history.png`). 다크에서 꺼진 스위치가 거의 보이지 않는다(문제 8). 가져오기 열 지정 단계는 뒤로 버튼이 없고 선택된 열 칩이 가로 스크롤 밖에 있다(1회차 #11과 같음). | 칩 `minHeight` 44 이상 또는 `hitSlop`. 숫자와 단위 사이를 줄바꿈 없는 공백(U+00A0)으로 잇는다. | 통과 |
| 5. 큰 글자(zoom 1.3) | 320x568과 360x640에서 4번과 같은 화면을 모두 찍었다. 겹침과 가로 넘침은 없고 footer 버튼은 화면 안에 있다. 증거: `contact/05-*.png`, `dumps/s04-05-320z.json`, `dumps/s04-05-360z.json` | 사소: 숫자와 단위가 갈라진다("54,560"과 "km", `shots/05-360z-history.png`). 확인창 버튼이 "Cance"와 "l"로 단어 중간에서 끊긴다(320). 차량 시트 Make·Model 칸 높이가 어긋나고 값이 "Volkswage"로 잘린다(320). History가 한 화면에 약 1행(320), 2행(360)만 보인다(문제 15). | 확인창 버튼을 좁은 폭에서 세로로 쌓는다. 차량 시트 Make·Model을 좁은 폭에서 한 줄에 하나씩 둔다. | 통과 |
| 6. 긴 번역 de, pl, ko | 360x640에서 전 화면, 시트, 가져오기, 확인창, 토스트를 찍었다. 잘림과 겹침이 없다. 형식: de "2. Dez. 2026", "54.863 km", "1.240,00 €", "5,4 L/100 km", 차트 "Dez. 2025". pl "2 gru 2026", "54 863 km", "1240,00 €", "gru 2025". ko "2026년 6월 5일", "54,897 km". 토스트: de "Tankvorgang gespeichert · 5,7 L/100 km bei dieser Füllung", pl "Zaimportowane wpisy: 8", ko "기록 8건을 가져왔어요". 알림 꺼짐 안내 토스트는 de·pl 4줄, ko 3줄이고 3.5초가 지나도 남아 있으며(코드상 60자 넘으면 7초) Tanken eintragen 버튼을 가리지 않는다. 화면 글자와 aria-label 약 330줄을 `en.json` 값과 대조해 번역 안 된 영어가 0건이다. 남은 영어는 차량 이름, 단위 이름(km/L, mpg), 개발용 배너 "Adaptive banner (test slot)"뿐이다. 증거: `contact/06-de-*.png`, `contact/06-pl-*.png`, `contact/06-ko-*.png`, `dumps/s06-lang-de.json`, `dumps/s06-lang-pl.json`, `dumps/s06-lang-ko.json`, `shots/06-de-toast-notify-denied.png` | 사소: de에 zoom 1.3을 더하면 탭 이름 "Einstellungen"이 말줄임된다(`shots/06-dez-garage.png`). 네이티브는 `adjustsFontSizeToFit`이라 기기에서 확인해야 한다. | 없음(기기 확인) | 통과 |
| 7. 키보드 | Garage Tab 순서: 차량 칩 3개, + Add vehicle, 차량 편집, 카드별 Log service와 Edit, 1 more reminder, Log fill-up, +, 탭 4개. 포커스 링은 라이트·다크 모두 보인다. Enter로 시트가 열리면 포커스가 Odometer 칸에 들어가고 Tab이 시트 안에서만 돈다. 키보드만으로 주유 1건(55400, 41.2, 68.90)을 저장했고 저장값이 맞다. Escape로 시트, 달력, 단독 확인창이 닫히고 달력과 단독 확인창은 닫힌 뒤 연 버튼으로 포커스가 돌아온다. 칩은 Enter와 Space 모두 된다. 증거: `dumps/s07-observations.json`, `dumps/s07b-observations.json`, `dumps/s07c-observations.json`, `shots/07-focus-log-fill-up-crop.png`, `shots/07c-dark-focus-log-fill-up-crop.png` | 사소: 시트 위 확인창에서 Escape가 아래 시트를 닫고 확인창만 남긴다(문제 3). 시트를 닫거나 저장하면 포커스가 문서 처음으로 간다(문제 4). Space로 탭, 스위치, 기간 선택이 안 되고 스위치마다 Tab이 두 번 멈춘다(문제 6). 핵심 작업은 키보드로 끝낼 수 있어 주요가 아니다. | 문제 3, 4, 6 참고 | 통과 |
| 8. 접근성 이름과 상태 | CDP 접근성 트리(`dumps/08-ax-*.json`)에서 이름 없는 버튼과 칸이 0개다. 아이콘 버튼 "Close", "Add another record", "Edit Daily Golf", "Previous month", "Next month", 날짜 "Dec 1, 2026". 정비 카드 진행 막대 "Tire rotation, Overdue, 2,363 km over". 차트는 `role=img`로 "Fuel economy over 14 tanks from Dec 16, 2025 to Nov 23, 2026, average 5.8 L/100 km…", "Spending over 12 months, €3,154.47 in total. Highest was June 2026 at €1,384.63." 토스트는 `role=alert`와 `aria-live=polite`, 칸 오류는 `aria-live=polite`다. 본문과 보조 글자 대비는 라이트·다크 모두 기준을 넘는다(아래 대비 계산). | 사소(웹): 선택·켜짐 상태가 트리에 없다. 켜져 있는 "Filled the tank" 스위치가 꺼짐으로 읽힌다(문제 5). 사소: 라이트 모드 주의 색 글자 대비 3.87~4.25:1(문제 7). 꺼진 스위치와 입력칸 테두리 비텍스트 대비 1.29~1.43:1(문제 8). | 문제 5, 7, 8 참고 | 통과 |
| 9. 저장 실패와 복구 | 쓰기 예외를 넣은 뒤 주유를 저장하면 "Fill-up saved · 5.4 L/100 km this tank"가 뜨고 Garage 수치도 바뀌지만 저장소는 그대로다. 그 상태에서 새로고침하면 기록이 없다. 같은 세션에서 쓰기가 회복된 뒤 다른 기록을 저장하면 앞 기록도 함께 쓰인다(31건, 55300과 55900 모두 있음). 쓰기 실패 중에도 Settings 백업은 "Backup file created"이고 새 기록이 파일에 들어간다. 시작부터 쓰기가 실패하면 웹은 빈 화면이다. 손상 데이터(잘린 JSON)는 "Your saved data couldn't be opened / A copy was kept on this device…" 화면과 Restore from a file, Start over를 보이고 원본을 `garage.v1.corrupt.<시각>` 키로 남긴다. 백업이 아닌 파일, 잘린 JSON, 다른 앱 파일은 "That file isn't an Odomark backup.", payload 버전 99는 "This backup was made by a newer version of Odomark…", 파일 선택 취소는 변화 없음. Start over 확인창 Cancel이면 손상 화면이 남고, 확인하면 첫 화면과 사본 유지, 새로고침 뒤에도 첫 화면이다. 정상 백업 복원은 "Backup restored", 3대와 주유 29건이 돌아오고 새로고침 뒤에도 남는다. 증거: `dumps/s09-observations.json`, `dumps/s09b-observations.json`, `dumps/s09c-observations.json`, `contact/09-storage.png` | 주요: 쓰기 실패를 알리지 않고 저장했다고 말하며 앱을 다시 열면 기록이 사라진다(문제 1). 사소: 차량 항목이 null인 백업을 복원하면 흰 화면이 되고 다시 열어도 같다(문제 13). | 문제 1, 13 참고 | 실패 |
| 10. 가져오기 오류와 취소 | 파일 선택(Escape), 차량 선택(X), 열 지정(바깥 누름), 미리보기(Escape)에서 닫으면 저장 상태가 JSON 비교로 완전히 같고, 다시 열면 파일 선택 단계다. 열 지정에서 Odometer, Fuel amount, Date 중 하나를 None으로 하면 Preview가 꺼지고 눌러도 넘어가지 않는다. Drivvo 여러 차량 파일은 "This file has several vehicles. Pick one to import."와 Family Wagon, Work Van을 보인다. Work Van은 "1 fill-up, 0 services, 0 other costs", Choose another file은 파일 선택 단계로 간다. Family Wagon은 "2 fill-ups, 1 service, 1 other cost", 반영하면 "Imported 4 records"이고 새 차량에 주유 2건, 정비 1건(engine_oil과 oil_filter 묶음), 비용 1건이 들어간다. 빈 파일은 "That file is empty.", 머리글만 있는 CSV, 텍스트, PNG는 "Couldn't read that file. Save it as CSV (UTF-8) and try again."이고 상태 변화가 없다. 증거: `dumps/s10-observations.json`, `shots/10-drivvo-vehicle-step.png`, `shots/10-drivvo-family-wagon-preview.png`, `shots/10-map-odometer-none-bottom.png`, `contact/10-import-11d-02c.png` | 사소: Preview가 꺼진 이유가 단계 맨 위 설명에만 있어 버튼까지 스크롤하면 보이지 않는다. 머리글만 있는 정상 CSV에도 "Save it as CSV (UTF-8)"라고 해 원인을 잘못 알린다. 390에서 "Choose another file"이 두 줄이 된다(문제 17). | 꺼진 Preview 바로 위에 빠진 열 이름을 보인다. 행이 0개인 CSV에는 "기록 행이 없어요"를 따로 보인다. | 통과 |
| 11. 1회차 재확인 사소 A~D | A: 12개월 비용 막대에서 가장 큰 6월 막대 위에 "€1,384.63", 아래에 "Jun"이 보인다. B: 첫 막대가 "Dec 2025"(de "Dez. 2025"), 전체 기간은 "Nov 2025"로 시작하고 "Dec 25"처럼 날짜로 읽히는 라벨이 없다. C: Weekend Roadster 연비 차트 aria-label "Fuel economy for one tank on Oct 26, 2026: 7.0 L/100 km."(de "Verbrauch für eine Tankfüllung am 26. Okt. 2026: 7,0 L/100 km."). D: Fuelio 픽스처를 가져온 뒤 같은 파일을 고르면 대상 기본값이 기존 "Test Roadster", "Already in this vehicle and skipped: 8", 버튼 "Import 0 records"가 꺼져 있다. 증거: `dumps/s11-observations.json`, `shots/11b-en-period-12.png`, `shots/11b-en-period-0.png`, `shots/11c-en-roadster.png`, `shots/11d-reimport-top.png`, `shots/11d-reimport-bottom.png` | 사소: 전체 기간 연비 차트 x축이 "Nov 27"부터 "Nov 23"까지 연도 없이 2025년과 2026년을 함께 보인다(문제 18). | 기간이 해를 넘으면 연비 축 첫 라벨과 1월 라벨에 연도를 붙인다. | 통과 |

- 기능 판정: failed
- UX 판정: failed

기능은 문제 1(저장 실패 뒤 기록 사라짐)과 문제 2(천 단위 기호 숫자 오저장), UX는 문제 1(저장 실패를 알리지 않아 다음 행동을 알 수 없음) 때문에 실패다. 나머지는 모두 사소로 판정에 반영하지 않았다.

발견한 문제(심각한 순):

1. 주요(기능, UX) 저장소 쓰기가 실패해도 "저장했다"고 알리고, 앱을 다시 열면 그 기록이 사라진다.
   - 재현: 시드 데이터로 `http://localhost:8091/?lang=en`을 연 뒤 `Storage.prototype.setItem`이 `odomark.` 키에 `QuotaExceededError`를 던지게 한다. Log fill-up에서 Odometer 55300, Fuel 40, Total cost 66을 넣고 Save. 그다음 새로고침.
   - 기대: 저장하지 못했다는 안내와 다시 시도할 방법이 보이고 입력이 남는다(계획 9번).
   - 실제: 시트가 닫히고 "Fill-up saved · 5.4 L/100 km this tank"가 뜬다. Garage는 새 기록 기준으로 바뀌지만(Tire rotation "2,363 km over"에서 "2,800 km over") 저장소의 주유는 29건 그대로다. 새로고침하면 "2,363 km over", 29건으로 돌아가 기록이 없다. 같은 세션에서 쓰기가 회복된 뒤 다른 기록을 저장하면 앞 기록도 함께 쓰이므로, 실패 뒤 앱을 닫거나 앱이 종료되면 사라진다. 저장 공간이 부족한 저가 폰에서 생길 수 있는 경로다. 시작할 때부터 쓰기가 실패하면 웹은 6초가 지나도 빈 화면이다.
   - 원인: `apps/mobile/src/state/useGarage.ts` 39~45행 `persist`가 쓰기 예외를 `console.warn("Odomark: saving failed")`로만 처리하고, 시트는 쓰기 결과를 기다리지 않고 닫은 뒤 토스트를 띄운다. 시작 시 빈 화면은 `apps/mobile/src/platform/runtime.web.tsx` 92행이 garage를 읽기 전에 광고 빈도 상태를 쓰다 난 예외를 잡지 않아 `setReady(true)`에 이르지 못하기 때문이다(콘솔 "The quota has been exceeded.").
   - 증거: `shots/09-a-save-while-storage-throws.png`, `shots/09-b-after-reload-record-lost.png`, `shots/09-c-start-with-storage-throwing.png`, `dumps/s09-observations.json`(`a_*`, `b_*`, `c_*`), `logs/s09-a-write-fails-console.log`
2. 주요(기능) 천 단위 기호가 들어간 숫자가 1,000분의 1 값으로 저장된다.
   - 재현: `?lang=de`에서 새 차량(km, L, EUR)을 만들고 Tanken eintragen에서 Kilometerstand "45.000", Menge "45,5", Gesamtpreis "80,08"을 넣어 Speichern. 또는 Sonstige Kosten hinzufügen에서 Betrag "1.240"을 넣어 Speichern. `?lang=en`에서는 Odometer "45,000".
   - 기대: 45,000 km와 1,240 €로 저장되거나, 저장 전에 모호한 입력이라고 막는다(계획 2번 "막히거나 맞게 저장된다").
   - 실제: 경고 없이 "Tankvorgang gespeichert"이고 저장값은 주행거리 45, Garage는 "45 km"다. 비용은 1.24로 저장돼 Verlauf에 "Versicherung 1,24 €"로 보인다. en은 45 mi로 저장된다. 이미 45.000 km 기록이 있을 때 다음 주유에 "45.650"을 넣으면 "Niedriger als der vorherige Stand (45.000 km)"와 함께 저장이 막힌다. 앱이 이전 값을 사용자가 쓴 것과 같은 형식으로 보여 주므로 왜 더 낮다는지 알기 어렵다.
   - 원인: `packages/product-core/src/validation.ts`의 `parseUserNumber`가 언어와 상관없이 "."이나 ","가 하나만 있으면 소수점으로 읽는다. 주행거리처럼 정수인 칸에도 같은 규칙을 쓴다.
   - 증거: `shots/02-de-first-fill-45.000.png`, `shots/02-de-garage-after-45.000.png`, `shots/02-de-second-fill-45.650-error.png`, `shots/02-en-garage-after-45,000.png`, `shots/02c-de-expense-1.240.png`, `shots/02c-de-history-after-1.240.png`, `dumps/s02-observations-de.json`, `dumps/s02-observations-en.json`, `dumps/s10-observations.json`(`de_expense_1.240`)
   - 참고: 주행거리와 금액 칸은 `decimal-pad`다. Android 키보드에 "."과 ","가 함께 나오는지는 키보드마다 달라 발생 빈도는 기기에서만 알 수 있다. 붙여넣기와 하드웨어 키보드로는 항상 들어간다.
3. 사소(UX) 시트 위 확인창에서 Escape를 누르면 확인창이 아니라 아래 시트가 닫힌다.
   - 재현: History에서 주유 기록을 열고 Delete를 누른 뒤 Escape.
   - 기대: 확인창만 닫히고 편집 시트로 돌아간다.
   - 실제: 편집 시트가 닫히고(편집 중 입력도 사라짐) "Delete this record?"만 History 위에 남는다. 여기서 Delete를 누르면 기록이 지워지고 "Record deleted"가 뜬다. Escape를 한 번 더 누르면 확인창이 닫히고 기록은 남는다. 시트 안 확인창이 열릴 때 포커스가 확인창으로 옮겨지지 않고 Tab이 뒤의 Save, Close, Name 칸으로 간다.
   - 원인: `apps/mobile/src/components/Sheet.tsx` 32행 Modal의 `onRequestClose`가 시트 닫기이고, 확인창(`DialogLayer`)은 그 Modal 안의 View라 Escape를 받지 못한다. 시트가 사라져 host가 0이 되면 `components/Feedback.tsx` 88~91행이 남은 요청을 루트 Modal로 다시 그린다. Android 뒤로 가기도 같은 `onRequestClose`로 가므로 같은 일이 생길 것으로 본다(코드 추정).
   - 증거: `shots/07b-escape-closes-sheet-not-confirm.png`, `shots/07c-orphan-confirm-ok.png`, `shots/07-confirm-in-sheet-focus.png`, `dumps/s07b-observations.json`, `dumps/s07c-observations.json`, `dumps/s07-observations.json`(`confirm_in_sheet_*`)
4. 사소(UX) 시트를 닫거나 저장하면 키보드 포커스가 연 버튼이 아니라 문서 처음으로 간다.
   - 재현: Tab으로 Log fill-up에 가서 Enter, 그다음 Escape. 또는 칸을 채우고 Save.
   - 기대: 포커스가 Log fill-up으로 돌아온다(계획 7번).
   - 실제: 포커스가 body에 있고 다음 Tab은 첫 차량 칩이라 Log fill-up까지 다시 13번 눌러야 한다. 기록 추가 시트와 달력은 열릴 때 포커스가 화면 크기의 보이지 않는 배경 "Close" 버튼에 가서 위치가 보이지 않는다.
   - 원인: `apps/mobile/src/App.tsx` 133~135행 `SheetHost`가 요청이 없으면 Modal을 `visible=false`로 닫지 않고 통째로 없앤다. `visible`만 바뀌는 달력과 단독 확인창은 연 버튼으로 돌아오므로 이 차이로 본다(관찰 기반 추정). 배경 `Pressable`(`Sheet.tsx` 36행)은 Tab 순서에 들어 있다.
   - 증거: `dumps/s07-observations.json`(`after_escape`, `focus_after_save`, `add_sheet_focus`, `calendar`, `delete_all_after_escape`)
5. 사소(UX, 웹) 탭, 칩, 기간 선택, 스위치의 선택·켜짐 상태가 접근성 트리에 없고, 켜진 스위치가 꺼짐으로 읽힌다.
   - 재현: 주유 시트를 열고 CDP `Accessibility.getFullAXTree`를 읽는다.
   - 기대: 선택된 탭은 selected, 12 months는 checked, 켜진 "Filled the tank"는 checked.
   - 실제: 탭 4개에 `aria-selected`가 없고, 기간 radio 3개는 모두 checked=false, 차량·필터 칩에는 상태가 없다. "Filled the tank"는 바깥 `role=switch`에 이름만 있고 상태가 없어 checked=false로 읽힌다. 상태는 이름 없는 안쪽 checkbox에만 있다. 칸 오류는 live region으로 읽히지만 칸과 연결(`aria-describedby`, `aria-invalid`)되지 않고, 시트와 확인창 dialog에 이름이 없다.
   - 원인: `components/TabBar.tsx` 28행, `components/ui.tsx` 97·134행, `components/Field.tsx` 82·184행이 `accessibilityState`를 쓰는데 RN Web 0.21은 이를 DOM에 옮기지 않는다(`aria-disabled`는 `disabled` prop에서 나온다). Android에서는 RN이 처리하므로 TalkBack 확인이 남는다.
   - 증거: `dumps/08-ax-garage.json`, `dumps/08-ax-stats.json`, `dumps/08-ax-fill-up-sheet-error.json`, `shots/08-switch-full-on.png`, `dumps/s08-observations.json`(`odometer_input_attrs`)
6. 사소(UX, 웹) Space로 탭, 스위치, 기간 선택이 눌리지 않고 스위치마다 Tab이 두 번 멈춘다.
   - 재현: Stats 탭이나 Settings 탭, "I missed logging…" 스위치, 기간 "6 months"에 포커스를 두고 Space.
   - 기대: Enter와 Space 모두 누름으로 동작한다(계획 7번).
   - 실제: Space에는 반응이 없고 Enter는 된다. 칩과 버튼은 Space도 된다. 스위치는 바깥 행과 이름 없는 안쪽 checkbox에서 두 번 멈춘다.
   - 원인: RN Web은 Space 누름을 button 역할에만 연결한다(`role=tab`, `switch`, `radio`는 제외, 관찰). `components/Field.tsx` 92~94행의 `Switch`는 `aria-hidden` View 안에 있지만 포커스를 받는다.
   - 증거: `dumps/s07-observations.json`(`space_on_stats_tab`, `keyboard_fill_path`), `dumps/s07b-observations.json`, `dumps/s07c-observations.json`(`seg_after_space_on_6`, `space_on_settings_tab`)
7. 사소(UX) 라이트 모드에서 주의 색(`soon` #A86F00) 글자가 4.5:1에 못 미친다.
   - 재현: 라이트 모드에서 가져오기 미리보기(fuelio-quoted-mi.csv)를 연다.
   - 기대: 보통 크기 글자 4.5:1 이상.
   - 실제: "1 row will be skipped"(15px 굵게, 흰 카드) 4.25:1, "Check these match your old app…"(12px, 배경 #F6F4EE) 3.87:1. 같은 색을 쓰는 Garage "Due soon" 표시(12px, 흰 카드)는 4.25:1, 규칙 시트의 알림 꺼짐 안내(12px, 배경)는 3.87:1로 토큰과 코드(`screens/GarageScreen.tsx` 22·205행, `sheets/ReminderSheet.tsx` 186행)에서 계산했다. 다크(#E2A93A)는 7.69~8.54:1로 문제없다.
   - 원인: `apps/mobile/src/theme/tokens.ts` 38행 `soon: "#A86F00"`. #8A5A00이면 배경 5.39, 흰 카드 5.93, surfaceAlt 5.02:1이다.
   - 증거: `dumps/s08-observations.json`(`contrast.light.import-preview`), `shots/08-light-import-preview-bottom.png`
8. 사소(UX) 꺼진 스위치와 입력칸 테두리의 비텍스트 대비가 3:1에 못 미친다.
   - 재현: 주유 시트의 "I missed logging…" 스위치(꺼짐)를 라이트와 다크에서 본다.
   - 기대: 컨트롤 경계와 상태가 3:1 이상으로 구분된다.
   - 실제: 꺼진 트랙과 배경이 라이트 1.29:1, 다크 1.43:1이고 다크에서 썸과 트랙은 1.29:1이라 꺼진 스위치가 거의 보이지 않는다. 입력칸 테두리 #DDD8CC는 흰 칸에 1.42:1, 다크 #2E3439는 1.29:1이다.
   - 원인: `components/Field.tsx` 93행 `trackColor.false = p.line`, `thumbColor = p.surface`, 입력칸 테두리 `p.line`.
   - 증거: `shots/04-360dark-sheet-fill-up-error-bottom.png`, `shots/08-switch-full-on.png`
9. 사소(UX) 비용, 규칙, 차량 시트는 오류가 보이는데도 Save가 켜져 있다.
   - 재현: `?lang=de` 비용 Betrag "-3", 규칙 Alle (Strecke) "0", 차량 Baujahr "1800".
   - 기대: 주유·정비 시트처럼 오류가 보이면 Save가 꺼진다.
   - 실제: 칸 아래 "Darf nicht negativ sein", "Muss größer als 0 sein" 등이 보이는데 Save가 켜져 있고, 첫 누름은 아무 일도 없이 그때 꺼진다. 1회차 #7은 주유·정비 시트에서만 고쳐졌다.
   - 원인: `sheets/ExpenseSheet.tsx` 69행 `disabled={submitted && !!error}`, ReminderSheet와 VehicleSheet의 `disabled={submitted && !valid}`.
   - 증거: `shots/02b-de-expense-negative-save-enabled.png`, `shots/02b-de-reminder-distance-0.png`, `shots/02b-de-vehicle-year-1800.png`, `dumps/s02b-observations.json`
10. 사소(기능) 규칙 개월 "0,4"가 0개월로 저장되고 "1,5"는 말없이 반올림된다.
    - 재현: `?lang=de` 규칙 시트에서 Alle (Monate) "0,4"를 넣고 Speichern.
    - 기대: "정수로 입력하세요" 같은 오류.
    - 실제: "Erinnerung gespeichert", 저장값 `everyMonths: 0`.
    - 원인: `sheets/ReminderSheet.tsx` `positiveWhole`이 0 이하 검사 뒤 `Math.round`한다. Android는 `number-pad`라 기기 입력으로는 드물고 붙여넣기에서 생긴다.
    - 증거: `shots/02-de-reminder-0,4-months.png`, `shots/02-de-garage-after-0,4-reminder.png`, `dumps/s02-observations-de.json`(`de_reminder`)
11. 사소(기능) 주행거리 9,999,999 km가 경고 없이 저장되고 연비가 0이 된다.
    - 재현: `?lang=de` 이전 기록 45.650 km인 차량에 Kilometerstand 9999999로 주유 저장.
    - 기대: 비정상적으로 큰 증가라는 확인.
    - 실제: "Tankvorgang gespeichert · 0,0 L/100 km bei dieser Füllung", Garage "Durchschnitt 0,0 L/100 km".
    - 증거: `shots/02-de-garage-huge-odometer.png`, `dumps/s02-observations-de.json`(`de_huge_*`)
12. 사소(UX) 마지막 차량을 지워도 Settings에 머물고, 차량 삭제 확인창이 건수와 백업을 말하지 않는다.
    - 재현: Settings에서 차량 행을 열어 Delete, 남은 차량이 없을 때까지 반복.
    - 기대: 첫 화면으로 돌아간다(계획 3번). 확인창에 지워질 건수와 백업 권유.
    - 실제: 빈 Settings가 남는다. 확인창은 종류만 말한다(전체 삭제 확인창은 백업을 권한다).
    - 원인: `sheets/VehicleSheet.tsx` `remove`가 `closeSheet`와 `deleteVehicle`만 하고 탭을 바꾸지 않는다(Settings 전체 삭제는 `setTab("garage")`).
    - 증거: `shots/03-after-delete-last-vehicle.png`, `shots/03-delete-confirm.png`, `dumps/s03-observations.json`
13. 사소(기능) 차량 항목이 null인 백업을 복원하면 흰 화면이 되고 다시 열어도 같다.
    - 재현: 앱이 만든 백업에서 `payload.vehicles[0]`을 `null`로 고친 `files/null-vehicle-backup.json`을 손상 데이터 화면의 Restore from a file로 고른다(Settings 복원도 같은 함수를 쓴다, 코드 확인).
    - 기대: "That file isn't an Odomark backup."으로 거절.
    - 실제: 흰 화면과 콘솔 "Cannot read properties of null (reading 'id')". 상태가 이미 저장돼 새로고침 뒤에도 흰 화면이라 앱 데이터를 지우기 전에는 복구할 수 없다. 앱이 만든 백업에서는 생기지 않고 손으로 고친 파일에서만 생겨 사소로 둔다. 봉투 `schemaVersion` 99 파일은 "newer version" 안내가 아니라 "That file isn't an Odomark backup."으로 거절된다.
    - 원인: `packages/product-core/src/backup.ts` `toGarageState`가 목록이 배열인지만 보고 항목 모양을 검사하지 않는다.
    - 증거: `shots/09c-null-vehicle-restore.png`, `shots/09c-null-vehicle-after-reload.png`, `dumps/s09b-observations.json`, `dumps/s09c-observations.json`, `logs/s09c-null-vehicle-console.log`
14. 사소(UX) 빠른 두 번 누름이 닫힌 시트 아래로 떨어지고, 입력한 시트를 확인 없이 버린다.
    - 재현: 새 차량 이름만 넣고 Save 자리를 빠르게 두 번 누른다. 또는 정비 시트에 여러 칸을 넣고 X.
    - 기대: 두 번째 누름이 무시된다. 입력이 있으면 버릴지 묻는다.
    - 실제: 차량은 1대만 저장되지만 두 번째 누름이 Stats 탭을 눌러 화면이 바뀐다. 입력은 묻지 않고 사라진다.
    - 증거: `shots/01-vehicle-double-tap-lands-on-tab.png`, `dumps/s01-observations.json`
15. 사소(UX) 큰 글자와 작은 화면에서 줄바꿈과 가림이 생긴다.
    - 재현: 320x568 또는 360x640에 zoom 1.3, de는 360x640.
    - 기대: 숫자와 단위가 붙어 있고 단어 중간에서 끊기지 않는다(계획 5번).
    - 실제: History "54,560"과 "km", "40"과 "L"이 다른 줄. 확인창 "Cance"와 "l". 차량 시트 "Volkswage" 잘림, 규칙 시트 거리·개월 칸 어긋남. History 약 1~2행. de 탭 "Einstellungen" 말줄임. 360x640 규칙 시트에서 칸으로 스크롤하면 그 아래 오류 문구가 footer에 가린다.
    - 원인: `screens/HistoryScreen.tsx` `describe`가 숫자와 단위를 일반 공백으로 잇는다.
    - 증거: `shots/04-320-history.png`, `shots/05-360z-history.png`, `shots/05-320z-dialog-delete-all.png`, `shots/05-320z-dialog-delete-vehicle.png`, `shots/05-320z-sheet-vehicle.png`, `shots/05-320z-sheet-reminder.png`, `shots/05-320z-history.png`, `shots/06-dez-garage.png`, `shots/02b-de-reminder-distance-0.png`
16. 사소(UX) 칩 높이 40pt와 320 폭 달력 날짜 칸 38x44가 계획의 44pt보다 작다.
    - 재현: 아무 화면의 칩, 320x568 달력.
    - 실제: `dumps/s04-04-320.json`의 `small` 목록. 칩은 `minHeight: 40`(`screens/GarageScreen.tsx` 285행 등).
    - 증거: `dumps/s04-04-320.json`, `dumps/s04-04-360.json`, `shots/04-320-calendar.png`
17. 사소(UX) 가져오기에서 막힌 이유와 오류 문구가 부족하다.
    - 재현: generic-fuelly.csv 열 지정에서 Odometer를 None으로 하고 Preview까지 스크롤. 머리글만 있는 CSV 선택.
    - 기대: 꺼진 Preview 근처에 이유. 행이 없다는 정확한 안내.
    - 실제: 이유 "Date, odometer and fuel are needed."는 단계 맨 위에만 있어 버튼 근처에서 보이지 않는다. 머리글만 있는 CSV에 "Save it as CSV (UTF-8)"라고 한다. 390에서 "Choose another file"이 두 줄이다. 열 지정 단계에 뒤로 버튼이 없다(1회차 #11).
    - 증거: `shots/10-map-odometer-none-bottom.png`, `shots/10-bad-header-only-csv.png`, `shots/10-drivvo-family-wagon-preview.png`, `dumps/s10-observations.json`
18. 사소(UX) 전체 기간 연비 차트 x축에 연도가 없다.
    - 재현: Stats, Daily Golf, All time.
    - 실제: 축이 "Nov 27"(2025)에서 "Nov 23"(2026)까지 연도 없이 이어진다. 비용 막대는 고쳐졌다(11번 B).
    - 증거: `shots/11b-en-period-0.png`

대비 계산: Chromium에서 글자의 계산된 색(SVG 글자는 `fill`)과 조상 요소를 거슬러 합성한 실제 배경색으로 WCAG 2.x 대비를 계산했다(Garage, History, Stats, Settings, 오류가 있는 주유 시트, 토스트, 가져오기 미리보기, 달력). 화면에서 해당 상태를 만들지 못한 쌍은 테마 토큰으로 계산했고 "토큰"으로 표시했다. 원본은 `dumps/s08-observations.json`이다.

| 쌍 | 실제 위치(예) | 라이트 | 다크 | 기준 |
|---|---|---|---|---|
| 본문 `text` / 배경 `bg` | 시트 칸 이름 "Date" 13px | 15.07 | 14.42 | 통과 |
| 본문 / 카드 `surface` | 차트 범례 "Fuel" 12px | 16.58 | 12.99 | 통과 |
| 본문 / `surfaceAlt` | 토큰 | 14.04 | 11.45 | 통과 |
| 본문 / 선택 칩 `brandSoft` | 차량 칩 "Daily Golf" | 13.79 | 9.88 | 통과 |
| 보조 `textMuted` / 배경 | "NEXT UP" 11px | 5.44 | 7.51 | 통과 |
| 보조 / 카드 | "Last tank" 11px, 차트 축 "Nov" 11px, placeholder | 5.98 | 6.76 | 통과 |
| 보조 / `surfaceAlt` | 기간 선택 "6 months" | 5.07 | 5.96 | 통과 |
| 보조 / `brandSoft` | 토큰 | 4.98 | 5.14 | 통과 |
| 지남 `overdue` / 카드 | "Overdue" 12px | 5.14 | 5.32 | 통과 |
| 칸 오류 `overdue` / 배경 | "Lower than the previous reading…" 12px | 4.67 | 5.91 | 통과 |
| 정상 `ok` / 카드 | "OK" 12px | 5.48 | 6.73 | 통과 |
| 주의 `soon` / 카드 | "1 row will be skipped" 15px 굵게, "Due soon"(토큰) | 4.25 | 7.69 | 라이트 미달 |
| 주의 `soon` / 배경 | "Check these match your old app…" 12px, 알림 꺼짐 안내(토큰) | 3.87 | 8.54 | 라이트 미달 |
| 위험 `danger` / 카드 | "Delete all data" | 6.54 | 6.53 | 통과 |
| 링크 `brand` / 배경 | "1 more reminder" | 7.24 | 6.93 | 통과 |
| 선택 탭 `brand` / 카드 | 탭 이름 "Garage" 12px | 7.96 | 6.24 | 통과 |
| 주 버튼 `onBrand` / `brand` | Log fill-up, 선택 날짜 | 7.96 | 6.60 | 통과 |
| 토스트 `bg` / `text` | 알림 꺼짐 토스트 | 15.07 | 14.42 | 통과 |
| 꺼진 Save(opacity 0.45) | 오류 중 Save | 2.96 | 2.25 | 비활성 컨트롤 예외 |
| 지난 날짜 `line` / 카드 | 달력 미래 날짜 | 1.42 | 1.29 | 비활성 예외 |
| 비텍스트: 꺼진 스위치 트랙 / 배경 | "I missed logging…" | 1.29 | 1.43 | 3:1 미달 |
| 비텍스트: 입력칸 테두리 / 카드 | 모든 입력칸 | 1.42 | 1.29 | 3:1 미달 |

실기기에서만 확인할 수 있는 것(기기 요청 없이 기록만 남긴다):

- TalkBack이 탭 선택, 기간 선택, 칩 선택, 스위치 켜짐을 읽는지(코드는 `accessibilityState`를 넘기지만 웹에서는 보이지 않음, 문제 5). 칸 오류의 `accessibilityHint`를 읽는지. 시트 위 확인창에서 TalkBack이 뒤의 시트 칸으로 이동하는지(`accessibilityViewIsModal`은 iOS 전용이라 Android에서는 효과가 없다).
- Android 뒤로 가기를 시트 위 확인창에서 눌렀을 때 문제 3과 같이 시트가 닫히고 확인창이 다시 뜨는지.
- `decimal-pad` 키보드가 de, en 로캘에서 "."과 ","를 함께 보이는지(문제 2의 발생 빈도). Gboard와 Samsung 키보드가 다를 수 있다.
- 시스템 글꼴 크기 설정에서 탭 이름 `adjustsFontSizeToFit`, 숫자와 단위 줄바꿈, 확인창 버튼 줄바꿈. zoom 1.3은 근사일 뿐이다.
- 저장 공간 부족에서 실제 쓰기 실패와 네이티브 시작 경로. 코드상 `@seorilabs/app-mobile-kit`의 `useAppBootstrap`은 광고 상태 저장이 실패하면 `onHydrate`를 건너뛰고 ready가 되므로 garage가 loading인 채 빈 상태로 Welcome 화면이 보이고, 그 뒤 입력은 저장소 참조가 없어 쓰이지 않을 것으로 본다(코드 읽기, 미실행).
- 소프트 키보드가 열린 320·360 폭에서 마지막 칸과 Save 접근(Android는 `KeyboardAvoidingView` behavior가 없다). 계획대로 높이 568로 대신했다.
- 빠른 두 번 누름이 네이티브 Modal 닫힘 애니메이션 중에도 탭 바로 떨어지는지(문제 14).
- 실제 AdMob, UMP, 알림 발송, PDF 렌더링과 공유, 기기 파일 선택기는 1회차와 같이 AC-8 실기기 항목으로 남긴다.

## 수정·재확인·남은 문제

구현자 수정(재확인 대상 SHA는 아래 커밋). 구현자 자체 확인은 RN Web 개발 서버에서 돌린 별도 점검 38건(전부 통과), 기존 QA 흐름 73건(390x844, 그리고 320x568에 zoom 1.3), 15개 언어 360x640 zoom 1.3 캡처(넘침과 원시 키 0건), `pnpm run check`(단위 테스트 54건)다.

| 문제 | 수정 | 확인 |
|---|---|---|
| 1. 쓰기 실패 뒤 "저장됨" | 저장은 쓰기가 끝난 뒤 결과를 돌려준다. 실패하면 화면을 마지막 저장 상태로 되돌리고 "Couldn't save" 확인창에서 다시 시도하거나 취소한다. 시트는 열린 채 입력이 남는다(`useGarage.ts`, `App.tsx`의 `save`, 모든 시트). 웹 시작 시 광고 상태 쓰기 예외를 잡아 앱이 열린다(`runtime.web.tsx`). 공용 `useAppBootstrap`이 같은 실패에서 `onHydrate`를 건너뛰는 경우에 대비해 앱이 직접 garage를 읽는다(`App.tsx`). | 구현자 확인: 실패 시 확인창, 실패 중 재시도는 다시 확인창, 회복 뒤 재시도 저장, 새로고침 뒤 유지, 취소 시 입력 유지와 미저장 상태 미표시, 시작부터 쓰기 실패여도 첫 화면 표시 |
| 2. 천 단위 기호 | `parseUserNumber(text, decimalMark, grouping)`: 언어의 천 단위 기호 뒤에 숫자 3자리면 천 단위로 읽는다. 주행거리, 총액, 비용, 규칙 거리는 천 단위를 읽고, 양과 단가는 소수로만 읽는다(1.799 €/L). 단위 테스트 7건. | 구현자 확인: de 45.000→45000, 45,5와 80,08 소수, 45.650 오류 없음, 단가 1.799, 비용 1.240→1240, en 45,000→45000 |
| 3. 시트 위 확인창의 Escape | 확인창이 열려 있으면 Escape와 Back이 확인창만 닫는다. 확인창이 열리면 취소 버튼으로 포커스를 옮기고(Android는 접근성 포커스 이벤트), 뒤의 시트 내용은 접근성 트리에서 숨긴다(`Sheet.tsx`, `Feedback.tsx`). | 구현자 확인: Escape 뒤 확인창만 닫히고 시트 유지 |
| 4. 닫은 뒤 포커스 | 시트를 열 때 포커스가 있던 요소를 기억했다가 닫힌 뒤 되돌린다(`platform/focus.web.ts`). 시트와 달력의 배경 닫기 영역은 Tab 순서와 접근성 트리에서 뺀다. | 구현자 확인: Escape 뒤 Log fill-up에 포커스 |
| 5. 접근성 상태 | `accessibilityState` 대신 RN과 RN Web이 함께 처리하는 `aria-selected`, `aria-checked`를 쓴다. 칩은 단일 선택이면 radio, 정비 항목은 checkbox, "+ Add vehicle" 같은 동작은 button이다. 스위치는 행 하나가 `role=switch`와 상태를 갖고 안쪽 checkbox를 없앴다. 칸 오류는 웹에서 `aria-invalid`와 `aria-describedby`로 칸과 연결하고, 시트와 확인창에 이름을 붙였다. | 구현자 확인: Stats 탭 `aria-selected=true`, "Filled the tank" `role=switch aria-checked=true`, 안쪽 input 0개 |
| 6. Space | 탭, 스위치, 기간 선택, 선택 칩에 웹 Space 누름을 더했다(`components/a11y.ts`). 스위치는 한 번만 멈춘다. | 구현자 확인: Space로 Stats 이동, 스위치 끔 |
| 7. 주의 색 대비 | 라이트 `soon` #A86F00 → #8A5A00(배경 5.39, 카드 5.93, surfaceAlt 5.02:1). | 토큰 계산 |
| 8. 비텍스트 대비 | 입력칸 테두리와 꺼진 스위치에 새 `control` 토큰(라이트 #857F72 배경 3.62·카드 3.98·surfaceAlt 3.37:1, 다크 #737A81 배경 4.14·카드 3.73·surfaceAlt 3.28:1). 스위치는 직접 그리며 꺼짐도 테두리와 회색 썸으로 보인다. | 토큰 계산, 캡처 `round2fix/05-switch-off.png` |
| 9. 오류 중 Save | 비용, 규칙, 차량 시트도 오류가 보이는 순간 Save를 끈다. | 구현자 확인: 비용 -3, 규칙 0,4개월 |
| 10. 소수 개월 | 규칙 거리와 개월이 정수가 아니면 "Enter a whole number"(15개 언어). | 구현자 확인 |
| 11. 큰 주행거리 증가 | 이전 기록보다 5,000(차량 단위) 넘게 크면 칸 아래 주의 문구를 보이고, 저장할 때 한 번 더 묻는다. | 구현자 확인 |
| 12. 마지막 차량 삭제 | 남은 차량이 없으면 첫 화면으로 간다. 삭제 확인창은 지워질 기록 건수와 백업 권유를 말한다(15개 언어). | 구현자 확인 |
| 13. 잘못된 백업 | 복원과 저장 데이터 모두 차량, 주유, 정비, 비용, 규칙의 항목 모양과 단위 값을 검사해 하나라도 틀리면 거절한다. 봉투 `schemaVersion`이 더 높으면 "newer version" 안내. 단위 테스트 2건. | 구현자 확인: null 차량 거절, 페이지 오류 0, 99 버전은 newer 안내 |
| 14. 빠른 두 번 누름, 입력 버림 | 시트가 닫힌 뒤 350ms 동안 아래 화면 누름을 막는다. 저장은 진행 중 두 번째 누름을 무시한다. 입력이 바뀐 시트를 닫으면 "Discard your changes?"를 묻는다(15개 언어). | 구현자 확인: 두 번 누름에 차량 1대, Settings 유지, 입력한 규칙 시트 닫기 확인 |
| 15. 줄바꿈과 가림 | 숫자와 단위를 줄바꿈 없는 공백으로 잇는다. 확인창 버튼은 좁으면 위아래로 놓인다. 두 칸 행은 칸마다 약 140 폭이 안 되면 아래로 내려간다(주유, 정비, 규칙, 차량). 긴 탭 이름은 줄바꿈 하이픈 위치(U+00AD)를 넣어 두 줄로 나뉘고 아이콘 높이는 맞춘다(de, es, it, nl, pt-BR). 웹에서 칸에 포커스가 가면 칸을 가운데로 스크롤해 아래 오류 문구가 footer에 가리지 않는다. | 캡처 `loc3/`(15개 언어 360x640 zoom 1.3), `run8-320z/` |
| 16. 칩과 달력 칸 크기 | 칩 높이 44. 달력은 바깥 여백을 줄여 320 폭에서 날짜 칸 약 42x44, 360 폭 이상은 44 이상. | 계산 |
| 17. 가져오기 안내 | 머리글만 있는 CSV는 "column headings but no rows". 열 지정 단계 footer에 막힌 이유와 "Choose another file"을 둔다. | 구현자 확인: 머리글만 있는 CSV 안내 |
| 18. 전체 기간 연비 축 | 차트가 연도를 넘으면 처음과 끝, 해가 바뀌는 첫 점 라벨에 연도를 붙인다. | 구현자 확인: "Dec 1, 2025"부터 "Dec 1, 2026" |

이번에 고치지 않고 남기는 것과 이유:

- 16의 320 폭 달력 칸 가로 약 42: 7열이 화면 폭에 묶여 44를 만들려면 달력을 화면 밖으로 넓혀야 한다. WCAG 2.5.8 AA 기준(24)은 넘고 세로는 44다.
- 검수자가 기기에서만 확인할 수 있다고 적은 항목(TalkBack 상태 낭독, Android 뒤로 가기, `decimal-pad` 기호, 시스템 글꼴 크기, 네이티브 저장 실패 경로, 키보드가 열린 상태, AC-8)은 그대로 실기기 항목으로 남긴다.
- 공용 모듈 관찰: `@seorilabs/app-mobile-kit` 0.1.0 `useAppBootstrap`은 광고 상태 첫 쓰기가 실패하면 `onHydrate`를 부르지 않고 ready가 된다. 앱 쪽 대비만 넣었고 공용 모듈은 사용자에게 보고한다.

### 검수자 재확인

- 시작·종료 시각·후보 SHA: 2026-12-03T00:59:47Z ~ 2026-12-03T01:31:41Z(KST 09:59:47 ~ 10:31:41), `3b497c4`(브랜치 `feat/odomark-v1`). 시작할 때 작업 트리가 `3b497c4`와 같았다. 검수 도중 01:03:37Z에 `a43ac82`(스토어 이미지, `play-store/`만 변경)가 커밋됐지만 `git diff 3b497c4 HEAD -- apps packages`가 비어 있어 실행 중인 앱 코드는 후보와 같다. 개발 서버는 내내 200을 돌려줬고 검수자는 서버를 건드리지 않았다.
- 환경과 증거: 2회차와 같은 공용 Playwright Chromium, 항목마다 새 브라우저 컨텍스트, 같은 시드를 썼다. 앱의 오늘은 en 2026-12-02, de·pl·ko 2026-12-03이다. 15개 언어 확인에는 360x640 zoom 1.3을 더 썼다. 스크립트와 증거는 `scratchpad/qa/round-2/recheck/`의 `scripts/`, `shots/`(244장), `contact/`, `dumps/`, `logs/`, `files/`에 있다. 브라우저 콘솔 오류는 0건이고, 저장소 예외를 넣은 세션에만 앱의 "saving failed" 경고가 있다.

- 기능 판정: failed
- UX 판정: passed

기능은 문제 2가 단가 칸에 남아 실패다. ko의 기본 통화 KRW에서 단가를 "1,799"로 넣으면 1.799원으로 저장되고 총액이 71.96원이 된다. 계획의 주요 결함인 "기록이 틀리게 저장됨, 숫자가 틀림"에 해당한다. 문제 1은 해결됐다. UX는 남은 문제와 새 문제가 모두 사소라 통과다.

| 문제 | 판정 | 재확인한 내용 | 남은 것과 증거 |
|---|---|---|---|
| 1. 쓰기 실패 뒤 "저장됨" | 해결 | 쓰기 예외를 넣고 주유(55300, 40, 66)를 저장하면 "Couldn't save"(alertdialog, 이름 있음, 포커스는 Cancel)가 뜨고 시트와 입력이 남는다. 실패 중 Try again은 같은 창을 다시 보인다. 쓰기를 되살린 뒤 Try again을 누르면 저장되고 시트가 닫히며 토스트가 뜨고, 새로고침 뒤에도 30건이다. Cancel이나 Escape면 시트와 입력이 남고 뒤의 Garage는 저장 전 값("2,363 km over")이다. 그대로 Discard하고 새로고침하면 29건이다. 비용, 정비, 가져오기, 복원, 기록 삭제, 전체 삭제도 같은 창을 보이고 저장소를 바꾸지 않는다. 시작부터 쓰기가 실패해도 Garage가 열린다. de 320x568 zoom 1.3에서 창 버튼이 위아래로 놓이고 잘리지 않는다. | 새 문제 N2(전체 삭제). `dumps/r01-storage.json`, `dumps/r01d-storage.json`, `dumps/r21-extra.json`, `contact/r01.png` |
| 2. 천 단위 기호 | 일부 해결 | de 주행거리 "45.000"은 45000, 양 "45,5"와 총액 "80,08"은 소수, "45.650"은 오류 없이 45650, 단가 "1.799"는 1.799, 비용 "1.240"은 1240, "1.240,50"은 1240.5, 정비 주행거리 "46.500"과 비용 "1.240", 규칙 거리 "15.000"이 맞게 저장된다. en "45,000"과 "1,234.56", pl "45 000"과 "1 240,50"(줄바꿈 없는 공백 포함)도 맞다. 저장한 기록을 다시 열어 Save해도 값이 바뀌지 않는다. | 주요: 단가 칸은 천 단위를 읽지 않아 ko(KRW) "1,799"가 1.799, 총액 71.96("자동 계산: ₩72")으로 저장된다. "1799"는 맞다. id "10.000"은 10, vi "23.500"은 23.5가 되어 IDR, VND를 쓰면 같은 오류다. 제안: 통화가 KRW, JPY, IDR, VND처럼 소수 단위를 쓰지 않으면 단가도 천 단위 규칙으로 읽는다. `dumps/r24-price.json`, `shots/r24-ko-1c799.png`, `dumps/r02-numbers.json`, `dumps/r02c-numbers.json` |
| 3. 시트 위 확인창의 Escape | 해결 | 편집 시트 위 삭제 확인창에서 Escape를 누르면 확인창만 닫히고 시트, 입력("edited before delete"), 기록이 남는다. 확인창이 열리면 포커스가 Cancel로 간다. 큰 증가 확인창도 Escape로 확인창만 닫힌다. | Tab이 확인창 밖으로 나가는 점은 N1. `dumps/r03-dialogs.json`, `shots/r03-p3-after-escape.png` |
| 4. 닫은 뒤 포커스 | 해결 | Escape와 Save 뒤 Log fill-up으로, History 항목을 닫으면 그 항목으로, 기록 추가에서 정비 시트로 이어진 뒤에는 + 버튼으로, 달력을 닫으면 날짜 칸으로 포커스가 돌아온다. | 사소(웹): 기록을 삭제하면 연 항목이 사라져 포커스가 문서 처음으로 간다. 확인창을 닫은 뒤의 포커스는 N1. `dumps/r03-dialogs.json` |
| 5. 접근성 상태 | 해결(웹) | 탭 selected, 기간과 차량 칩 radio checked, "Filled the tank" switch checked=true, 정비 항목 checkbox, 규칙 항목 radio, 달력 날짜 pressed, Odometer 칸 invalid=true와 설명 "Lower than the previous reading (54,560 km)", 시트 dialog 이름 "Log fill-up", 확인창 alertdialog 이름이 트리에 있다. 안쪽 checkbox는 없다. | 칩 묶음 이름은 N5. TalkBack 낭독은 기기 항목. `dumps/r05-a11y.json` |
| 6. Space | 해결 | Space로 Stats, Settings, History 탭 이동, 기간 "6 months" 선택(Total €3,154.47에서 €2,170.12), 스위치 켬과 끔, 차량 radio, 정비 checkbox, 달력 날짜가 눌린다. 스위치는 Tab이 한 번만 멈춘다. | `dumps/r05-a11y.json`(`keys`) |
| 7. 주의 색 대비 | 해결 | 라이트 "1 row will be skipped" #8A5A00이 흰 카드에서 5.93:1이다. 같은 토큰이라 배경 위 글자는 5.39:1(토큰 계산)이다. | `dumps/r05-a11y.json`(`contrast`), `shots/r05-light-import-preview.png` |
| 8. 비텍스트 대비 | 해결 | 꺼진 스위치 테두리 대 배경 라이트 3.62, 다크 4.14:1, 썸 대 트랙 3.37, 3.28:1. 입력칸 테두리는 라이트 흰 칸 3.98, 배경 3.62:1, 다크 3.73, 4.14:1. 캡처에서 꺼진 스위치가 라이트와 다크 모두 보인다. | 선택 안 된 칩 테두리는 1.29(라이트), 1.43:1(다크)이지만 칩 글자로 칩을 알 수 있고 선택 칩 테두리는 7.24:1이라 문제로 보지 않는다. `dumps/r05-a11y.json`(`nontext`), `contact/r05.png` |
| 9. 오류 중 Save | 해결 | 비용 "-3", 규칙 거리 "0", 개월 "0,4", 연식 "1800"에서 오류와 함께 Save가 꺼진다. 연식 "180"은 오류 전이라 Save가 켜져 있지만 누르면 "Enter a year such as 2018"을 보이고 저장하지 않는다. | `dumps/r02-numbers.json`, `dumps/r23-year.json`, `contact/r02-r21.png` |
| 10. 소수 개월 | 해결 | de 개월 "0,4", "1,5"는 "Gib eine ganze Zahl ein"과 함께 Save가 꺼지고 "12"는 저장된다. | `dumps/r02-numbers.json`(`de_reminder`) |
| 11. 큰 주행거리 증가 | 해결 | 이전 46,300 km에서 9,999,999를 넣으면 칸 아래 "Das sind 9.953.699 km mehr…"가 보이고 Save 때 "Diesen Kilometerstand speichern?"을 묻는다. Abbrechen이면 시트가 남고 저장 0건, Speichern이면 저장된다. +5,000은 안내가 없고 +5,001부터 보인다. 첫 기록에는 안내가 없다. 15개 언어 문구가 있다. | `dumps/r02-numbers.json`(`p11_*`), `shots/r02-p11-warning.png`, `shots/r02-p11-confirm.png` |
| 12. 마지막 차량 삭제 | 해결 | 삭제 확인창이 지워질 건수(Daily Golf 31, Camper Van 9, Weekend Roadster 2, 기록 없는 차량 0)와 백업 권유를 말하고, 건수는 시드의 실제 건수와 같다. Settings에서 마지막 차량을 지우면 Garage 탭 첫 화면으로 간다. de 문구도 맞다. | 기록 0건인 차량에도 "Records that will be erased: 0 … Back up…"이 나와 조금 어색하다(사소). `dumps/r12-vehicle-backup.json`, `shots/r12-after-last-vehicle-deleted.png` |
| 13. 잘못된 백업 | 해결 | 차량이 null인 백업은 Settings와 손상 화면 모두에서 "That file isn't an Odomark backup."으로 거절되고 데이터가 그대로이며 새로고침 뒤에도 정상이다. 봉투 버전 99와 payload 버전 99는 "newer version" 안내다. 다른 앱 백업, 잘못된 필드, 잘린 JSON, PNG는 거절되고 정상 백업과 쓰기 실패 중 만든 백업은 복원된다. 검사가 엄격해진 뒤에도 앱이 만든 데이터(정상 사용, 가져오기 7종)는 새로고침 뒤 손상 화면으로 가지 않는다. | 새 문제 N3. `dumps/r12-vehicle-backup.json`, `dumps/r20-regression.json`(`imports_after_reload`) |
| 14. 빠른 두 번 누름, 입력 버림 | 해결 | 차량 Save 두 번, 주유 Save 세 번, 비용 Save 두 번을 빠르게 눌러도 1건이고 화면이 바뀌지 않는다. 입력이 바뀐 시트를 닫으면 "Discard your changes?"를 묻는다(아래 새 확인창 점검). | `dumps/r03-dialogs.json`, `shots/r03-p14-after-double-tap.png` |
| 15. 줄바꿈과 가림 | 일부 해결 | 숫자와 단위가 붙어 있다("54,560 km · 40 L"). 320 zoom 1.3 확인창 버튼이 위아래로 놓여 "Cancel"이 끊기지 않는다. 차량 시트 Make와 Model이 한 줄씩이고 "Volkswagen"이 다 보인다. de 탭 "Einstel-lungen"이 하이픈으로 두 줄이 된다. 규칙 거리 오류가 320과 360에서 footer 위에 보인다. 320x568 zoom 1, 320x568과 360x640 zoom 1.3(en), 360x640 zoom 1.3(de)에서 잘림과 가로 넘침이 0건이다. | 사소: 320x568 zoom 1.3 History는 위 칩 3줄이 고정되어 목록이 약 1행만 보인다(2회차와 같음). `contact/rc320z-p15.png`, `contact/rcdez-p15.png`, `dumps/s04-rc*.json` |
| 16. 칩과 달력 칸 크기 | 일부 해결 | 칩 높이가 44(zoom 1.3에서 57)다. | 사소: 320 폭 달력 날짜 칸 42x44(구현자가 남긴 것), 단위 칩 "L"의 폭 37~38. 둘 다 WCAG 2.5.8 AA(24)는 넘는다. `dumps/r05-a11y.json`(`sizes`), `dumps/s04-rc320.json` |
| 17. 가져오기 안내 | 일부 해결 | 열 지정에서 Odometer를 None으로 하면 꺼진 Preview 바로 위에 "Pick the date, odometer and fuel amount columns to continue."가 보인다. 열 지정 footer의 "Choose another file"은 파일 선택으로 돌아간다. 머리글만 있는 CSV는 "This file has column headings but no rows to import."다. | 사소: 390에서 "Choose another file"이 여전히 두 줄이다(열 지정, 미리보기). 한 줄 텍스트 파일 문구는 N4. `dumps/r17-import-stats.json`, `contact/r17-r18.png` |
| 18. 전체 기간 연비 축 | 해결 | en All time 축이 "Nov 27, 2025", "May 17", "Nov 23, 2026", 12 months가 "Dec 16, 2025"부터 "Nov 23, 2026"이다. 같은 해 안인 6 months는 연도가 없다. | de 360 zoom 1.3에서는 라벨이 "27. Nov. 2025"와 "20. Aug." 두 개만 남아 끝 연도가 안 보인다(사소). `shots/r18-all-time.png`, `shots/r18-de-360z-all-time.png` |

수정 때문에 새로 생긴 문제(모두 사소, 판정에 반영하지 않음):

N1. 사소(UX, 웹 키보드) 시트 안 확인창이 포커스를 가두지 않고, 닫힌 뒤 포커스를 연 버튼으로 돌리지 않는다.
   - 재현: 시드에서 Log fill-up, Odometer 70000, Fuel 40을 넣고 Save에서 Enter로 "Save this odometer reading?"을 연 뒤 Tab을 누른다.
   - 실제: Cancel, Save 다음 Tab이 확인창 밖으로 나가 시트의 배경막 띠(DIV), Close, Date, Odometer로 간다. 확인창이 열린 동안 시트는 `aria-hidden`이라 낭독기는 포커스 위치를 읽지 못한다. Cancel에서 Enter를 누르면 포커스가 Save가 아니라 문서 처음으로 간다. 확인창이 없어도 시트마다 Save 다음 Tab이 화면 위쪽 배경막 띠(`aria-hidden`, tabindex 0)에서 한 번 멈추고 포커스 링이 어두운 배경 위에 그려진다.
   - 원인: `apps/mobile/src/components/Sheet.tsx` 63행 배경 `Pressable`의 `focusable={false}`가 RN Web 0.21에서 tabindex를 없애지 않는다(관찰). 확인창(`components/Feedback.tsx`)이 시트와 같은 Modal 안에 그려져 Modal의 포커스 가둠 범위가 시트 전체다.
   - 제안: 웹에서 배경 `Pressable`을 Tab 순서에서 빼고(`tabIndex={-1}`), 확인창이 열린 동안 시트 내용을 `inert`로 하거나 확인창 안에서 Tab을 순환시키며, 닫힐 때 확인창을 연 버튼으로 포커스를 돌린다.
   - 증거: `dumps/r22-focus.json`, `dumps/r03-dialogs.json`(`p3_confirm_tab_walk`), `shots/r05-switch-focus.png`
N2. 사소(기능) 전체 삭제의 쓰기가 실패한 뒤 Cancel하면 화면과 저장소가 어긋나고, 다음 저장 때 지운 데이터가 되살아난다.
   - 재현: 시드, 쓰기 예외, Settings > Delete all data > Delete, "Couldn't save"에서 Cancel. (가) 새로고침, 또는 (나) 쓰기를 되살린 뒤 비용 하나를 저장하고 새로고침.
   - 실제: Cancel 뒤 Garage에 3대와 기록이 그대로 보이지만 저장소의 garage 키는 이미 지워져 있다. (가)는 첫 화면이 된다. (나)는 화면에 남아 있던 3대와 기록 전체가 다시 저장되어 새로고침 뒤에도 3대가 있다. Try again으로 회복 뒤 다시 시도하면 정상으로 지워진다.
   - 원인: `apps/mobile/src/screens/SettingsScreen.tsx` 134~135행이 `clearAllLocalData` 다음에 `save`를 부르고, `save`가 실패하면 화면을 마지막 저장 상태로 되돌린다.
   - 제안: 빈 garage 쓰기가 성공한 뒤 나머지 키를 지우거나, 쓰기가 실패해도 화면은 빈 상태로 둔다.
   - 증거: `dumps/r21-extra.json`(`delete_all_fail_cancel_reload`), `dumps/r25-resurrect.json`, `shots/r21-delete-all-cancel.png`, `shots/r21-delete-all-after-reload.png`
N3. 사소(UX 문구) 백업이 아닌 JSON 파일에 "newer version" 안내가 나온다.
   - 재현: Settings > Restore from a file에서 `{"hello": "world"}` 파일(`recheck/files/not-a-backup.json`)을 고른다.
   - 실제: "This backup was made by a newer version of Odomark. Update the app and try again." 2회차에는 "That file isn't an Odomark backup."이었다. 앱을 업데이트해도 풀리지 않는 안내다.
   - 원인: `packages/product-core/src/backup.ts` 125행이 오류 메시지에 "schemaVersion"이 있으면 모두 `unsupported_version`으로 보는데, 공용 `parseBackupEnvelope`은 schemaVersion이 없어도 "Unsupported backup schemaVersion: undefined"를 던진다. 74행도 payload에 schemaVersion이 없으면 같은 결과다.
   - 제안: `schemaVersion`이 1보다 큰 숫자일 때만 "newer"로 본다.
   - 증거: `dumps/r12-vehicle-backup.json`(`restore_not-a-backup.json`)
N4. 사소(UX 문구) 쉼표가 든 한 줄 텍스트 파일에 "column headings but no rows"가 나온다.
   - 재현: 가져오기에서 `recheck/files/notes.txt`("Bought winter tyres last week, need to log it later.")를 고른다.
   - 실제: "This file has column headings but no rows to import." 2회차에는 "Couldn't read that file. Save it as CSV (UTF-8) and try again."이었다. CSV가 아닌 파일을 고른 사용자에게 원인을 잘못 알린다.
   - 제안: 머리글이 알려진 열 이름과 하나도 맞지 않으면 기존 "Couldn't read…" 문구를 쓴다.
   - 증거: `dumps/r17-import-stats.json`(`notes_txt`)
N5. 사소(웹 접근성) 칩 역할을 바꾼 뒤 칩 묶음에 이름이 없다.
   - 실제: 차량 칩 radiogroup에 이름이 없고 그 안에 "+ Add vehicle" button이 함께 있다. History 필터 radio 4개와 정비 항목 checkbox는 묶음이 없어 "Service item" 같은 제목과 연결되지 않는다. radio지만 화살표 키 이동은 없고 칩마다 Tab이 멈춘다(누르기는 Enter, Space 모두 된다).
   - 제안: 묶음에 `role="radiogroup"` 또는 `"group"`과 화면 제목을 이름으로 주고, "+ Add vehicle"은 묶음 밖에 둔다.
   - 증거: `dumps/r05-a11y.json`(`radiogroup_dom`, `history_filters`, `service_group`, `ax`)

조정자가 짚은 세 곳의 점검 결과:

- "Discard your changes?": 입력이 바뀐 시트를 X, 바깥 누름, Escape로 닫으면 뜬다. 이름 있는 alertdialog이고 포커스는 Keep editing이다. Keep editing과 Escape는 입력을 그대로 두고, Discard는 저장 0건으로 닫은 뒤 연 버튼으로 포커스를 돌린다. 새 시트를 바로 닫기, 입력했다 지우고 닫기, 편집 시트를 그대로 닫기, 바꿨다 되돌리고 닫기, 규칙 카드의 Edit와 Log service, 정비 저장 뒤 Set reminder로 연 규칙 시트는 묻지 않는다. 스위치만 바꾸거나 규칙 항목만 골라도 묻는다. 저장 실패 뒤 닫을 때도 묻는다. 15개 언어 문구가 있고 de 320x568, tr 360x640(zoom 1.3)에서 버튼이 잘리지 않는다. 증거: `dumps/r03-dialogs.json`(`discard_rules`, `discard_rules_2`), `dumps/r21-extra.json`(`prefill_and_bigjump`), `shots/r03-discard-de-320z.png`
- "Couldn't save"와 Try again: 위 문제 1 행과 같다. 실패 중 다시 시도, 회복 뒤 다시 시도, 취소, Escape, 시트가 이미 닫힌 기록 삭제(창이 화면 위에 뜨고 회복 뒤 Try again이면 "Record deleted"), 15개 언어 문구를 확인했다. 문제는 N2뿐이다.
- 칩 역할: 단일 선택 칩은 radio(checked), 정비 항목은 checkbox(checked), "+ Add vehicle"은 button으로 트리에 나오고 Enter와 Space 모두 동작한다. 선택 상태 표시와 저장값이 맞다. 문제는 N5뿐이다.

1회차 흐름 회귀(새 컨텍스트, 390x844 en 기준): 새 차량(2018 Honda Civic) 추가, 주유 4건(연비 토스트 2건, 부분 주유 포함), 정비 저장 뒤 "Remind you next time?"에서 Set reminder로 규칙 시트가 Engine oil 선택 상태로 열리고 저장되며 알림 예약 1건(2027-12-02 9시)이 생긴다. 비용 저장, History 필터(주유 4, 정비 1, 비용 1, 전체 6), 비용 편집(520), 부분 주유 삭제(확인창, "Record deleted"), Stats 표시, CSV 3종 내보내기(머리글과 행 수), 백업 파일 만들기와 그 파일 복원(건수 같음), 정비 이력 PDF(광고 시청 뒤 "Service history created"), 전체 삭제 뒤 첫 화면과 새로고침 뒤 첫 화면이 모두 정상이다. `?rewarded=fail`은 "The ad didn't load, so the PDF wasn't created…", `?consent=0`은 광고 요청 없이 PDF를 만들고 배너가 없으며, `?notify=denied`는 알림 꺼짐 안내 토스트를 보인다. 가져오기 픽스처 6종과 아주 큰 수(1e400)가 든 CSV를 새 차량으로 넣으면 큰 수 행은 건너뛰고 나머지가 들어가며, 새로고침해도 손상 화면이 아니다(10대, 주유 50건). 15개 언어 360x640 zoom 1.3에서 큰 증가 안내, Discard 창, Couldn't save 창이 각 언어로 나오고 원시 키는 0건이다. 1회차와 2회차의 다른 흐름이 깨진 곳은 없다. 증거: `dumps/r20-regression.json`, `contact/r20.png`, `dumps/s04-rc*.json`

실기기에서만 확인할 수 있는 항목(요청하지 않고 기록만 한다):

- TalkBack: radio, checkbox, switch 상태 낭독, 확인창이 열릴 때 접근성 포커스 이동(`Feedback.tsx`의 Android 경로)과 뒤 시트 숨김(`importantForAccessibility`).
- Android 뒤로 가기: 확인창만 닫히는지, 입력이 있는 시트에서 Discard 창이 뜨는지.
- `decimal-pad`에서 쉼표, 마침표, 공백을 칠 수 있는지. 문제 2의 KRW 단가 경로가 기기 자판에서 실제로 생기는지도 여기서 정해진다.
- 네이티브 SQLite 쓰기 실패 경로와 "Couldn't save".
- 시스템 글꼴 크기 최대, 키보드가 열린 상태의 칸과 footer.
- AC-8(실제 AdMob, UMP, 알림 발송, PDF 공유).

### 구현자 후속 수정(재확인 뒤)

재확인에서 남은 주요 1건과 새로 생긴 문제 중 데이터와 키보드에 걸리는 것을 고쳤다. 구현자 자체 확인은 RN Web 개발 서버에서 돌린 후속 점검 16건, 2회차 수정 점검 38건, 기존 QA 흐름 73건, `pnpm run check`(단위 테스트 56건)이며 모두 통과했다.

| 문제 | 수정 | 확인 |
|---|---|---|
| 2. 단가 칸의 천 단위(주요) | 차량 통화에 일상적으로 쓰는 소수 단위가 없으면(Intl 기준 소수 자리 0: KRW, JPY, IDR, VND, HUF, CLP 등) 단가도 천 단위 기호를 읽는다(`priceUsesGrouping`, 단위 테스트 1건). EUR, USD 같은 통화의 단가는 그대로 소수로만 읽는다. | 구현자 확인: ko(KRW) "1,799" → 단가 1799, 총액 71960. de(EUR) "1.799" → 1.799 |
| N1. 확인창 키보드 | 시트와 달력의 배경 닫기 영역을 웹 Tab 순서에서 뺐다(`tabIndex={-1}`). 확인창 안에서 Tab과 Shift+Tab은 두 버튼 사이만 오간다. 확인창이 닫히면 열 때 포커스가 있던 요소로 돌아가고, 그 요소가 사라졌으면 시트를 연 버튼으로 돌아간다. | 구현자 확인: 숨은 요소의 Tab 정지 0, Tab 4회와 Shift+Tab이 확인창 안, Escape 뒤 Close 버튼, Discard 뒤 Log fill-up |
| N2. 실패한 전체 삭제 | 빈 차고를 먼저 저장하고, 저장에 성공했을 때만 알림을 취소하고 저장소를 비운다. 실패 뒤 취소하면 아무것도 지워지지 않는다. | 구현자 확인: 실패 뒤 취소 시 저장 데이터 동일, 새로고침 뒤 데이터 유지 |
| N3. 백업이 아닌 JSON | 버전 숫자가 지원 버전보다 클 때만 "newer version" 안내를 보인다. 버전이 없거나 숫자가 아니면 손상 파일로 안내한다. 저장 데이터를 읽을 때도 같다(단위 테스트 1건). | 구현자 확인: `{"hello":"world"}`에서 "newer" 문구 없음 |
| N5. 칩 묶음 이름 | 차량, History 필터, 차량 시트의 단위 선택은 이름 있는 radiogroup, 정비 항목은 이름 있는 group이다. "+ Add vehicle"은 차량 radiogroup 밖의 같은 줄에 둔다. | 구현자 확인: 차량 묶음 이름 "Vehicles", 추가 칩이 묶음 밖, History 필터 묶음 이름 "History" |

고치지 않고 남기는 것과 이유:

- N4. 쉼표가 든 한 줄 텍스트 파일: 한 줄짜리 CSV는 머리글만 있는 파일과 구별할 수 없다. "column headings but no rows" 안내는 파일 내용과 맞고 다음 행동(다른 파일 고르기)도 같다.
- 15. 320x568 zoom 1.3의 History: 화면 제목, 차량 칩, 필터가 위에 고정되어 목록이 1행 정도 보인다. 목록은 끝까지 스크롤되고 기록을 열 수 있다. 머리 영역을 목록과 함께 스크롤하는 배치 변경은 다음 개선 후보로 남긴다.
- 16. 320 폭 달력 칸 가로 42와 단위 칩 "L" 폭 37~38: WCAG 2.5.8 AA(24)를 넘고 높이는 44다.
- 17. 390 폭에서 "Choose another file" 두 줄: 버튼이 잘리지 않고 누를 수 있다.
- 실기기 항목은 검수자 목록 그대로 AC-8과 함께 남긴다. `decimal-pad` 자판의 쉼표 입력은 단가 경로와 함께 기기에서 본다.

### 검수자 재확인 2

- 시작·종료 시각·후보 SHA: 2026-12-03T01:40:58Z ~ 2026-12-03T01:53:46Z(KST 10:40:58 ~ 10:53:46), `fbf3fd6`(브랜치 `feat/odomark-v1`). 시작과 끝에 HEAD가 `fbf3fd6`이고 `git diff fbf3fd6 -- apps packages`가 비어 있었다. 추적되지 않은 `round-3.md`는 건드리지 않았다. 개발 서버는 내내 200을 돌려줬고 검수자는 서버를 건드리지 않았다.
- 범위와 환경: 조정자가 정한 대로 문제 2, N1, N2, N3, N5와 이번 수정 주변의 회귀만 봤다. N4, 15, 16, 17은 구현자가 남긴 이유를 받아들이고 다시 보지 않았다. 공용 Playwright Chromium, 항목마다 새 브라우저 컨텍스트를 썼다. 로캘과 시간대는 언어에 맞췄다(ko-KR·Asia/Seoul, id-ID·Asia/Jakarta, vi-VN·Asia/Ho_Chi_Minh, ja-JP·Asia/Tokyo, de-DE·Europe/Berlin, fr-FR·Europe/Paris, en-US·America/New_York). 증거는 `scratchpad/qa/round-2/recheck-2/`의 `scripts/`, `shots/`(30장), `contact/`, `dumps/`, `logs/`, `files/`에 있다. 브라우저 콘솔 오류는 0건이다.

- 기능 판정: passed
- UX 판정: passed

남은 주요 결함이었던 문제 2(단가 칸 천 단위)가 해결되어 기능도 통과다. N1과 N5는 일부만 해결됐지만 둘 다 웹에서만 보이는 사소한 접근성 문제이고 키보드로 핵심 작업을 끝낼 수 있어 판정에 반영하지 않았다.

| 문제 | 판정 | 재확인한 내용 | 남은 것과 증거 |
|---|---|---|---|
| 2. 단가 칸 천 단위 | 해결 | 새 차량의 기본 통화가 언어에 맞게 잡히고(ko KRW, id IDR, vi VND, ja JPY, de·fr EUR, en USD) 단가가 다음처럼 저장된다. ko "1,799"와 "1799"는 1799(총액 71960, "자동 계산: ₩71,960"). id "10.000"과 "10000"은 10000(총액 300000). vi "23.500"과 "23500"은 23500. ja "1,650"은 1650, "170"은 170. de "1.799"와 "1,799", fr "1.799"와 "1,799", en "1.799", "1,799", "3.459"는 모두 소수(1.799, 3.459)다. 통화만 바꿔도 규칙이 따라간다(en에 KRW면 "1,799"가 1799, ko에 USD면 "1.799"가 1.799). 저장한 기록을 다시 열어 Save해도 값이 바뀌지 않는다. Chromium의 통화 소수 자리는 KRW, JPY, IDR, VND, HUF, CLP가 0, EUR, USD, PLN, TRY, BRL, CNY, TWD가 2다. | 기기 항목: `priceUsesGrouping`은 `Intl` 통화 소수 자리를 쓰므로 Android Hermes의 `Intl`이 IDR, VND 등에서 같은 값을 주는지는 기기에서 본다. `dumps/r30-price.json`, `contact/r30-r33.png` |
| N1. 확인창 키보드 | 일부 해결 | 큰 증가, Discard, Couldn't save, 삭제, 전체 삭제 확인창에서 Tab과 Shift+Tab이 두 버튼 사이만 오간다. Escape나 Cancel 뒤에는 확인창을 연 버튼(Save, Delete, Delete all data)으로 포커스가 돌아온다. OK를 Space로 눌러 저장하면 Log fill-up으로, Discard 뒤에는 Log fill-up으로, 쓰기 회복 뒤 Try again이면 Log fill-up으로, 정비 저장 뒤 "Not now"면 + 버튼으로 돌아간다. | 사소(웹): 시트 배경막은 `tabindex=-1`이 됐지만 RN Web Modal의 포커스 가둠이 Modal 안의 첫 요소에 직접 포커스를 주어 여전히 포커스를 받는다. 시트 7종 중 주유 시트만 Odometer로 열리고 나머지 6종(기록 추가, 정비, 비용, 규칙, 차량 편집, 규칙 카드 Edit)과 "Set reminder"로 이어진 규칙 시트는 `aria-hidden` 배경막에 포커스가 간 채 열린다. Save 다음 Tab과 Close 앞 Shift+Tab도 여기 멈추고, 어두운 배경 띠에 포커스 링이 그려지며, 여기서 Enter를 누르면 "Discard your changes?"가 뜬다. 제안: 배경막을 tabindex가 없는 View(웹 클릭이나 responder 처리)로 바꾸고 시트가 열리면 첫 칸이나 제목에 포커스를 준다. 사소(웹): History에서 기록을 지우면 연 항목이 사라져 포커스가 문서 처음으로 간다. `dumps/r31-focus.json`, `dumps/r33-misc.json`, `shots/r31-set-reminder-focus.png`, `contact/r30-r33.png` |
| N2. 실패한 전체 삭제 | 해결 | 쓰기 예외 중 Delete all data에서 "Couldn't save" 뒤 Cancel하면 화면과 저장소가 모두 3대, 29건 그대로이고 알림 예약 2건도 남는다. 쓰기를 되살린 뒤 비용을 저장하고 새로고침해도 데이터가 그대로 이어진다. 회복 뒤 Try again이면 "All data deleted", 첫 화면, 저장 키 0개, 알림 0건이고 새로고침 뒤에도 첫 화면이다. 쓰기 실패가 없는 보통 삭제와 확인창 Cancel도 정상이고, 삭제 뒤 새 차량을 만들 수 있다. | `dumps/r32-n2-n3-n5.json`(`n2_*`), `shots/r32-n2-after-cancel.png` |
| N3. 백업이 아닌 JSON | 해결 | Settings 복원에서 `{"hello":"world"}`, 봉투 버전 없음, 버전 0, 버전 1.5, payload 버전 없음은 "That file isn't an Odomark backup."이다. 봉투 버전 2와 99, payload 버전 99는 "newer version" 안내다. 다른 앱 백업, null 차량, 잘린 JSON은 거절되고 정상 백업은 Replace 확인창이 뜬다. 거절된 경우 모두 저장 데이터가 그대로다. 손상 화면에서도 같은 문구다. 저장 데이터의 버전이 없거나 2이면 시작 때 손상 화면을 보인다. | 버전이 문자열 "2"인 봉투도 "newer"로 본다. 앱이 만들지 않는 형식이라 판정과 무관하다. `dumps/r32-n2-n3-n5.json`(`n3_*`) |
| N5. 칩 묶음 이름 | 일부 해결 | 이름 있는 radiogroup: 차량 "Vehicles"(Garage, History, Stats, 시트 위), History 필터 "History", 차량 시트의 Fuel, Distance, Fuel volume, Show economy as, 가져오기 미리보기의 단위 3묶음. 정비 항목은 group "Work done"이다. "+ Add vehicle"은 묶음 밖에 있고 차량 칩 다음 Tab 위치다. 차량 칩은 Space와 Enter로 바뀐다. | 사소(웹): 묶음이 없는 radio가 남아 있다. 비용 종류 7개, 규칙 정비 항목 15개, 차량 시트 통화 8개, 가져오기 대상 4개다. Stats 기간 radiogroup은 이름이 없다. `dumps/r32-n2-n3-n5.json`(`n5`) |

이번 수정 주변의 회귀:

- 차량 칩 줄: radiogroup을 감싼 뒤에도 320 zoom 1.3, 360 de zoom 1.3, 390에서 칩과 "+ Add vehicle"의 높이와 줄이 맞는다. 가로 스크롤로 "+ Add vehicle"까지 가고 눌러 차량 시트가 열린다. History 필터 Services는 정비 행만 보인다. 증거: `dumps/r32-n2-n3-n5.json`(`layout_*`), `dumps/r33-misc.json`(`hscroll`), `contact/r32.png`
- 확인창 포커스 복귀가 다음 시트를 방해하지 않는다. 정비 저장 뒤 "Set reminder"로 규칙 시트가 열리고 포커스가 시트 안(위 N1의 배경막)에 있다. Not now 뒤 토스트 "Service saved"가 뜬다. 달력은 날짜 칸으로 포커스가 돌아온다.
- 1회차 흐름: 새 차량, 주유 4건(연비 토스트), 정비 뒤 규칙 권유와 규칙 저장, 비용, History 필터와 편집과 삭제, CSV 3종, 백업과 복원(건수 같음), 정비 이력 PDF(광고 시청 뒤 생성), 전체 삭제와 새로고침 뒤 첫 화면이 모두 정상이다. 가져오기 7종(픽스처 6종과 아주 큰 수가 든 CSV)을 넣고 새로고침해도 손상 화면이 아니다(10대, 주유 50건). 증거: `dumps/r34-regression.json`

실기기에서만 확인할 수 있는 항목은 "검수자 재확인"의 목록과 같다. 추가로 Android Hermes `Intl`의 통화 소수 자리(문제 2의 단가 규칙)를 기기 항목에 넣는다.

### 구현자 후속 수정 2(재확인 2 뒤)

재확인 2에서 판정 밖으로 남긴 웹 사소 문제 중 두 가지를 3회차 전에 고쳤다.

- N1 남은 부분: 시트와 달력의 배경 닫기 영역을 누를 수 있는 버튼 대신 터치만 받는 View로 바꿨다. 웹 Modal의 포커스 가둠이 더는 배경막에 포커스를 주지 않는다. 구현자 확인: 주유, 차량, 가져오기 시트에서 열릴 때와 Tab 40회 동안 숨은 요소에 포커스 0회. 시트 위쪽과 달력 바깥을 누르면 여전히 닫힌다.
- N5 남은 부분: 비용 종류, 규칙 정비 항목, 차량 통화, 가져오기 대상은 이름 있는 radiogroup, Drivvo 차량 고르기는 이름 있는 group, Stats 기간은 이름 있는 radiogroup이다. 구현자 확인: 차량 시트의 모든 radio가 이름 있는 묶음 안, Stats 기간 묶음 이름 "Stats".
- History에서 기록을 지운 뒤 포커스가 문서 처음으로 가는 것은 지운 항목 자리가 사라지는 웹 동작이라 남긴다.
