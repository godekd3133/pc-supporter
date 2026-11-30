# PC Supporter Space 위키 업데이트 · 2026-11-16

## 요청과 결과

사용자 요청: 현재 앱 기준의 사이트 업데이트에 이어 Space 위키도 갱신.

Pages maintain-space 절차에 따라 기존 위키의 현재 콘텐츠와 관련 댓글을 읽고, 블록 ID·hash로 보호한 편집을 적용했다. 새 Space나 중복 위키는 만들지 않았고 공유 범위와 자동화 설정은 바꾸지 않았다.

기준 앱: 575c0218e94f2096f3ecaf8730217303e2a6038c. 이번 Sites 버전 3 배포 근거는 docs/site-release-2026-11-16.md.

## 반영 내용

- 견본 견적 기반 용도·예산 선택과 등급·부품 조정 흐름.
- 구매 전 확인, 현재 견적을 전달하는 AI 상담, 상세 부품 검색.
- Sites Worker와 운영 웹·API의 연결 구조, 서버 가격 갱신 worker와의 구분.
- 배포 버전·소스 SHA·상태와 이번에 확인하지 않은 시나리오.
- 10월 사진·대화형 예시를 이전 자료로 명시. 기존 이미지와 사람의 수정은 보존.
- 이전 일정 항목은 제한된 배포 결과만으로 완료 처리하지 않음.

## 추가 읽기 확인

Sites GET /api/chat/status 응답: enabled=true. 실제 상담 발송 없음.
Sites GET /api/sample-builds 응답: 견본 10개, 관련 부품 36개. 기능 전체 플레이 검증의 대체 근거는 아님.

## 저장 후 확인

각 페이지를 다시 읽어 갱신 내용과 변경하지 않은 블록·기존 이미지 보존을 확인했다. 아래 13개 페이지 모두 정상 반영됐다.

| 페이지 | 결과 |
| --- | --- |
| [PC Supporter 위키](https://chatgpt.com/space/page_6abcfba51f048191b00c969d20866744) | 저장·보존 확인 |
| [서비스 소개와 기능 흐름](https://chatgpt.com/space/page_4266a7a126808191bc894c85b461084a) | 저장·보존 확인 |
| [새 견적 만들기](https://chatgpt.com/space/page_c735c5e02b5c81918148eea8e3d3d64f) | 저장·보존 확인 |
| [기능별 UX와 화면 구성](https://chatgpt.com/space/page_0cf255f746e8819182228e1a71133afa) | 저장·보존 확인 |
| [견적 고치기와 호환 검사](https://chatgpt.com/space/page_11ac068625108191b3b0b69c946d5739) | 저장·보존 확인 |
| [부품 찾고 비교하기](https://chatgpt.com/space/page_a2347b2befdc8191a2a5f58c52aacd5f) | 저장·보존 확인 |
| [기술 스택과 개발 안내](https://chatgpt.com/space/page_2a4895f1e2388191a45904c3398a065f) | 저장·보존 확인 |
| [데이터와 서버 운영](https://chatgpt.com/space/page_168883bfc028819180defa542c4024d4) | 저장·보존 확인 |
| [출시 준비](https://chatgpt.com/space/page_22df14ed2ec08191a9240bbe3c9c28f0) | 저장·보존 확인 |
| [기능별 화면 안내](https://chatgpt.com/space/page_594b1a46da508191b1507438198b97b3) | 저장·보존 확인 |
| [일정과 할 일](https://chatgpt.com/space/page_2b4b1205929481918e38da7127c39ea4) | 저장·보존 확인 |
| [견적 저장과 공유](https://chatgpt.com/space/page_093459471ee4819180cca38c24401f7e) | 저장·보존 확인 |
| [가격 살피기와 구매 준비](https://chatgpt.com/space/page_3a3ea674a960819180f2215ffa07b001) | 저장·보존 확인 |

## 남은 범위

- 최신 PC·모바일 화면 캡처와 기존 대화형 예시 갱신.
- AI 실제 응답, 견적 생성 전체 흐름, 서버 저장·공유 쓰기, 구형 service worker 전환, 프록시 경유 사용자별 rate limit.
- 저장된 Markdown과 자료 보존을 확인했으며 Pages의 새 Mermaid·표 배치를 브라우저에서 시각 검증하지는 않았다.

비밀 값이나 기존 위키의 관리자 자격 증명은 이 기록에 복사하지 않았다.

