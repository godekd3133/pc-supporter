# Sites 업데이트 · 2026-11-16

## 요청과 결과

현재 앱 기준으로 기존 PC Supporter Site를 업데이트하고 배포했다.

- URL: https://pc-supporter-catalog.minkyu-andy.chatgpt.site
- 공개 범위: 기존 public 유지.
- 저장 버전: 3.
- 배포 ID: appgdep_6afa7ae678ec8191a6e6a53db4bf865b.
- Sites 소스 커밋: 4b8a75943c6e3626dbea80d30679cbc5f4cad345.
- 기준 앱: 575c021. 운영 HTML과 로컬 dist의 진입 번들 index-DpJV5xFa.js 및 CSS index-Dv-FkpTo.css가 일치했다.
- 소스: artifacts/site-current-20261116/.sites-checkout/.
- 배포 패키지: artifacts/pc-supporter-site-20261116.tar.gz.

## 변경

9월 정적 오프라인 카탈로그 대신 고정된 운영 웹 https://pc-supporter.3-39-79-1.sslip.io 를 요청하는 Sites Worker를 배포했다. 화면, 정적 자산, API 모두 기존 Sites 주소로 제공한다. 앱 코드를 별도 복제하지 않으므로 이후 운영 웹 배포도 반영된다. 앱 저장소 소스, 운영 서버, DB, 환경 변수는 변경하지 않았다.

Worker는 변경 요청의 원래 Origin을 검증하고 고정 upstream의 Origin으로 변환한다. 임의 upstream을 받지 않으며 전달된 proxy 및 Authorization 헤더를 제거한다. API와 HTML에는 no-store를 적용한다. 기존 오프라인 service worker 갱신 시 해당 PC Supporter shell/catalog cache만 삭제하고 등록을 해제한다. localStorage는 삭제하지 않는다. 이전 Sites 버전 2로 되돌릴 수 있다.

## 확인

- Worker 테스트 4개 통과: 외부 출처 변경 요청 차단, 구형 service worker 해제, 요청 본문·쿠키 전달/redirect 변환, 실제 운영 home·health·CPU catalog 조회.
- 빌드와 ESM fetch export 검증 통과.
- Sites 배포 응답: succeeded, version 3.
- 실제 배포 URL /api/health: HTTP 200, engineVersion 2.65.0, PostgreSQL ready=true, adminSecurity.productionReady=true.
- /catalog 직접 HTTP 요청: HTTP 200, 현재 앱 진입 번들 확인.
- 실제 브라우저: 배포 홈의 용도/예산 진입과 카탈로그 탐색 확인. CPU 상품 목록·가격·상세 스펙·가격 추이 표시 확인.

## 한계와 후속

- AI 상담 메시지 발송, 견적 생성 전체 흐름, 서버 저장/공유 쓰기, 관리자 로그인은 이번 배포 검증에서 실행하지 않았다.
- 브라우저에 설치된 구형 service worker의 실제 업데이트 전환은 별도 장기 사용 환경에서 확인하지 않았다. 해당 브라우저가 새 worker를 확인해야 캐시 전환이 일어난다.
- 운영 웹과 Sites는 서로 다른 출처다. 브라우저 초안 및 소유자 세션은 출처 간 자동 이전되지 않는다.
- 이 Site는 운영 서버 가용성과 응답 시간에 의존한다. 프록시 경유 요청의 운영 서버 rate limit은 원본 사용자별 동작을 이번에 검증하지 않았다.
- 테스트의 진입 번들 문자열은 이번 배포의 확인값이다. 운영 웹이 갱신되면 그 확인값도 갱신해야 한다.
