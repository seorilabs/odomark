# 재설계 UI 검수 3

새 화면·UI 개편(`test-plan.json`의 `redesign: true`, L3)의 마지막 회차 기록이다. 1회차([round-1.md](round-1.md))는 정상 흐름을, 2회차([round-2.md](round-2.md))는 오류·취소·복구·작은 화면·접근성을 봤다. 이 회차는 출시 후보 SHA에서 전체 회귀를 다시 돌리고, 앞 회차가 짧게 본 재시작과 데이터 유지, 많은 기록, 내보낸 파일의 내용, 15개 언어 전체, 다크 모드, 스토어 이미지가 실제 앱과 같은지를 본다.

## 실행 전 계획

- 설계 ID·조건 ID·후보 SHA·변경점: `2026-12-02-odomark-v1`, AC-5·AC-6·AC-7. `747435519e4406413bebb21ebdd8f9e1f8725436`. 2회차 후보(`2965ebf`) 이후 2회차 지적 18건 수정(`3b497c4`), 스토어 이미지 추가(`a43ac82`, 앱 코드 변경 없음), 재확인 뒤 수정(`fbf3fd6`: 소수 단위 없는 통화의 단가, 실패한 전체 삭제, 백업 아닌 JSON, 확인창 포커스, 칩 묶음 이름), 재확인 2 뒤 수정(`7474355`: 배경막 포커스, 남은 묶음 이름). 2회차는 재확인 2에서 기능과 UX 모두 통과했다.
- 계획 작성 시각·실행 순서·통과 기준: 2026-12-03 작성. 아래 표의 순서대로 실행한다. 기능과 UX 각각 "주요 결함 없음"이면 통과다. 주요 결함의 뜻은 2회차와 같다(기록이 틀리게 저장되거나 사라짐, 숫자가 틀림, 다음 행동을 알 수 없음, 핵심 작업을 끝낼 수 없음, 키보드나 스크린 리더로 핵심 작업을 끝낼 수 없음). 사소한 문제는 개선 제안으로 남긴다.
- 구현자·다른 리뷰 에이전트·페르소나: 구현자 `odomark-author-agent`. 검수자 `odomark-review-round-3`(1·2회차 검수자와 다른 새 리뷰 에이전트, 구현 대화와 앞 회차 검수자의 판단 과정을 받지 않고 앞 회차 문서만 읽는다). 페르소나: Fuelio에서 3년치 기록을 옮겨 오는 미국 운전자(mi, US gal), 두 대를 굴리는 프랑스 가족(km, L, 쉼표 소수, 다크 모드), 휴대전화를 바꾸며 백업 파일로 옮기는 사용자.
- 실제 환경·데이터·저장 경로: RN Web 개발 서버 `http://localhost:8091`(후보 SHA 작업 트리). 공용 Playwright Chromium, 항목마다 새 브라우저 컨텍스트. 뷰포트 360x640과 390x844, 다크는 `color_scheme="dark"`. 큰 글자는 `html { zoom: 1.3 }`으로 근사한다. 가져오기 파일은 `packages/product-core/tests/fixtures/`, 많은 기록은 검수자가 만든 1만 건 백업, 스토어 이미지는 `play-store/screenshots/`와 `play-store/assets/feature-graphic-1024x500.png`. 증거는 `scratchpad/qa/round-3/`에 저장하고 검수 뒤 NAS로 옮긴다.
- 핵심 기능 전체 목록: `vehicles-and-garage-home`, `fuel-log-and-economy`, `service-and-expense-log`, `history-timeline`, `stats-charts`, `reminders-and-notifications`, `csv-import`, `local-data-backup-export`, `service-history-pdf`, `ads-and-consent`, `startup-settings-i18n`.
- 이어받는 영향 없는 기반 기능: 없음(첫 출시).

웹 검수 런타임의 한계는 1·2회차와 같다. 광고는 자리표시자와 가드 판정 기록(`window.__odomarkAds`), 알림은 예약 계획 기록(`window.__odomarkNotifications`), PDF는 HTML 다운로드(`window.__odomarkLastExport`)로 대체된다. 실제 AdMob, UMP, 알림 발송, PDF, 시스템 글꼴 배율, TalkBack, Android 뒤로 가기와 `decimal-pad` 키보드는 AC-8 실기기 항목으로 남긴다.

| 항목 | 기능 기대 결과 | UX 기대 결과 | 오류·복구 재현 | 남길 증거 |
|---|---|---|---|---|
| 1. 전체 회귀 AC-5 (모든 기능) | 첫 실행 → 차량 2대 → 주유 10건(가득·부분·누락) → 연비가 손계산과 일치 → 정비 → 예정 카드 갱신 → 규칙 → 가져오기 미리보기·반영 → 내보내기 → JSON 복원 → 전체 삭제 → 새로고침 뒤 첫 화면 | 1회차와 같은 흐름이 2회차 수정 뒤에도 같은 순서로 막힘 없이 끝난다 | 1회차 오류 경로(이름 없이 저장, 이전보다 작은 주행거리, 같은 파일 재가져오기) | 덤프, 손계산표, 스크린샷 |
| 2. 재시작과 데이터 유지 (`local-data-backup-export`, `reminders-and-notifications`) | 기록을 남기고 탭을 닫았다 새 탭으로 열면 기록, 선택 차량, 설정, 마지막 백업일이 같다. 알림 계획이 재시작 뒤 같은 목록으로 다시 만들어진다 | 다시 열었을 때 마지막에 보던 차량이 보인다 | 저장 중 새로고침, 저장소 쓰기 실패 뒤 새로고침 | 덤프 비교, `__odomarkNotifications` |
| 3. 손상 데이터 복구 (`local-data-backup-export`) | 저장 데이터가 잘못된 JSON, 모양이 틀린 기록, 더 높은 schemaVersion이면 복구 화면이 뜨고 원본 사본이 남는다. 백업 복원과 새로 시작이 동작하고 다시 열어도 같은 상태다 | 무슨 일이 났고 무엇을 고를 수 있는지 안다 | 복구 화면에서 잘못된 백업 파일 고르기 | 스크린샷, 저장소 키 목록 |
| 4. 내보낸 파일 내용 (`local-data-backup-export`, `service-history-pdf`) | CSV 3종과 JSON 백업의 행 수, 단위, 소수 표기, 날짜가 화면 기록과 같다. JSON을 새 컨텍스트에 복원하면 덤프가 같다. 정비 이력서에 그 차량의 정비만 날짜순으로 담긴다 | 파일 이름에서 앱, 차량, 날짜를 알 수 있다 | 기록 0건 차량 내보내기 | 내보낸 파일, 비교 결과 |
| 5. 많은 기록 AC-6 | 1만 건 백업 복원 뒤 Garage 첫 표시, History 열기, Stats 열기, 주유 저장 시간을 데스크톱과 CPU 4배 감속에서 3회씩 잰다. 숫자가 손계산 표본과 맞다 | History를 끝까지 스크롤할 수 있다 | — | 측정값 JSON |
| 6. 15개 언어 전체 (`startup-settings-i18n`) | 360x640에서 15개 언어 모두 Garage, History, Stats, Settings, 주유 시트 오류, 확인창, 가져오기에서 넘침과 원시 키가 없다. 날짜·숫자·통화가 언어 형식이다 | 번역이 화면 목적과 맞고 영어가 섞이지 않는다 | — | 언어별 스크린샷 |
| 7. 다크 모드와 큰 글자 | 다크 390x844와 다크 360x640 zoom 1.3에서 모든 탭과 시트 7종의 글자와 컨트롤이 보이고 겹치지 않는다 | 본문 4.5:1, 큰 글자와 컨트롤 테두리 3:1 이상 | — | 스크린샷, 대비 계산표 |
| 8. 광고 배치 재확인 (`ads-and-consent`) | 시트 입력 중, 가져오기, 백업·복원, 확인창 중에는 전면 광고 판정이 없다. 저장 뒤 가드 판정이 빈도 상한을 지킨다. 동의 없음(`?consent=0`)이면 광고 요청 0건 | 배너가 Save와 탭 바를 가리지 않는다 | 보상형 실패(`?rewarded=fail`) | `__odomarkAds`, 스크린샷 |
| 9. 2회차 수정의 부작용 | 입력 버림 확인, 저장 실패 확인창, 두 번 누름 방지, 칩 역할(radio, checkbox, button), 천 단위 읽기, 큰 증가 경고가 일반 흐름을 막지 않는다. 입력하지 않은 시트는 확인 없이 닫힌다 | 확인창이 꼭 필요한 때만 나온다 | — | 스크린샷, 접근성 트리 |
| 10. 스토어 이미지 충실도 | `play-store/screenshots/` 휴대전화 6장, 7인치 6장, 10인치 6장과 대표 이미지가 후보 SHA의 실제 화면과 같고, 없는 기능이나 다른 문구를 보이지 않는다 | 첫 두 장에서 앱이 무엇을 하는지 알 수 있다 | — | 비교 스크린샷 |

## 실행 후 관찰·판정

- 시작·종료 시각·실제 후보 SHA: 2026-12-03T02:01:45Z ~ 2026-12-03T02:40:27Z(KST 2026-12-03 11:01:45 ~ 11:40:27), `747435519e4406413bebb21ebdd8f9e1f8725436`. 저장소 HEAD는 계획 커밋 `2ffab85`(`feat/odomark-v1`)이고, 시작과 끝에 `git diff 7474355 HEAD -- apps packages`와 `git status --short apps packages`가 모두 비어 있음을 확인했다. 검수 도중 앱 코드는 바뀌지 않았다. 개발 서버 `http://localhost:8091`은 모든 항목에서 응답했고 끝에도 200이었으며, 검수자는 서버를 건드리지 않았다. 이 문서 말고는 저장소 파일을 바꾸지 않았다(스토어 캡처 방법은 10번 참고).
- 검수 환경: 공용 Playwright 1.63.0, Chromium 153.0.8010.12(headless), 항목마다 새 브라우저 컨텍스트(2번 재시작만 한 컨텍스트에서 탭을 닫고 새 탭을 열었다), 화면 배율 2. 언어별 로캘과 시간대는 en-US America/New_York, ko-KR Asia/Seoul, ja-JP Asia/Tokyo, de-DE Europe/Berlin, fr-FR Europe/Paris, es-ES Europe/Madrid, pt-BR America/Sao_Paulo, it-IT Europe/Rome, nl-NL Europe/Amsterdam, pl-PL Europe/Warsaw, tr-TR Europe/Istanbul, id-ID Asia/Jakarta, vi-VN Asia/Ho_Chi_Minh, zh-CN Asia/Shanghai(zh-Hans), zh-TW Asia/Taipei(zh-Hant)다. 검수 시각 때문에 앱의 오늘은 en과 pt-BR이 2026-12-02, 나머지 언어가 2026-12-03이다. 뷰포트 360x640과 390x844, 다크 `color_scheme="dark"`, 큰 글자 근사 `html { zoom: 1.3 }`을 썼고 5번은 CDP `Emulation.setCPUThrottlingRate` rate 4로도 쟀다. 데이터는 1번에서 화면으로 만든 차고 두 개다. fr은 Clio familiale(km, L, EUR)과 Kangoo(디젤), en은 Commuter(mi, US gal, USD)와 Cabin Car(km, L, CAD)에 Fuelio 가져오기로 생긴 Test Roadster가 더해졌다. en 백업(`files/01-en-light-390-odomark-backup-2026-12-02.json`, 3대, 주유 17건, 정비 4건, 비용 1건, 규칙 2개)을 2번과 6~9번의 시드로 썼다. 5번은 검수자가 만든 1만 건 백업(`files/05-10k-backup.json`, 2대, 주유 8,000건, 정비 1,200건, 비용 800건, 2005~2026년, 1.76 MB)이다. 가져오기 파일은 `packages/product-core/tests/fixtures/`의 `fuelio-quoted-mi.csv`와 `generic-fuelly.csv`다. 스크립트와 증거는 `scratchpad/qa/round-3/`의 `scripts/`, `shots/`(349장), `contact/`(모아보기 19장), `dumps/`, `files/`, `logs/`에 있고 아래 경로는 이 폴더 기준이다. 콘솔 오류는 5번 1만 건 복원 단계의 React 중복 key 경고 2건뿐이다(문제 2).

| 항목 | 실제 관찰·증거 | 기능/UX 문제·사용자 영향 | 수정 제안 | 판정 |
|---|---|---|---|---|
| 1. 전체 회귀 AC-5 (모든 기능) | fr 다크 360x640과 en 라이트 390x844에서 1회차 흐름을 처음부터 끝까지 돌렸다. 이름 없이 저장하면 "Saisissez un nom", "Enter a name"과 저장 0건이다. 새 차량 기본값은 fr km, L, L/100 km, EUR, en mi, US gal, mpg (US), USD다. 주유 10건(가득, 부분, 누락, 쉼표 소수, "21 480"과 "30,000" 같은 천 단위 입력)이 입력값 그대로 저장됐다. 탱크별 토스트는 fr 7,0, 6,6, 6,8, 6,3, 6,3 L/100 km(손계산 7.000, 6.581, 6.842, 6.293, 6.344, 누락 구간 제외), en 33.0, 35.3, 32.7, 33.7, 33.5 mpg(손계산 33.019, 35.256, 32.653, 33.663, 33.503)다. Garage 평균은 fr 6,6(손계산 6.567), en 33.7(33.739), 오늘 추정 주행거리는 fr 26 516 km(26 515.7), en 33,845 mi(33 844.5)다. Stats 12개월은 fr 587,40 €, 4 300 km, 0,14 €/km, 6개월은 515,40 €, 3 750 km, en 12개월은 $303.00이다. 이전보다 작은 주행거리는 "Inférieur au relevé précédent (24 300 km)", "Lower than the previous reading (32,560 mi)"와 함께 Save가 꺼지고 저장 0건이며, 닫으면 입력 버림 확인창이 뜬다. 정비를 저장하면 "Remind you next time?"이 뜨고 규칙 시트에 Engine oil이 골라져 있으며, 미리보기 "39 600 km ou le 5 oct. 2027", "40,300 mi or Oct 5, 2027"을 거쳐 카드가 fr 306일·13 046 km, en 307일·6,310 mi로 손계산과 같다. Not logged 상태의 타이어 규칙을 카드에서 기록하면 "Encore 10 000 km", "10,000 mi left"가 된다. 알림 계획은 2건(fr 2027-10-05, 2027-12-02, en 2027-09-12, 2028-02-26, 모두 09:00)이다. Fuelio 가져오기는 미리보기 주유 5, 정비 2, 비용 1, 건너뜀 1줄(11행)이고 "8 records"가 들어간다. 같은 파일을 다시 고르면 대상이 Test Roadster로 자동 선택되고 "Already in this vehicle and skipped: 8", "Import 0 records"가 꺼져 0건이 더해진다. CSV 3종은 17, 4, 1행이고 백업 내용은 저장 상태와 같다. 기록 하나를 지운 뒤 복원하면(확인창 "3대, 22건") 상태가 백업과 같고 새로고침 뒤에도 같다. 전체 삭제 뒤 첫 화면, 저장 키 0개, 알림 계획 []이고 새로고침 뒤에도 첫 화면이며, 다시 복원하면 백업과 같다. 예상하지 못한 확인창은 없었다. 증거: `dumps/01-fr-dark-360-observations.json`, `dumps/01-en-light-390-observations.json`, `dumps/01-*-handcalc.csv`, `shots/01-fr-dark-360-a-welcome.png`~`q-after-restore-reload.png`, `shots/01-en-light-390-*.png`, `contact/01-noname-lower.png` | 없음 | — | 통과 |
| 2. 재시작과 데이터 유지 (`local-data-backup-export`, `reminders-and-notifications`) | en 시드에 주유 1건을 더하고 백업한 뒤 탭을 닫고 같은 컨텍스트의 새 탭으로 열었다. 저장 상태 JSON이 완전히 같고, 선택 차량 Cabin Car(칩과 화면 제목), "Last backup Dec 2, 2026", 알림 계획 2건(2027-08-06, 2028-01-03)이 같다. 저장 직후 0, 15, 60, 250 ms에 새로고침해도 4번 모두 저장됐고 손상 화면은 나오지 않았다. 쓰기 예외를 넣고 저장하면 "Couldn't save / Your phone may be low on storage. Free up some space, then try again."과 Cancel, Try again이 뜨고 시트와 입력(34200)이 남는다. 그 상태에서 새로고침하면 마지막 정상 상태와 같고 34200 기록은 없다. 증거: `dumps/02-restart-observations.json`, `shots/02-restart-a-before-close.png`, `shots/02-restart-b-after-reopen.png`, `shots/02-restart-c-after-inflight-reloads.png`, `shots/02-restart-d-write-failed.png`, `shots/02-restart-e-after-reload-write-failed.png` | 사소: 앞 주유를 빠뜨린 채 저장한 탱크가 "166 mpg (US)"로 아무 안내 없이 보인다(문제 4). 웹 스텁은 알림 권한을 페이지마다 잊어서, 권한을 다시 주지 않은 재시작에서는 계획이 비어 있다. OS가 권한을 기억하는 실기기에서 확인할 항목이다. | 문제 4 참고 | 통과 |
| 3. 손상 데이터 복구 (`local-data-backup-export`) | 잘못된 JSON(fr 다크), 모양이 틀린 기록(en), schemaVersion 2(de)를 저장소에 넣고 열었다. 세 경우 모두 복구 화면 "Your saved data couldn't be opened / A copy was kept on this device. Restore from a backup file, or start over."(fr, de 번역)가 뜨고, 원본 키가 남으며 `garage.v1.corrupt.<시각>` 사본 내용이 원본과 같다. 복구 화면에서 백업이 아닌 JSON, 잘린 백업, CSV를 고르면 "That file isn't an Odomark backup."이고 상태는 그대로다. 정상 백업을 고르면 "Backup restored"이고 다시 열어도 같다. Start over는 확인창("Odomark startet leer. Die beschädigte Kopie bleibt auf diesem Gerät.")에서 취소하면 복구 화면에 남고, 확인하면 첫 화면이며 다시 열어도 첫 화면이다. 증거: `dumps/03-corrupt-observations.json`, `shots/03-corrupt-a-invalid-json-1-screen.png`~`3-restored.png`, `shots/03-corrupt-b-bad-shape-*.png`, `shots/03-corrupt-c-newer-schema-*.png`, `files/03-not-a-backup.json`, `files/03-truncated-backup.json` | 사소: 손상된 채로 열 때마다 사본이 하나씩 늘고(두 번 열면 2개) 복원이나 새로 시작 뒤에도 남는데, 사용자는 사본을 볼 수 없다(문제 6). 더 높은 schemaVersion도 "열 수 없다"는 일반 문구라 앱을 업데이트하면 된다는 것을 모른다(문제 7). | 문제 6, 7 참고 | 통과 |
| 4. 내보낸 파일 내용 (`local-data-backup-export`, `service-history-pdf`) | fr과 en 차고에서 CSV 주유 17행, 정비 4행, 비용 1행이 백업 기록과 값 하나하나 같다. 날짜는 ISO, 소수는 ".", 차량 안에서 날짜순이고 단위 열(`distance_unit`, `volume_unit`, `currency`)이 차량 설정과 같다. fr 백업을 새 ja 컨텍스트에 복원하면(확인창 "車3台と記録22件") 저장 상태가 백업과 같고 새로고침 뒤에도 같다. 정비 이력서는 Clio familiale 2행(날짜순, 합계 €189.90), Test Roadster 2행(€140.35)으로 그 차량 정비만 담긴다. 정비 0건인 Kangoo는 "先にKangooの整備を記録してください。"로 막힌다. 기록 0건 차량은 CSV 목록이 "0 rows"로 보이고 내보내면 머리글만 든 파일과 "CSV file created", 이력서는 "Log a service for Empty Car first."다. 파일 이름: `odomark-fuel.csv`, `odomark-services.csv`, `odomark-expenses.csv`, `odomark-backup-2026-12-03.json`, `odomark-service-history-clio-familiale.html`(웹), "マイカー"는 `odomark-service-history-vehicle.html`, "Citroën C3"는 `citro-n-c3`. 증거: `dumps/04-exports-observations.json`, `files/01-*-odomark-*.csv`, `files/01-*-odomark-backup-*.json`, `files/04-exports-ja-odomark-service-history-*.html`, `shots/04-exports-ja-report-clio.png`, `shots/04-exports-empty-settings.png` | 사소: 계획의 UX 기대("파일 이름에서 앱, 차량, 날짜를 알 수 있다")와 다르다. CSV 이름에 날짜가 없고, 이력서 이름에 날짜가 없으며 라틴 문자가 아닌 차량 이름은 "vehicle"이 된다(문제 5). 내용은 모두 맞다. | 문제 5 참고 | 통과 |
| 5. 많은 기록 AC-6 | Settings에서 1만 건 백업을 고르면 "This backup has 2 vehicles and 10000 records."이고, 확인 뒤 94 ms에 "Backup restored", 저장 상태가 백업과 같다. 숫자는 검수자 손계산과 모두 같다. Long Hauler 마지막 탱크 41.5 mpg(12.2 better), 평균 31.2, 오늘 추정 401,732 mi. Stats 6개월은 76탱크 평균 31.3, $3,724.42, 6,828 mi, $0.55/mi, 12개월은 152탱크 30.9, $6,528.13, 13,645 mi, $0.48, 전체 기간은 3,348탱크 31.2, $235,900.37, 301,568 mi, 264개월이다. History는 197번 스크롤(35초)로 가장 오래된 2005-01-06 기록까지 닿았고 DOM 행은 77개로 가상화돼 있다. 3회 중앙값(ms, 1만 건 데스크톱, 1만 건 CPU 4배, 작은 데이터 데스크톱, 작은 데이터 CPU 4배): Garage 첫 표시 165, 554, 159, 440. History 열기 58, 146, 47, 110. Stats 열기 15, 53, 19, 38. Garage 탭 19, 48, 17, 31. 주유 저장에서 토스트까지 33, 148, 28, 86. 12번의 저장이 모두 성공했다. 설계 목표 1.5초 안이다. 증거: `dumps/05-perf-observations.json`, `dumps/05-10k-handcalc.json`, `logs/05-perf-run.log`, `shots/05-perf-a-garage-10k.png`, `shots/05-perf-b-stats-*.png`, `shots/05-perf-c-history-end.png`, `scripts/gen_10k.py` | 사소: 전체 기간 연비 차트의 점 key가 겹쳐 React 경고가 난다(문제 2). 22년치 전체 기간 축의 가운데 라벨에 연도가 없고 3,348개 점이 겹쳐 읽을 수 없다(문제 3). | 문제 2, 3 참고 | 통과 |
| 6. 15개 언어 전체 (`startup-settings-i18n`) | 360x640에서 15개 언어마다 Garage 위·아래, History, Stats 위·아래, Settings 위·아래, 주유 시트 오류 3종, 큰 증가 확인창, 입력 버림 확인창, 전체 삭제 확인창, 가져오기 선택·미리보기·미리보기 아래, 가져오기 토스트 15장을 찍었다(225장). 잘린 글자, 화면 밖 요소, 가로 넘침, 원시 키, 영어 그대로인 문구가 모든 언어에서 0건이다. 형식 예: de "2. Dez. 2026 · 34.000 mi", "392,99 $", "33,7 mpg (US)". fr "34 000 mi", "392,99 $US". pl "2 gru 2026", "392,99 USD". ko "2026년 12월 2일", "US$392.99". ja "2026年12月2日", "$392.99". vi "2 thg 12, 2026", "392,99 US$". 차트 aria-label과 비용 요약, 오류 문구("Must be more than 0" 등), 확인창, 토스트("Imported 8 records")가 모두 언어별로 번역돼 있고 화면 목적과 맞는다. 증거: `dumps/06-lang-observations.json`, `logs/06-lang-run.log`, `shots/06-lang-<언어>-*.png`, `contact/06-en-ko.png`, `contact/06-ja-de.png`, `contact/06-fr-es.png`, `contact/06-pt-BR-it.png`, `contact/06-nl-pl.png`, `contact/06-tr-id.png`, `contact/06-vi-zh-Hans.png`, `contact/06-zh-Hant-en.png`, `contact/06-rest-de-ptBR-vi.png` | 사소: tr 대문자 소제목이 "SIRADAKI BAKIMLAR", "EKIM 2026", "VERILERIN"으로 터키어 대문자 규칙(İ)과 다르다(문제 9). ja, zh-Hans, zh-Hant의 정비 항목 나열이 "エンジンオイル, オイルフィルター"처럼 영어식 쉼표다(문제 10). | 문제 9, 10 참고 | 통과 |
| 7. 다크 모드와 큰 글자 | 다크 390x844와 다크 360x640 zoom 1.3에서 탭 4개의 위·아래, 시트 7종(차량 편집, 기록 추가, 주유 오류, 정비, 비용, 규칙, 가져오기)의 위·아래, 가져오기 미리보기, 전체 삭제 확인창을 찍고 계산했다. 잘린 글자와 가로 넘침은 0건이다. 겹침 계산이 잡은 쌍은 모두 고정 탭 바나 시트 footer 아래로 스크롤된 내용이었고 모아보기에서 실제 겹침은 없었다. 시트 footer의 Save는 모든 시트에서 화면 안에 있고 눌린다. 글자 대비는 390에서 1,099개 중 비활성이 아닌 미달 2개, 360 zoom 1.3에서 680개 중 0개다(아래 대비 표). 입력칸 테두리는 다크 4.14:1, 라이트 3.62:1로 2회차 #8이 고쳐졌다. 꺼진 스위치는 트랙이 배경과 1.26:1이지만 썸이 트랙과 3.28:1로 상태가 보인다. 증거: `dumps/07-dark-observations.json`, `dumps/07b-fields-observations.json`, `contact/07-390-tabs.png`, `contact/07-390-sheets-a.png`, `contact/07-390-sheets-b.png`, `contact/07-360z-tabs.png`, `contact/07-360z-sheets-a.png`, `contact/07-360z-sheets-b.png` | 사소: 차량 편집 시트의 잠긴 단위 칩 "mi", "US gal" 글자가 4.15:1이고 비활성으로 노출되지 않는다. 선택 안 된 칩과 외곽선 보조 버튼의 테두리가 1.29~1.43:1로 계획 문구의 3:1에 못 미친다(문제 12). | 문제 12 참고 | 통과 |
| 8. 광고 배치 재확인 (`ads-and-consent`) | 첫 실행 세션에서 주유 시트 입력 중, 입력 버림, 가져오기 중과 뒤, 백업, 복원 확인창과 복원 뒤, 전체 삭제 확인창에서 `__odomarkAds` 판정이 0건이다. 그 세션의 저장 2건은 `first_session_exempt`다. 두 번째 세션 저장 순서대로 `min_actions_not_met`, 표시, `min_actions_not_met`, `cooldown`이고, 표시 122초 뒤 저장은 다시 표시된다. 정비 이력서 보상형 광고 뒤 저장 2건은 `min_actions_not_met`, `cooldown`(유예 180초)이며, 쿨다운과 떼어 본 별도 실행에서도 보상형 뒤 두 번째 저장이 표시되지 않았다(대조 실행은 표시). 배너는 History와 Stats에만 있고 360·390 모두 배너 아래 끝이 탭 바 위 끝과 같아(360: 517~573, 탭 573) 겹치지 않는다. History에서 편집 시트를 열면 Save가 배너 자리를 덮고 눌린다. `?consent=0`은 배너 0개, Settings 광고 선택 행 없음, 저장 판정 `no_consent`, 이력서는 광고 없이 만들어진다. `?consent=eea`는 Settings에 광고 선택 행이 있다. `?rewarded=fail`은 "The ad didn't load, so the PDF wasn't created. Check your connection and try again."이고 파일이 없으며, 다시 시도해도 같은 안내다. CSV 3종과 백업 내보내기는 판정 0건이다. 증거: `dumps/08-ads-observations.json`, `dumps/08b-grace-observations.json`, `dumps/10b-noads-observations.json`, `logs/08-ads-run.log`, `shots/08-ads-*.png`, `contact/08-ads.png` | 사소: 저장 직후 0.35~0.7초 사이에 다른 시트를 열면, 0.7초에 내려지는 전면 광고 판정이 그 시트가 열린 상태에서 "표시"로 나온다(문제 1). 계획의 "시트 입력 중 판정 없음"과 다르다. 동의가 없어 광고가 나오지 않는데도 이력서 행과 확인창이 "짧은 광고가 먼저 나온다"고 말한다(문제 8). | 문제 1, 8 참고 | 통과 |
| 9. 2회차 수정의 부작용 | 입력하지 않은 시트 9종(새 차량, 차량 편집, 기록 추가, 주유, 정비, 비용, 새 규칙, 규칙 편집, 가져오기)과 History에서 연 주유, 정비, 비용 편집 시트를 X, Escape, 배경막으로 닫으면 36번 모두 확인창 없이 닫힌다. 값을 바꿨다가 원래대로 되돌린 편집도 확인 없이 닫힌다. 메모를 바꾸면 "Discard your changes?"가 뜨고 Keep editing이면 값이 남으며, Discard면 저장값이 그대로다. Save를 같은 자리에서 두 번 누르면 1건만 저장되고 탭은 Garage에 남는다. 쓰기 실패 확인창에서 Try again은 실패가 계속되면 같은 확인창을 다시 보이고, 회복 뒤 누르면 저장되고 시트가 닫히며 새로고침 뒤에도 1건이다. Cancel이면 입력이 남고 회복 뒤 Save로 저장된다. 이전 기록보다 300, 5,000 mi 큰 값은 경고 없이 저장되고 5,001 mi는 칸 안내와 확인창 "Save this odometer reading?"이 뜬다. 천 단위와 소수는 en "45,000", "1,036.50", de "45.000", "45,5", 단가 "1,799", fr "45 000", "80,08", ko KRW 단가 "1,799"가 45000, 1036.5, 45.5, 81.85, 80.08, 71960으로 저장되고 안내 "Berechnet: 81,85 €", "자동 계산: ₩71,960"이 맞다. Enter로 시트를 열면 포커스가 시트 안(주유는 Odometer 칸)으로 가고 Tab이 시트 안에서 돌며, Escape 뒤 포커스가 연 버튼으로 돌아온다. 접근성 트리에서 탭은 selected 상태, 차량, Category, Fuel, Distance, Fuel volume, Show economy as, Currency, History 필터, Stats 기간 칩은 이름 있는 radiogroup 안의 radio(checked 상태), 정비 항목은 "Work done" group 안의 checkbox다. 시트는 `role=dialog`, `aria-modal=true`다. 증거: `dumps/09-sidefx-observations.json`, `dumps/09b-sidefx-observations.json`, `dumps/09-sidefx-ax.json`, `shots/09-sidefx-discard-dialog.png`, `shots/09b-sidefx-a-couldnt-save.png`, `shots/09b-sidefx-b-after-retry.png` | 없음. 확인창은 입력이 바뀐 경우, 저장 실패, 5,000 초과 증가에서만 나왔다. | — | 통과 |
| 10. 스토어 이미지 충실도 | 저장소 스크립트 `play-store/source/capture_store_images.py`는 대표 이미지를 만들 때 자기 폴더에 임시 파일 `.feature-phone.png`를 쓴다. 저장소에 쓰지 않으려고 이 스크립트와 `demo-backup.json`을 증거 폴더 `scripts/store-capture-copy/`로 복사해(바이트 동일 확인) `--out files/store-recapture`로 실행했다(02:35:18Z~02:35:57Z, 원본 캡처와 같은 KST 날짜). 휴대전화 6장, 7인치 6장, 10인치 6장, 대표 이미지 1장 모두 저장소 파일과 픽셀까지 같다(차이 0픽셀). 크기는 1080x1920, 1152x2048, 1440x2560, 1024x500이다. 화면 속 문구와 기능은 모두 실제 앱 화면이고, 대표 이미지 문구 "Service reminders and fuel log. Offline. No account."와 en-US 스토어 설명의 주장(오프라인, 계정 없음, Fuelio·Drivvo 가져오기, 광고 없는 CSV와 백업 내보내기, 광고 뒤 정비 이력서)은 이번 검수에서 확인한 동작과 맞는다. 첫 장은 정비 예정 카드(Air filter Overdue, Engine oil 23 days left)와 Log fill-up, 둘째 장은 주유 기록 시트라 정비 알림과 주유 기록 앱임을 두 장 안에 알 수 있다. 증거: `dumps/10-store-diff.json`, `files/store-recapture/`, `logs/10-store-recapture.log`, `contact/10-store-phone.png`, `contact/10-store-tablets.png`, `scripts/s10_diff.py` | 사소: 스크린샷은 `hideDevBanner=1`로 광고 배너를 숨겨 찍혀 History, Stats 실제 화면과 배너 한 줄이 다르다(문제 13). 휴대전화 04-history에 "9.52 US"와 "gal"이 다른 줄로 갈라진 모습이 그대로 실려 있다(문제 11). | 문제 11, 13 참고 | 통과 |

- 기능 판정: passed
- UX 판정: passed

기능과 UX 모두 주요 결함이 없다. 기록이 틀리게 저장되거나 사라진 경우, 손계산과 다른 숫자, 다음 행동을 알 수 없는 화면, 끝낼 수 없는 핵심 작업, 키보드로 끝낼 수 없는 핵심 작업을 찾지 못했다. 2회차 지적 18건의 수정과 그 뒤 두 번의 후속 수정(`fbf3fd6`, `7474355`)은 일반 흐름을 막지 않았다. 아래 13건은 모두 사소이며 판정에 반영하지 않았다. 출시 전에 가장 먼저 볼 것은 문제 1이다. 기록에는 영향이 없지만 실기기에서는 사용자가 막 연 시트 위로 전면 광고가 뜰 수 있어 AdMob의 예상치 못한 전면 광고 정책과 겹칠 수 있다.

발견한 문제(심각한 순):

1. 사소(기능, 광고) 저장 직후 0.35~0.7초 안에 다른 시트를 열면, 전면 광고 판정이 그 시트가 열린 상태에서 "표시"로 내려진다.
   - 재현: `?lang=en` 시드 차고를 두 번째 실행으로 연다(첫 세션 면제 회피). 주유 1건 저장. 다음 주유를 저장하고 0.38초 뒤 Garage의 + (Add another record)를 누른다.
   - 기대: 시트가 열려 있거나 사용자가 다음 작업을 시작했으면 전면 광고를 보이지 않는다(계획 8번 "시트 입력 중에는 판정이 없다").
   - 실제: Add a record 시트가 열린 상태에서 저장 클릭 682 ms 뒤 `interstitial_after_save` 판정이 `shown: true`로 기록됐다. 실기기라면 막 연 시트 위로 전면 광고가 뜬다. 시트와 입력은 사라지지 않는다.
   - 원인: `apps/mobile/src/App.tsx` 106~112행 `afterSave`가 700 ms 뒤 `recordCoreTaskCompleted`를 무조건 부른다. 그 사이 시트나 확인창이 열렸는지 보지 않고 타이머도 취소하지 않는다. 시트가 닫힌 뒤 누름을 막는 `CLOSE_SHIELD_MS`는 350 ms라 350~700 ms 사이 누름은 통과한다.
   - 제안: 시트나 확인창이 열리면 대기 중인 판정 타이머를 취소하거나, 판정 시점에 열린 시트가 있으면 광고를 띄우지 않고 다음 기회로 넘긴다.
   - 증거: `dumps/08-ads-observations.json`(`session3_race`), `shots/08-ads-s3-race-add-sheet-open.png`
2. 사소(기능) 탱크가 100개를 넘으면 연비 차트 점의 React key가 겹친다.
   - 재현: 1만 건 백업을 복원하고 Stats를 연다.
   - 실제: 콘솔에 "Encountered two children with the same key" 경고가 `Feb 1315`, `Jun 1365` key로 2건 남는다. React는 이 경우 점이 중복되거나 빠질 수 있다고 경고한다. 이번 검수의 유일한 콘솔 오류다.
   - 원인: `apps/mobile/src/components/charts/Charts.tsx` 106행 `key={`${pt.label}${i}`}`가 구분자 없이 이어 붙여 "Feb 13"+"15"와 "Feb 1"+"315"가 같아진다. 191행 막대 key `bar.label + i`도 같은 방식이다.
   - 제안: `key={`${pt.dateIso}-${i}`}`처럼 구분자를 넣거나 index만 쓴다.
   - 증거: `logs/05-perf-console-errors.log`, `logs/05-perf-restore-console.log`
3. 사소(UX) 여러 해에 걸친 전체 기간 Stats에서 축 라벨에 연도가 빠지고 점이 겹친다.
   - 재현: 1만 건 백업, Stats, Long Hauler, All time.
   - 실제: 연비 축이 "Jan 8, 2005 · Nov 9 · Mar 1 · Nov 30, 2026"이라 가운데 두 라벨이 어느 해인지 모른다. 비용 막대 축은 "Jan 2005, Jan 2012, Jun, Sep, Dec, Mar, Dec"로 1월이 아닌 라벨에 연도가 없다. 연비 점 3,348개가 겹쳐 선과 추세를 읽을 수 없다. 2회차 #18은 해가 바뀌는 첫 점에 연도를 붙였지만 라벨로 뽑힌 점이 그 점이 아니면 연도가 없다.
   - 제안: 기간이 1년을 넘으면 모든 축 라벨에 연도를 붙인다. 점이 많으면 월 평균으로 묶어 그린다.
   - 증거: `shots/05-perf-b-stats-0.png`
4. 사소(UX) 앞 주유를 빠뜨린 탱크의 비정상 연비를 안내 없이 보인다.
   - 재현: en 시드(Commuter 마지막 가득 주유 32,560 mi)에서 34,150 mi, 4 gal로 가득 주유를 저장한다.
   - 실제: "Fill-up saved · 398 mpg (US) this tank". 같은 상황에서 166 mpg, 193 mpg도 봤다. 계산은 입력대로 맞지만 평균(33.7)의 몇 배라 사용자는 무엇이 잘못됐는지 모른다.
   - 제안: 탱크 연비가 평균과 크게 다르면 "앞 주유를 빠뜨렸나요?" 안내와 "I missed logging a fill-up" 켜기를 제안한다.
   - 증거: `dumps/02-restart-observations.json`(`a_fill_toast`), `dumps/09-sidefx-observations.json`(`double_tap.toast`), `dumps/09b-sidefx-observations.json`(`after_recovery_toast`)
5. 사소(UX) 내보낸 파일 이름으로 날짜와 차량을 알 수 없는 경우가 많다(계획 4번 UX 기대).
   - 실제: CSV는 늘 `odomark-fuel.csv`, `odomark-services.csv`, `odomark-expenses.csv`라 여러 번 내보내면 구분되지 않는다. 이력서는 날짜가 없고, "マイカー"는 `odomark-service-history-vehicle`, "Citroën C3"는 `citro-n-c3`가 된다. 백업은 `odomark-backup-2026-12-03.json`으로 날짜가 있다.
   - 제안: CSV와 이력서 이름에 날짜를 붙이고(`odomark-fuel-2026-12-03.csv`), 차량 이름은 유니코드 글자를 남기거나 음역한다.
   - 증거: `dumps/04-exports-observations.json`(`report_names`, `empty_exports`), `files/01-fr-dark-360-odomark-fuel.csv`
6. 사소(기능) 손상 데이터 사본이 실행할 때마다 늘고 복구 뒤에도 남는다.
   - 재현: 3번처럼 손상 데이터를 넣고 앱을 두 번 연 뒤 백업을 복원한다.
   - 실제: `garage.v1.corrupt.<시각>` 사본이 열 때마다 하나씩 생겨 2개가 되고, 복원이나 새로 시작 뒤에도 남는다. 사본 크기는 원본과 같아 1만 건이면 하나에 약 1.76 MB다. 화면에서 사본을 내보내거나 지울 방법이 없다.
   - 제안: 같은 내용이면 한 번만 남기고, 복원이나 새로 시작에 성공하면 오래된 사본을 정리하거나 최근 1개만 둔다. 복구 화면에 사본 내보내기를 둔다.
   - 증거: `dumps/03-corrupt-observations.json`(`copies_after_second_open`, `keys_end`)
7. 사소(UX) 저장 데이터의 schemaVersion이 앱보다 높아도 일반 손상 문구가 나온다.
   - 재현: 저장소의 `schemaVersion`을 2로 바꿔 연다(`?lang=de`).
   - 실제: "Deine gespeicherten Daten konnten nicht geöffnet werden"과 복원, 새로 시작만 보인다. 새 버전에서 쓴 데이터라 앱을 업데이트하면 열린다는 안내가 없다.
   - 제안: 더 높은 버전이면 "Odomark를 업데이트하면 열 수 있다"는 안내를 먼저 보이고 새로 시작은 뒤로 둔다.
   - 증거: `shots/03-corrupt-c-newer-schema-1-screen.png`
8. 사소(UX) 광고 동의가 없어 광고가 나오지 않을 때도 이력서가 광고를 본다고 말한다.
   - 재현: `?consent=0`, Settings, Service history PDF.
   - 실제: 행 설명 "Watch a short ad to create it.", 확인창 "A short ad plays first."와 버튼 "Watch ad and create"인데, 판정 `no_consent`로 광고 없이 바로 "Service history created"다.
   - 제안: 광고를 요청할 수 없으면 광고 문구 없이 "Create"로 보인다.
   - 증거: `dumps/08-ads-observations.json`(`consent=0`), `shots/08-ads-consent-0-after-report.png`
9. 사소(UX) tr 대문자 소제목이 터키어 대문자 규칙을 따르지 않는다.
   - 실제: "SIRADAKI BAKIMLAR"(바른 표기 SIRADAKİ), "EKIM 2026"(EKİM), "VERILERIN"(VERİLERİN).
   - 원인: `apps/mobile/src/theme/tokens.ts` 83행 `overline`의 `textTransform: "uppercase"`. 웹은 모든 언어에서 `<html lang="en">`이라 영어 규칙으로 바꾼다. 네이티브는 플랫폼 구현에 따라 다르다(실기기 항목).
   - 제안: 소제목 문자열을 `toLocaleUpperCase(locale)`로 바꿔 넘기고, 웹은 문서 `lang`을 앱 언어로 맞춘다.
   - 증거: `shots/06-lang-tr-1-garage.png`, `shots/06-lang-tr-3-history.png`, `shots/06-lang-tr-6-settings.png`
10. 사소(UX) ja, zh-Hans, zh-Hant의 정비 항목 나열이 영어식 쉼표다.
    - 실제: History "エンジンオイル, オイルフィルター", "机油, 机油滤芯", "機油, 機油芯". 이 언어들은 "、"를 쓴다.
    - 제안: `Intl.ListFormat(locale, { type: "unit" })`이나 번역 키로 나열 구분자를 둔다.
    - 증거: `shots/06-lang-ja-3-history.png`, `shots/06-lang-zh-Hans-3-history.png`, `shots/06-lang-zh-Hant-3-history.png`
11. 사소(UX) 단위 "US gal"이 단위 안에서 줄바꿈된다.
    - 실제: 360 폭 History 행 "32,560 mi · 10.2 US"와 "gal"이 다른 줄이다. 휴대전화 스토어 이미지 04-history에도 "9.52 US"와 "gal"로 실려 있다. 2회차 #15에서 숫자와 단위 사이는 붙었지만 단위 안의 공백은 일반 공백이다.
    - 제안: 단위 라벨 안의 공백도 줄바꿈 없는 공백으로 바꾼다.
    - 증거: `shots/06-lang-en-3-history.png`, `play-store/screenshots/phone/04-history.png`
12. 사소(UX) 다크 모드의 잠긴 단위 칩과 컨트롤 테두리 대비.
    - 실제: 기록이 있는 차량 편집 시트에서 잠긴 "mi", "US gal" 글자가 4.15:1이고(묶음 opacity 0.55), 비활성으로 노출되지 않아 누를 수 있는 것처럼 읽힌다. 선택 안 된 칩(radio, checkbox)은 테두리 1.43:1, 채움 1.11:1, 외곽선 보조 버튼(Log service, Set a reminder, Cancel, Choose another file)은 테두리 1.29:1이다. 글자가 컨트롤을 알려 주므로 사용에는 지장이 없다.
    - 제안: 잠긴 칩은 opacity 대신 `textMuted`(4.5:1 이상)와 `disabled` 상태로 보인다. 칩과 보조 버튼 테두리를 `textMuted` 계열로 올린다.
    - 증거: `dumps/07-dark-observations.json`(`summary`), `shots/07-dark-390-sheet-vehicle-top.png`
13. 사소(UX) 스토어 스크린샷에 광고 배너가 없다.
    - 실제: 캡처 스크립트가 `hideDevBanner=1`로 배너를 숨겨 History와 Stats 이미지가 실제 화면보다 배너 한 줄(56pt)만큼 내용을 더 보인다. 스토어 설명은 "Odomark is free and shows ads."라고 밝힌다.
    - 제안: 그대로 두려면 이 차이를 의도로 기록하고, 실제 화면과 같게 하려면 History와 Stats 캡처에 배너 자리를 남긴다.
    - 증거: `play-store/source/capture_store_images.py` 42행, `shots/08-ads-banner-360-history.png`, `contact/10-store-phone.png`

대비 계산: Chromium에서 글자의 계산된 색과 조상 요소를 거슬러 합성한 배경색으로 WCAG 2.x 대비를 계산했다. 입력칸은 테두리를 가진 바깥 요소, 스위치는 트랙과 썸 색으로 쟀다. 원본은 `dumps/07-dark-observations.json`과 `dumps/07b-fields-observations.json`이다.

| 쌍 | 실제 위치(예) | 다크 390 | 다크 360 zoom 1.3 | 기준 |
|---|---|---|---|---|
| 모든 보이는 글자 | 탭 4개 위·아래, 시트 7종 위·아래, 가져오기 미리보기, 전체 삭제 확인창 | 1,099개 중 미달 2(잠긴 칩) | 680개 중 미달 0 | 4.5:1, 큰 글자 3:1 |
| 잠긴 단위 칩 글자 | 차량 편집 "mi", "US gal" 13px | 4.15 | 화면 밖 | 미달(문제 12) |
| 꺼진 Save, "Import 0 records" | 오류 중 주유 시트, 같은 파일 재가져오기 | 2.25 | 2.25 | 비활성 예외 |
| 입력칸 테두리 / 시트 배경 | Fuel, Total cost, Note | 4.14(라이트 3.62) | 같음 | 통과 |
| 오류 입력칸 테두리 | Odometer 오류 | 6.93(라이트 7.24) | 같음 | 통과 |
| 꺼진 스위치 트랙 / 배경, 썸 / 트랙 | "I missed logging…" | 1.26, 3.28(라이트 1.07, 3.37) | 같음 | 썸으로 통과 |
| 켜진 스위치 트랙 / 배경 | "Filled the tank" | 6.93(라이트 7.24) | 같음 | 통과 |
| 선택 안 된 칩 테두리, 채움 | 차량 칩, 필터, 단위, 정비 항목 | 1.43, 1.11 | 같음 | 3:1 미달(문제 12) |
| 외곽선 보조 버튼 테두리 | Log service, Set a reminder, Cancel | 1.29 | 같음 | 3:1 미달(문제 12) |

실기기에서만 확인할 수 있는 것(기기 요청 없이 기록만 남긴다):

- OS가 알림 권한을 기억한 상태에서 앱을 다시 열었을 때 알림 계획이 같은 목록으로 다시 만들어지는지, 09:00에 실제로 오는지. 웹 스텁은 권한을 페이지마다 잊는다(2번).
- 네이티브 저장소에서 저장 중 앱 강제 종료, 실제 저장 공간 부족에서 "Couldn't save"와 Try again 흐름(2번, 9번은 웹 `localStorage` 예외로 대신했다).
- 저장 뒤 0.35~0.7초에 시트를 열었을 때 실제 AdMob 전면 광고가 그 시트 위에 뜨는지(문제 1). 보상형 광고 실패의 실제 SDK 오류, UMP 동의 양식과 Settings 광고 선택 행이 여는 개인정보 옵션 양식, 동의 없음에서 네트워크 광고 요청이 0건인지.
- TalkBack이 칩의 radio, checkbox 상태와 묶음 이름, 탭 선택, 잠긴 단위 칩을 어떻게 읽는지(문제 12). 시트가 열렸을 때 배경으로 이동하지 않는지(웹은 `aria-modal=true`만 있고 배경이 inert가 아니다).
- Android 뒤로 가기가 입력한 시트에서 버림 확인창을, 확인창 위에서는 확인창만 닫는지.
- `decimal-pad` 키보드가 en, de, fr, ko에서 "."과 ","를 보이는지, 천 단위 입력이 실제로 들어가는지.
- Hermes `Intl`의 통화 소수 자리, es, it, pl의 네 자리 숫자 묶음("6278 mi"), tr 대문자 변환(문제 9), ja·zh 나열(문제 10).
- 시스템 글꼴 배율과 소프트 키보드가 열린 360 폭에서 마지막 칸과 Save(zoom 1.3은 근사다).
- PDF 렌더링과 공유, 실제 파일 이름(웹은 .html), 기기 파일 선택기, CSV와 백업 공유 대상 앱, 스토어 설명이 말하는 Android 기기 백업으로 기록이 옮겨지는지.
- 1만 건 기록의 실제 기기 성능(웹 CPU 4배 감속 Garage 첫 표시 554 ms는 근사다).

## 수정·재확인·남은 문제

3회차는 기능과 UX 모두 통과했다. 판정 밖 사소 13건 중 출시 전에 고칠 만한 6건을 고쳤다. 구현자 자체 확인은 RN Web 개발 서버에서 돌린 3회차 수정 점검 9건, 2회차 점검 38건과 후속 점검 24건, 기존 QA 흐름 73건, 15개 언어 360x640 zoom 1.3 캡처(넘침과 원시 키 0건), `pnpm run check`(단위 테스트 57건)이며 모두 통과했다.

| 문제 | 수정 | 확인 |
|---|---|---|
| 1. 막 연 시트 위의 전면 광고 판정 | 저장 뒤 700 ms 대기가 끝났을 때 시트나 확인창이 열려 있으면 광고 가드를 부르지 않고 넘긴다(`App.tsx`의 `afterSave`). | 구현자 확인: 저장 420 ms 뒤 Add a record를 열면 판정 0건, 그냥 저장하면 판정 1건 |
| 2. 연비 차트 점 key 겹침 | 점 key를 순번만으로 만든다(`Charts.tsx`). | 구현자 확인: 1만 건 전체 기간 Stats에서 key 경고 0건 |
| 6. 손상 사본 누적 | 사본을 고정 키 하나(`garage.v1.corrupt`)에 덮어쓴다. 복원이나 새로 시작 뒤에도 사본은 남는다(손상 화면 문구 "A copy was kept on this device"와 같다). | 구현자 확인: 세 번 열어도 사본 1개 |
| 10. ja, zh 나열 구분자 | `listSeparator(locale)`로 ja, zh-Hans, zh-Hant는 "、", 나머지는 ", "를 쓴다. History와 정비 이력서에 적용했다(단위 테스트 1건). | 구현자 확인: ja History "エンジンオイル、オイルフィルター" 형식 |
| 11. "US gal" 줄바꿈 | History에서 단위 안의 공백도 줄바꿈 없는 공백으로 바꾼다. 휴대전화 스토어 이미지 `04-history.png`를 다시 찍었다(다른 18장은 바이트가 같다). | 구현자 확인: History 글자에 일반 공백이 든 "US gal" 0건 |
| 12. 잠긴 단위 칩 | 기록이 있는 차량의 단위 칩을 실제 비활성(`disabled`, `aria-disabled`)으로 노출한다. 비활성 컨트롤은 WCAG 1.4.3 대비 기준에서 빠지고, 화면 낭독기가 잠김을 읽는다. 눌러도 값이 바뀌지 않는 동작은 같다. | 구현자 확인: 다크에서 단위 칩 5개 모두 `aria-disabled=true`, 눌러도 선택 유지 |

고치지 않고 남기는 것과 이유:

- 3. 여러 해 전체 기간 Stats: 처음과 끝, 해가 바뀌는 첫 점에는 연도가 붙는다. 22년치처럼 점이 수천 개인 경우 월별 묶음 같은 차트 설계 변경이 필요해 다음 개선 후보로 남긴다.
- 4. 앞 주유를 빠뜨린 탱크의 연비: 기록대로 계산한 값이고, 주유 시트의 "I missed logging a fill-up before this one" 스위치로 그 구간을 뺄 수 있다. 이상값 안내는 다음 개선 후보다.
- 5. 내보낸 파일 이름: 백업 파일에는 날짜가 있다. CSV와 이력서 이름에 날짜와 비라틴 차량 이름을 넣는 것은 다음 개선 후보다.
- 7. 저장 데이터가 더 새 버전일 때 문구: Play에서는 앱을 이전 버전으로 되돌릴 수 없어 사용자가 만나기 어렵다. 15개 언어 새 문구가 필요해 다음 개선 후보로 남긴다.
- 8. 광고 동의가 없을 때 이력서 문구: 사용자는 광고 없이 문서를 받으므로 손해가 없다. 동의 상태별 문구는 15개 언어 새 문구가 필요해 다음 개선 후보로 남긴다.
- 9. tr 대문자: 웹 문서의 `lang`이 언제나 en이라 생긴다. Android는 기기 로캘로 대문자를 만들므로 실기기 항목으로 확인한다.
- 12의 나머지(선택 안 된 칩과 보조 버튼 테두리 1.29~1.43:1): 칩과 버튼은 글자로 식별되어 테두리가 식별에 필요하지 않다.
- 13. 스토어 스크린샷의 광고 배너: 개발 빌드의 배너는 "Adaptive banner (test slot)" 자리표시자라 실제 광고 모습이 아니다. 자리표시자를 넣으면 오히려 실제 앱과 달라진다.
- 실기기 항목은 검수자 목록을 AC-8과 함께 실기기 확인 요청에 넣는다.

### 검수자 재확인

- 시작·종료 시각·후보 SHA: 2026-12-03T03:08:43Z ~ 2026-12-03T03:22:36Z(KST 12:08:43 ~ 12:22:36), `46a004d`(`46a004d1fbdef56499ea488c7cf75839ea072ea4`, 브랜치 `feat/odomark-v1`). 시작과 끝 모두 HEAD가 `46a004d`이고 `git status --short`가 비어 있었으며, 끝에 `git diff 46a004d HEAD -- apps packages play-store`도 비어 있었다. 검수자는 저장소 파일을 하나도 바꾸지 않았다. 스토어 이미지는 캡처 스크립트의 사본으로 증거 폴더에 다시 찍었다. 개발 서버 `http://localhost:8091`은 끝에도 200이었고 검수자는 서버를 건드리지 않았다.
- 범위와 환경: 조정자가 정한 대로 문제 1, 2, 6, 10, 11, 12와 이번 수정(광고 타이머, 칩 비활성, History 부제목, 정비 이력서) 주변의 회귀만 봤다. 고치지 않은 3, 4, 5, 7, 8, 9, 13과 12의 나머지(칩과 보조 버튼 테두리)는 구현자가 남긴 이유를 받아들이고 다시 보지 않았다. 공용 Playwright 1.63.0과 Chromium 153.0.8010.12(headless)로 항목마다 새 브라우저 컨텍스트를 열었고, 로캘과 시간대는 3회차와 같이 언어에 맞췄다(10, 11번은 15개 언어 모두). 데이터는 3회차 en 백업(`files/01-en-light-390-odomark-backup-2026-12-02.json`)과 1만 건 백업(`files/05-10k-backup.json`)이다. 증거는 `scratchpad/qa/round-3/recheck/`의 `scripts/`, `shots/`(31장), `contact/`(3장), `dumps/`(9개), `files/`, `logs/`에 있고, 아래 경로는 이 폴더 기준이다. 재확인 중 콘솔 오류는 0건이다.

- 기능 판정: passed
- UX 판정: passed

다시 본 6건이 모두 해결됐고, 수정 주변에서 회귀를 찾지 못했다. 아래 "남은 것"은 모두 사소한 관찰이라 판정에 반영하지 않았다.

| 문제 | 판정 | 재확인한 내용 | 남은 것과 증거 |
|---|---|---|---|
| 1. 막 연 시트 위의 전면 광고 판정 | 해결 | 3회차와 같은 절차를 썼다. 두 번째 실행에서 주유 1건을 저장하고, 다음 저장 0.38초 뒤 Add a record나 Log fill-up 시트를 열었다. 두 경우 모두 판정이 0건이다(3회차는 682 ms에 `shown: true`). 시트를 닫고 다시 저장하면 판정이 표시로 나온다. 건너뛴 저장은 행동 수에 들어가지 않는다. 같은 시점에 연 시트를 0.7초 전에 닫으면(저장 클릭 467 ms, 581 ms 뒤) 판정이 668~672 ms에 정상으로 나오고(표시), 1.67초 뒤에 닫으면 건너뛴다. 저장 0.46초 뒤 Settings 탭의 Delete all data로 확인창을 열어도 판정은 0건이고, Cancel 뒤 차량 3대가 그대로다. 정비 저장 뒤 "Remind you next time?"이 열린 2초 동안도 판정은 0건이다. Not now를 누르면 723 ms 뒤 판정이 나온다(표시). Set reminder를 누르면 규칙 시트가 열린 동안 0건이고 규칙 저장 뒤에도 0건이다. 이 경로의 저장은 수정 전에도 세지 않았다. 그냥 저장했을 때 빈도 가드는 전과 같다. 첫 세션은 `first_session_exempt` 2건, 두 번째 세션은 `min_actions_not_met`, 표시, `min_actions_not_met`, `cooldown` 순이고, 판정은 저장 클릭 679~682 ms 뒤에 나온다. | 판정을 건너뛴 저장은 빈도 계산에서 빠지므로 광고가 조금 덜 나올 뿐이다. 참고(웹, 이번 수정과 무관): 시트를 연 뒤 0.15초 안에 누른 Escape는 포커스가 아직 여는 버튼에 있어 시트를 닫지 못한다. 0.3초부터는 포커스가 시트로 들어가 닫히고, 입력 뒤 Escape는 Discard 확인창을 띄운다. `Sheet.tsx`는 이번 diff에서 바뀌지 않았고 사람이 누를 수 없는 간격이라 문제로 보지 않는다. 처음에 Escape로 잰 "열고 바로 닫기"와 "입력 뒤 Discard" 시도는 이 때문에 시트가 닫히지 않아, 닫기 버튼과 Delete all data 확인창으로 다시 쟀다. 증거: `dumps/r1-ads-observations.json`, `dumps/r1b-dialog-observations.json`, `dumps/r1c-close-observations.json`, `dumps/r1d-escape-observations.json`, `shots/r1-ads-b-add-record-open.png`, `shots/r1-ads-e-not-now-prompt.png`, `shots/r1b-dialog-delete-all-open.png` |
| 2. 연비 차트 점 key 겹침 | 해결 | 1만 건을 시드한 en, vi, ko에서 Stats의 두 차량마다 6개월, 12개월, 전체 기간을 열었다(18화면). "same key" 경고를 포함해 콘솔 오류가 0건이다. 연비 점 수는 76, 152, 3,348로 세 언어와 두 차량에서 같고, 빠지거나 겹친 점이 없다. | 비용 막대 key(`Charts.tsx`의 `bar.label + i`)는 구분자 없는 방식 그대로다. 이번 18화면에서는 경고가 없었지만, 라벨이 숫자로 끝나는 언어에서는 이론상 겹칠 수 있다(사소). 증거: `dumps/r2-chart-observations.json`, `shots/r2-chart-en-Long-Hauler-all.png` |
| 6. 손상 사본 누적 | 해결 | 잘못된 JSON(fr 다크), 모양이 틀린 기록(en), schemaVersion 2(de)를 각각 세 번 열었다. 사본 키는 매번 `garage.v1.corrupt` 하나이고 내용이 원본과 같으며, 원본 키도 남는다. 복구 화면에서 백업이 아닌 파일은 "Ce fichier n'est pas une sauvegarde Odomark."로 거절되고 상태가 그대로다. 백업을 복원하면 상태가 백업과 같다. 새로 시작은 확인창 취소면 복구 화면에 남고, 확인하면 첫 화면이다. 다시 열면 각각 Garage와 첫 화면이다. 복원이나 새로 시작 뒤에도 사본 1개가 원본 그대로 남는다(구현자 설명과 같음). | 사본을 화면에서 보거나 내보낼 방법은 여전히 없다. 고정 키 하나라 나중에 다른 손상이 생기면 앞 사본이 새 사본으로 바뀐다. 둘 다 사소하다. 증거: `dumps/r6-corrupt-observations.json`, `shots/r6-corrupt-*-screen.png`, `shots/r6-corrupt-*-after-reopen.png` |
| 10. ja, zh 나열 구분자 | 해결 | 항목 2개짜리 정비 행(Engine oil, Oil filter)을 History에서 봤다. ja "エンジンオイル、オイルフィルター", zh-Hans "机油、机油滤芯", zh-Hant "機油、機油芯"이고, 나머지 12개 언어는 ", "다(ko "엔진오일, 오일 필터", de "Motoröl, Ölfilter" 등). 정비 이력서(웹 HTML)의 작업 칸도 ja, zh-Hans, zh-Hant는 "、", en, ko, de는 ", "다. 6개 언어 모두 "Service history created"(번역)가 뜬다. | 없음. 증거: `dumps/r10-11-observations.json`, `files/r10-11-*-odomark-service-history-commuter.html`, `shots/r10-11-*-history.png`, `contact/r10-11-history.png` |
| 11. "US gal" 줄바꿈 | 해결 | 15개 언어 History(360x640)에서 공백이 든 단위("US gal", "gal (US)", "미국 갤런")는 모두 줄바꿈 없는 공백으로 들어가고, 일반 공백으로 든 단위는 0건이다. 화면에서도 en "32,560 mi ·" 다음 줄이 "10.2 US gal"이고, ko "10.2 미국 갤런", de와 fr "10,2 gal (US)"가 한 덩어리로 줄을 바꾼다. 휴대전화 스토어 이미지 `04-history.png`는 "Nov 17, 2026 · 50,888 mi ·" 다음 줄이 "9.52 US gal"이다. 후보 SHA에서 다시 찍은 19장(휴대전화 6장, 7인치 6장, 10인치 6장, 대표 이미지)이 모두 저장소 파일과 픽셀까지 같다. 15개 언어 History에서 잘린 글자는 0건이다. | 공백이 없는 CJK 단위는 글자 사이에서 줄이 바뀐다(ja "10.2 米ガ"와 "ロン", zh-Hant "5.5 美"와 "制加侖"). 일본어와 중국어 줄바꿈 관례상 허용되는 범위라 새 문제로 보지 않는다. 증거: `contact/store-phone-04-before-after.png`, `dumps/store-diff.json`, `files/store-recapture/`, `shots/r10-11-ja-history.png` |
| 12. 잠긴 단위 칩 | 해결 | 다크 390x844에서 기록이 있는 Commuter의 편집 시트를 봤다. km, mi, L, US gal, UK gal 5개가 `aria-disabled=true`, `tabindex=-1`이고, 접근성 트리에서 disabled이며 선택 상태(mi, US gal)는 유지된다. 클릭, Space, Enter로 선택이 바뀌지 않는다. Tab은 연료 칩에서 단위 칩을 건너 표시 단위 칩으로 간다. 비활성 컨트롤이라 글자 대비 4.15:1은 WCAG 1.4.3의 예외다. 연료, 표시 단위, 통화 칩은 활성이고 눌러 바뀐다. 닫으면 Discard 확인창이 뜨고, 버리면 저장값이 그대로다. 손대지 않은 편집 시트는 확인 없이 닫힌다. 새 차량 시트, 기록이 없는 차량 편집, 가져오기 미리보기의 단위 칩은 활성이고, 고른 값(km, UK gal)으로 저장된다. | 칩과 보조 버튼 테두리 1.29~1.43:1은 구현자 이유대로 남겼다(다시 보지 않음). 증거: `dumps/r12-chips-observations.json`, `shots/r12-chips-a-edit-with-records.png`, `shots/r12-chips-b-import-units.png` |

이번 수정 주변의 회귀:

- 광고 타이머: 위 1번처럼 그냥 저장하면 첫 세션 면제, 최소 행동 수, 쿨다운이 3회차와 같은 순서로 나온다. 판정을 건너뛴 뒤 다음 저장에서 가드가 다시 정상 판정한다. 정비 이력서 보상형 흐름은 en, ko, ja, de, zh-Hans, zh-Hant에서 생성까지 끝난다. 증거: `dumps/r1-ads-observations.json`(`a_session1`, `a_session2`, `b_*.next_plain_save`), `dumps/r10-11-observations.json`(`report_toast`)
- 칩 비활성: 비활성은 기록이 있는 차량의 거리와 연료량 단위에만 걸린다. 같은 칩 부품을 쓰는 연료, 표시 단위, 통화, 가져오기 단위는 Tab 순서와 선택 동작이 그대로다(위 12번).
- History 부제목: 15개 언어 360x640에서 잘림이 0건이다. en, ko, de, fr, ja, zh-Hant 화면에서 날짜, 주행거리, 상호의 구분점과 줄바꿈이 자연스럽다. 증거: `contact/r10-11-history.png`
- 정비 이력서: 위 10번처럼 6개 언어에서 생성되고 작업 칸 구분자가 언어에 맞는다. 파일 이름은 `odomark-service-history-commuter.html`(웹)로 3회차와 같다.
- Stats: 1만 건 전체 기간 화면 모양은 3회차와 같다(축 연도와 점 겹침은 남긴 문제 3). 증거: `shots/r2-chart-en-Long-Hauler-all.png`

실기기에서만 확인할 수 있는 항목은 3회차 목록과 같다. 다음 두 가지를 더한다. 저장 직후 시트를 열 때 네이티브 Modal이 열리는 시점과 0.7초 판정이 실제 AdMob 전면 광고 없이 지나가는지(문제 1), 그리고 TalkBack이 잠긴 단위 칩을 "사용할 수 없음"으로 읽는지(문제 12)다.
