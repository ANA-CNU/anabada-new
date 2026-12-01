# PR 테스트 결과 공유

PR 본문의 **검증 결과**에 작성자가 로컬에서 실행한 테스트를 적습니다. GitHub의 **Checks** 탭에서 `verify`를 열면 PR에서 실행한 `npm test` 결과를 확인할 수 있습니다.

## 검증 결과 작성

1. [PR 템플릿](../.github/pull_request_template.md)을 사용합니다. 검증에 사용한 커밋의 짧은 SHA(`git rev-parse --short HEAD`)와 `npm run test:all` 결과를 적습니다. 작업 트리의 변경까지 포함했다면 `커밋 전 변경 포함`이라고 표시합니다.
2. 결과는 `통과`, `실패`, `미실행`, `판정 보류`로 적습니다. 실패나 미실행은 어느 단계에서 멈췄고 어떤 범위가 남았는지 적습니다. 성능 비교에 표본이 부족하거나 비교 조건이 달랐다면 해당 이유와 함께 `판정 보류`를 사용합니다. 변경과 관련된 수동 검증이나 추가 테스트만 표에 추가합니다.
3. 검증한 뒤 코드가 바뀌면 영향을 받는 검사를 다시 실행하고 확인한 커밋을 갱신합니다. 이전 커밋에서 실행한 결과도 함께 공유할 때는 각 결과가 어느 커밋에 해당하는지 표시합니다.

## 테스트 결과 PNG 만들기

```sh
npm run test:image
npm run test:image -- fast
```

기본 명령은 `npm run test:all`과 같은 검사를 한 번 실행합니다. `fast`는 `npm test`와 같으며, `auth`와 `integration`으로 범위를 지정할 수도 있습니다. 출력 경로는 터미널에 표시되며, 실행마다 `test-output/verification/` 아래 별도 폴더에 `report.png`를 저장합니다.

PNG에는 실행 환경, 단계별 결과와 소요 시간, 테스트 시작 시점의 `Source SHA-256`을 적습니다. 실패한 단계 뒤에는 미실행으로 표시하고, 다시 실행할 명령을 보여줍니다. 테스트가 실패하면 이미지가 저장돼도 명령은 실패 코드로 끝납니다. 상세 로그는 터미널에서 확인합니다.

소스 SHA-256은 Git이 추적하는 파일과 무시 대상이 아닌 새 파일의 경로 및 내용으로 계산합니다. 무시된 `.env`, 의존성, 생성 결과는 제외합니다. 시작 시점의 파일을 `HEAD`의 파일과 바이트 단위로 비교하므로 줄바꿈 형식이 다를 때도 차이가 표시됩니다. 시작과 종료 시점의 SHA-256이 다르면 테스트 단계가 모두 통과했어도 리포트를 미검증으로 표시하고 명령은 실패 코드로 끝납니다.

실행 환경에는 호스트의 CPU 모델, 논리 CPU 수, RAM, OS, Node와 Bun 버전이 표시됩니다. CPU 클럭은 시작할 때 운영체제가 보고한 값입니다. 값을 확인할 수 없는 환경에서는 미제공으로 표시합니다. Docker를 사용한 실행에서는 Docker 엔진이 보고한 CPU 수와 메모리도 따로 표시합니다.

PNG를 GitHub PR 본문의 **검증 결과**에 끌어다 놓고, 검증 범위와 결과도 본문 표에 적습니다. 부하 테스트는 `npm run test:load`의 별도 리포트를 사용합니다.

## 첨부 방법

- **화면 변경**은 [기여 안내](../CONTRIBUTING.md)에 따라 데스크톱과 모바일을 확인합니다. 영향을 받는 화면의 전후 캡처나 짧은 영상을 **UI 증거**에 첨부합니다. 화면 이름과 뷰포트 너비를 적으면 검토할 위치를 찾기 쉽습니다.
- **부하 테스트**는 같은 케이스, 프로필, 데이터셋, 장비와 Docker 자원으로 전후를 측정합니다. PR 본문에 비교 조건과 p95 응답 시간, 오류율, 누락 요청 수를 적습니다. 페이지 렌더링이 달라졌다면 해당 페이지와 측정 지표를 함께 적습니다. [로컬 부하 및 렌더링 성능 검사](performance-testing.md#결과-읽기)
- GitHub 웹의 본문 편집창에 이미지나 영상을 끌어다 놓습니다. 파일을 올리면 Markdown 링크가 생깁니다. 확인한 `report.html` 또는 요약 JSON이 필요하면 PR의 **Conversation** 댓글 작성창에 파일을 첨부하고, 작성한 댓글의 **Copy link**로 얻은 주소를 본문의 관련 결과에 연결합니다. [GitHub 파일 첨부 방법](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/attaching-files)
- `test-output/`은 로컬 결과 폴더입니다. 올리기 전에 캡처와 리포트에서 토큰, 쿠키, 개인정보, 운영 데이터를 확인하고 제거합니다. 원시 부하 데이터와 인증 로그는 로컬에 보관합니다. 공개 저장소의 첨부 파일은 로그인 없이 열 수 있습니다.

## Draft PR 열기

기여자는 GitHub 웹의 **Create draft pull request**를 사용하거나, 작업 브랜치를 푸시한 뒤 같은 브랜치에서 GitHub CLI를 사용합니다. `pr-body.md`는 템플릿을 채운 로컬 파일의 예시입니다. PR 본문 파일은 커밋 대상에서 제외합니다.

```sh
gh pr create --base main --draft --title "fix: reject expired admin sessions" --body-file pr-body.md
```

포크의 브랜치를 지정하려면 `--head <GitHub 사용자명>:<브랜치명>`을 추가합니다. 에이전트에게 게시를 요청하면 같은 순서로 Draft PR을 열고 링크를 전달합니다. [GitHub CLI PR 생성 문서](https://cli.github.com/manual/gh_pr_create)

작성자는 Draft에서 본문과 첨부 링크를 열어 확인합니다. GitHub 웹에서 직접 수정할 수 있고, CLI로 수정할 때는 현재 본문과 첨부 링크를 유지한 채 필요한 항목을 고칩니다. 아래 `123`은 PR 번호의 예시입니다. [GitHub CLI PR 수정 문서](https://cli.github.com/manual/gh_pr_edit)

```sh
gh pr edit 123 --body-file pr-body.md
```

최종 검토를 마치면 작성자가 GitHub에서 **Ready for review**를 누릅니다. 리뷰 요청 전환을 에이전트에게 맡기는 경우 `gh pr ready 123`을 사용합니다. [GitHub CLI 리뷰 요청 문서](https://cli.github.com/manual/gh_pr_ready)

## 작성 예시

아래 커밋과 수치는 작성 형식을 보여주기 위한 예시입니다.

### 일반 변경

검증한 커밋 `a1b2c3d`

| 검증 항목 | 결과 | 확인한 내용 |
| --- | --- | --- |
| `npm run test:all` | 통과 | 빠른 검사, 통합, 빌드, 배포 설정 검증 완료 |
| `npm run test:auth` | 통과 | 만료된 OAuth 상태 쿠키로 보낸 콜백 요청이 거부되는지 확인 |

### 모바일 UI 변경

검증한 커밋 `b2c3d4e`

| 검증 항목 | 결과 | 확인한 내용 |
| --- | --- | --- |
| `npm run test:all` | 실패 | `browser-smoke`에서 대회 링크 이동 실패. 이후 단계 미실행 |
| 모바일 대회 화면 수동 확인 | 통과 | 390px에서 포스터 확대와 닫기 확인. 1280px에서 데스크톱 경로 확인 |

**UI 증거**에는 모바일 대회 화면 전후 캡처와 확인한 데스크톱 화면을 첨부합니다.

### 부하 테스트

검증한 커밋 `c3d4e5f`. 전후 모두 같은 장비에서 `perf` 데이터셋으로 `recent-solves`를 측정했습니다.

| 검증 항목 | 결과 | 확인한 내용 |
| --- | --- | --- |
| `npm run test:all` | 미실행 | 실행 환경에서 Chromium을 준비할 수 없어 전체 검사 미실행 |
| `npm run test:load -- --case recent-solves` | 판정 보류 | 30 RPS 구간의 p95 240ms → 165ms, 오류율 0% → 0%, 누락 요청 0건 → 12건 |

상세 리포트를 PR 댓글에 첨부한 뒤, 부하 테스트 결과 행에 댓글 링크를 추가합니다.
