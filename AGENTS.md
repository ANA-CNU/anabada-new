# ANABADA 작업 안내

## 실행과 검증

- 루트에서 `npm run dev`를 실행합니다. Next.js는 8080, Bun API는 로컬 3000에서 실행되고 MySQL과 MinIO는 개발 Compose가 관리합니다.
- 개발 로그인은 `http://localhost:8080/login?dev=1`에서 합성 회원 또는 관리자로 확인합니다. 로그인 UI와 POST 경계 두 곳의 dev 전용 조건을 함께 검증하세요.
- `npm run stage`는 8081에서 프로덕션 이미지와 독립된 볼륨을 사용합니다. `npm run test:local-auth`로 dev/stage 로그인 차이를 확인합니다.
- `npm test`와 `npm run test:auth`는 Docker와 브라우저 없이 실행하는 빠른 검증입니다. 전체 통합 범위는 `npm run test:integration`, 빠른 검사·통합·빌드·배포 설정을 모두 확인하려면 `npm run test:all`을 사용합니다.
- PR의 **검증 결과**에 검증한 커밋과 `npm run test:all` 결과를 적습니다. 관련 추가 검증, 실패·미실행 이유, 첨부 방법은 [PR 테스트 결과 공유](docs/pr-test-evidence.md)를 따릅니다.
- PR에 검증 결과 PNG가 필요하면 `npm run test:image`로 전체 검증과 이미지 생성을 한 번에 실행합니다.
- 주요 조회 API·SQL을 바꾸면 [로컬 성능 검사](docs/performance-testing.md)에 따라 성능 시나리오를 추가하거나 갱신합니다. `npm run stage -- --dataset perf`로 성능 스테이지를 시작하고 `npm run test:load`로 전후를 측정해 PR에 기록합니다.

## 기여와 PR

- 최신 `main`에서 목적에 맞는 `feat/...`, `fix/...`, `test/...`, `docs/...`, `refactor/...`, `chore/...` 브랜치를 만듭니다. 모든 PR은 `main`을 대상으로 합니다.
- 한 PR에는 하나의 목적을 적고, 동작 변경과 해당 회귀 테스트를 함께 제출합니다. 리뷰와 PR 검증을 통과하면 유지 관리자가 no-ff 병합합니다.
- PR 게시를 요청받으면 `gh pr create --draft --body-file`로 Draft PR을 엽니다. 작성자가 검토한 뒤 리뷰 요청 전환을 맡긴 경우 `gh pr ready`를 사용합니다.
- 기여 절차와 검증 범위는 [CONTRIBUTING.md](CONTRIBUTING.md), 병합·배포 흐름은 [브랜치와 배포 절차](docs/branch-workflow.md)를 참고하세요.

## 커밋 메시지

- 제목은 `<type>: <영문 명령형 요약>`으로 적습니다. `feat`, `fix`, `test`, `docs`, `refactor`, `chore` 중 변경 목적에 맞는 유형을 고릅니다.
- 제목에서 알기 어려운 맥락이 있으면 빈 줄 뒤에 변경 이유, 해결 방식, 필요한 운영 영향을 적습니다. API 호환성, DB 마이그레이션, 설정 변경이 있으면 적용 방법을 남깁니다.
- 한 커밋에는 같은 동작을 수정하는 코드와 회귀 테스트를 함께 넣습니다. 실행한 검증과 미검증 항목은 PR에 기록합니다. 유형별 예시는 [커밋 메시지 작성 규칙](docs/commit-conventions.md)을 참고하세요.

## 코드 위치

| 위치 | 책임 |
| --- | --- |
| `frontend/src/app` | Next.js 공개 페이지, 계정·게시판, 모바일 전용 라우트 |
| `frontend/src/mobile` | 모바일 레이아웃·컴포넌트·리스트 |
| `frontend/src/server` | 인증·세션, 서버 데이터 접근, 객체 저장소 |
| `backend/src/api` | Bun/Elysia HTTP 핸들러와 요청·응답 계약 |
| `backend/src/infrastructure/mysql` | 저장소, MySQL 쿼리와 연결 |
| `backend/src/boj`, `collector` | 수집과 점수 산정. 운영 구성은 Compose와 운영 문서 참고 |
| `migrations`, `seeds`, `scripts/local` | 스키마 변경, 합성 시드 및 로컬 실행 |

- 화면을 수정할 때 `frontend/DESIGN.md`와 공용 레이아웃을 따릅니다. 모바일 전용 변경은 모바일 라우트에서 검증하고 PC 경로도 확인하세요.
- DB 책임은 기존 저장소 계층에 둡니다. 적용된 migration을 편집하는 대신 다음 번호의 SQL을 추가하고, 새 DB와 기존 DB에서 마이그레이션을 테스트합니다.
- 합성 데이터는 `seeds/preview.sql`과 `scripts/local/seed.mjs`에서 관리합니다. 실제 DB 덤프, 실계정·토큰·쿠키, `.env*`와 생성된 `.local/` 산출물을 커밋하면 안 됩니다. `.env.example`은 설정 키의 공개 계약입니다.
- 보호 대상 계정은 기존 세션·권한 검사를 통과해야 합니다. stage/prod에서 개발 로그인이나 우회 플래그가 적용되는 변경은 회귀 테스트로 차단합니다.
- 운영 배포는 유지보수자의 `main` 반영과 기존 GitHub Actions 경로에 맡깁니다.
