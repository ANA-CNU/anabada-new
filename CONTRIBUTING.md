# 기여 안내

## 브랜치와 PR

1. 최신 `main`을 가져온 뒤 작업 브랜치를 만듭니다. 변경 목적에 따라 `feat/...`, `fix/...`, `test/...`, `docs/...`, `refactor/...`, `chore/...`처럼 알아보기 쉬운 접두사를 사용합니다.
2. 한 PR에는 하나의 목적을 적습니다. 동작을 바꾸면 그 동작을 검증하는 테스트도 함께 작성합니다.
3. PR을 올리기 전에 `npm run test:all`을 실행하고 [PR 템플릿](.github/pull_request_template.md)에 검증한 커밋, 결과, 변경의 영향을 적습니다. 결과 표 예시와 파일 첨부 방법은 [PR 테스트 결과 공유](docs/pr-test-evidence.md)를 참고하세요.
4. `main`을 대상으로 Draft PR을 엽니다. 본문과 첨부를 확인한 뒤 **Ready for review**로 전환합니다.
5. 리뷰와 PR 검증이 모두 완료되면 유지 관리자가 GitHub의 **Create a merge commit (no-ff)**으로 `main`에 병합합니다.

모든 작업 PR은 `main`을 대상으로 합니다. 병합된 변경이 기존 운영 배포를 시작하므로 `main` 반영은 PR을 통해 진행합니다.

## 커밋 메시지

제목은 `fix: reject expired admin sessions`처럼 `<type>: <영문 명령형 요약>`으로 적습니다. 제목에서 알기 어려운 변경 이유, 해결 방식, 호환성이나 마이그레이션 영향은 본문에 적습니다. 유형 선택 기준과 제목·본문 예시는 [커밋 메시지 작성 규칙](docs/commit-conventions.md)을 참고하세요.

## 검증 명령

Node.js 22, Bun 1.4.2를 사용합니다. 빠른 검증에는 Docker와 브라우저가 필요하지 않습니다. `npm run test:all`은 Docker/Compose, Ruby, `jq`와 브라우저 실행 환경을 포함한 전체 검증 요구 사항을 갖습니다. 지원 개발 환경은 macOS, Linux, 또는 WSL2입니다.

| 명령 | 범위와 요구 사항 |
| --- | --- |
| `npm test` | 빠른 단위·정적 검사. Docker와 브라우저 없이 실행합니다. |
| `npm run test:auth` | 빠른 인증 검증. Docker와 브라우저 없이 실행합니다. |
| `npm run test:integration` | 격리된 DB와 MinIO, 마이그레이션, 시드 데이터, 수집기와 운영 빌드의 브라우저 시나리오를 검증합니다. Docker/Compose가 필요하며 Chromium은 CLI가 준비합니다. |
| `npm run test:all` | 빠른 검증, 통합 검증, 빌드와 배포 설정 검증을 모두 실행합니다. 전체 로컬 검증에 사용합니다. |
| `npm run test:image` | 전체 로컬 검증을 실행하고 PR에 첨부할 [결과 PNG](docs/pr-test-evidence.md#테스트-결과-png-만들기)를 저장합니다. |
| `npm run test:load` | 실행 중인 성능 스테이지에서 API·SQL·페이지를 측정합니다. 준비와 리포트 해석은 [로컬 성능 검사](docs/performance-testing.md)를 참고하세요. |
| `npm run test:local-auth` | 실행 중인 dev/stage의 회원·관리자 로그인 및 운영 모드 경계를 확인합니다. 기존 수동 로컬 인증 검증 명령입니다. |

실패한 `browser-smoke` 단계만 다시 실행하려면 다음 명령을 사용합니다.

```sh
npm run test:step -- browser-smoke
```

Linux에서 통합 브라우저 검증을 처음 준비할 때 Playwright의 Chromium과 시스템 의존성을 설치합니다.

```sh
npm run test:browser:install -- --with-deps
```

PR CI는 `main`을 대상으로 하는 PR에서 `verify` 체크로 빠른 `npm test`를 실행합니다. 전체 로컬 검증 결과는 PR 본문의 **검증 결과**에서 확인합니다.

수집기에서 실제 Chromium을 사용하는 테스트는 `collector/test`에 `*.browser.test.ts`로 추가합니다. 수집기 DB 테스트는 일회용 MySQL을 준비하는 통합 실행기에 연결합니다.

## 변경별 안내

- UI 변경은 데스크톱과 모바일 양쪽에서 확인하고, PR에 UI 증거를 첨부합니다.
- 데이터베이스 변경은 새 번호의 migration을 추가합니다. 기존 migration은 수정하지 않습니다. PR에 순서와 운영 영향을 기록합니다.
- 주요 조회 API나 SQL의 성능을 바꿀 때는 [성능 시나리오](docs/performance-testing.md#새-api나-페이지를-등록할-때)를 추가하거나 갱신하고, PR에 같은 조건에서 실행한 전후 결과를 적습니다.
- 실제 DB 덤프, 실계정·토큰·쿠키, `.env*`, 생성된 `.local/` 산출물은 커밋하지 않습니다.
- 운영 배포는 `main` 반영 후 기존 GitHub Actions의 production 배포 경로에서 수행됩니다. 브랜치와 병합 규칙은 [브랜치와 배포 절차](docs/branch-workflow.md)를 참고하세요.
