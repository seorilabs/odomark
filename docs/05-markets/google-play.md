# Google Play 출시 원장

- 소유 개발자 계정: `Seolee Apps` (`wellknowngeek@gmail.com`, ID `5547060480954653351`)
- 패키지명: `com.seorilabs.odomark`
- 수익화: 무료 배포, Play Billing 없음, AdMob 광고 있음(`ads: true`)
- 개인정보처리방침 URL: `https://www.seorilabs.com/privacy/` (앱 전용 정책이 필요하면 `/apps/<slug>/privacy/` 배포 후 HTTP 200 확인)
- 연락처 이메일: `cs@seorilabs.com`
- 데이터 안전(Data Safety): 계정 수집 없음, 온디바이스 로컬 저장 + 전체 삭제 경로 제공, Google Mobile Ads SDK의 기기·광고 ID·진단 정보 수집/공유 신고
- 콘텐츠 등급(IARC): 전체 이용가 예상. 사용자 간 소통, 위치 공유, 구매 없음
- 대상 연령: 18세 이상(운전자 도구). 광고 포함: 예
- 권한: 인터넷(광고), 알림(정비 예정 로컬 알림, Android 13 이상에서 사용자가 켤 때 요청). 위치, 녹음, 외부 저장소, 다른 앱 위에 그리기는 매니페스트에서 제거한다
- 자동 업로드: `.github/workflows/deploy-google-play.yml` (`ubuntu-latest` + WIF keyless + `scripts/prepare-native.mjs`)
