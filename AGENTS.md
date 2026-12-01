# ANABADA 작업 안내

## 실행과 검증

- 루트에서 `npm run dev`를 실행합니다. Next.js는 8080, Bun API는 로컬 3000에서 실행되고 MySQL과 MinIO는 개발 Compose가 관리합니다.
- 개발 로그인은 `http://localhost:8080/login?dev=1`에서 합성 회원 또는 관리자로 확인합니다. 로그인 UI와 POST 경계 두 곳의 dev 전용 조건을 함께 검증하세요.
- `npm run stage`는 8081에서 프로덕션 이미지와 독립된 볼륨을 사용합니다. `npm run test:local-auth`로 dev/stage 로그인 차이를 확인합니다.
- `npm test`는 단위 테스트와 프런트 검사를 실행합니다. DB나 사용자 흐름 변경 시 `npm run test:integration` 또는 해당 범위의 실제 통합 테스트를 실행하세요.
- 수정한 동작, 실행한 테스트, 아직 검증할 수 없는 조건을 PR에 기록합니다.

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
