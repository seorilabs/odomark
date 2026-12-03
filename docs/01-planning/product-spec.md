# 제품 기획서 (Product Spec)

승인된 기획서 원본은 작업 공간의 `plans/odomark-spec.md`(v1.0, 2026-12-02 승인)이고, 구현 기준은 [설계 문서](../design/2026-12-02-odomark-v1/design.md)다. 이 파일은 출시 검사에 필요한 요약만 둔다.

- 앱 식별자(slug): `odomark`
- 영문 앱 이름 (기본): `Odomark` (Play 제목 `Odomark: Car Maintenance Log`)
- 한글 앱 이름: `오도마크` (Play 제목 `오도마크: 차량 정비·주유 기록`)
- 핵심 해결 과제(Core Job): 주행거리나 기간 중 먼저 오는 쪽으로 정해지는 다음 정비 시점을 놓치지 않게 하고, 주유·정비·비용 기록을 계정 없이 기기에 남기며 다른 앱에서 가져오고 언제든 무료로 내보낼 수 있게 한다.
- 타깃 ASO 영어 키워드 3개: `car maintenance tracker`, `fuel log`, `oil change reminder`
- 운영 지속성(OPS): 오프라인 우선, 외부 API 의존 없음, 월 수작업 데이터 갱신 0건
- 대체 수단 대비 우위: Drivvo는 내보내기를 유료 플랜에만 열고 Fuelio는 폰을 잃으면 기록이 사라진다는 리뷰가 있다. Odomark는 Fuelio·Drivvo·범용 CSV 가져오기, 광고 없는 무료 CSV·JSON 내보내기, Android 자동 백업을 기본으로 제공한다.
- 독립성 확인(기존 사내 앱과 겹치지 않는 도메인·UI·데이터 구조): SpoolLog(필라멘트 잔량)와 도메인, 데이터 모델(Vehicle, FuelEntry, ServiceEntry, ExpenseEntry, ReminderRule), 홈 구조("Next up" 정비 진행 막대), 테마(종이색 + 레이싱 그린), 아이콘(주행거리계 숫자창)이 모두 다르다. 대조표는 설계 문서의 "SpoolLog와의 차별"에 있다.
