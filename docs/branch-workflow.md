# 브랜치와 배포 절차

## 브랜치 규칙

- 작업은 최신 `main`을 기준으로 시작합니다.
- `feat/...`, `fix/...`, `test/...`, `docs/...`, `refactor/...`, `chore/...` 등 변경 목적을 나타내는 이름으로 작업 브랜치를 만듭니다.
- 한 PR에는 하나의 목적을 적고, 모든 PR은 `main`을 대상으로 엽니다.
- 리뷰와 PR 검증이 통과한 뒤 저장소 유지 관리자가 GitHub의 **Create a merge commit** 방식으로 병합합니다. 이는 `git merge --no-ff`에 해당하며 작업 브랜치의 개별 커밋과 병합 커밋을 모두 보존합니다.

```text
최신 main ──> feat/... 또는 fix/... ──> PR ──> 리뷰 + 검증 ──> no-ff 병합 ──> main ──> production
```

## 작업 흐름

1. 원격 변경을 가져와 최신 `main`에서 브랜치를 만듭니다.

   ```sh
   git fetch origin
   git switch -c feat/short-purpose origin/main
   ```

2. `npm run test:all`을 실행합니다. 동작 변경에는 회귀 테스트를 포함하고, UI·DB·배포 설정 변경의 검증과 영향을 PR 템플릿에 기록합니다.
3. [커밋 메시지 작성 규칙](commit-conventions.md)에 따라 제목과 필요한 본문을 작성합니다. 동작 변경과 해당 테스트는 함께 커밋합니다.
4. 작업 브랜치를 push한 뒤 `main`을 base로 PR을 엽니다. 리뷰와 필수 PR 검증이 완료된 뒤 유지 관리자가 no-ff 방식으로 병합합니다.

## 검증과 CI

검증 명령과 환경 요구 사항은 [기여 안내](../CONTRIBUTING.md)에 정리되어 있습니다. 빠른 `npm test`는 Docker나 브라우저 없이 실행할 수 있습니다. 전체 검증은 격리된 통합 환경과 브라우저를 포함합니다.

PR CI는 `main` 대상 PR에서 빠른 `npm test`를 실행합니다. 전체 로컬 검증 결과는 PR 본문에 기록합니다.

## 운영 배포 경계

- production 배포 workflow는 `main` push에서만 시작됩니다.
- PR 리뷰와 검증이 완료된 변경만 no-ff PR 병합으로 `main`에 반영합니다.
- 배포 작업은 기존 GitHub Actions 워크플로에서 `production` Environment와 self-hosted runner를 사용합니다.
