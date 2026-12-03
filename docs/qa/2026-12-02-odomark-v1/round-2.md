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
