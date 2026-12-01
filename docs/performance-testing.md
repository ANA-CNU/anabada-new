# 로컬 부하 및 렌더링 성능 검사

API나 SQL을 바꾼 뒤 요청량이 늘어날 때 느려지는 구간을 찾고, 같은 장비에서 변경 전후를 비교합니다. 이 검사는 Docker Compose로 실행한 로컬 스테이지를 대상으로 합니다.

## 실행

macOS와 Windows에서 Node.js 22와 Docker Desktop의 Linux 컨테이너를 사용합니다. 아래 명령은 macOS 셸과 Windows PowerShell에서 동일합니다. PowerShell이 npm 스크립트 파일을 차단하는 환경에서는 `npm.cmd run`으로 실행할 수 있습니다. k6와 Playwright Chromium은 컨테이너 안에서 실행됩니다.

```sh
npm run stage -- --dataset perf
npm run test:load
npm run test:load -- --profile quick
npm run test:load -- --case recent-solves
npm run test:load -- --baseline test-output/load/<기준-실행>/summary.json
npm run stage:stop -- --dataset perf
```

성능 스테이지는 `docker-compose.stage.yaml`의 운영용 이미지로 뜹니다. MySQL과 MinIO 볼륨, Compose 프로젝트, 환경 파일은 일반 스테이지와 분리돼 있습니다. 두 스테이지는 로컬 8081을 공유합니다. 일반 스테이지가 켜져 있다면 먼저 `npm run stage:stop`으로 멈춥니다. 성능 스테이지를 다시 실행하면 회원 1,000명, 풀이 20만 건, 점수 내역 10만 건, 게시글 2,000건의 성능용 합성 데이터를 재사용합니다.

기본 프로필은 5, 15, 30, 50 RPS를 단계적으로 올리고 다시 5 RPS로 내려옵니다. 부하 단계는 약 4분이며 그 전에 브라우저 기준값을 측정합니다. `quick`은 5 RPS 이하에서 HTTP 응답 계약과 리포트 저장을 확인합니다. 기본 프로필에서 페이지가 포함된 경우 브라우저 측정도 실행합니다. `--case`로 API 하나만 선택하면 해당 요청으로 부하를 구성합니다. `npm run test:load -- --help`에서 ID 목록을 확인할 수 있습니다.

## 결과 읽기

- 실행마다 `test-output/load/`에서 `report.html`, 비교용 `summary.json`, k6 로그와 원시 측정값을 확인합니다. 결과에는 실제 요청량, 오류, 누락 요청, 단계별 성공 응답의 p50·p95·p99가 나옵니다.
- 최초 실패 단계와 통과한 최고 부하 단계가 표시됩니다. 피크 도달 시간은 10초 관찰 구간의 성공 응답이 목표의 95% 이상일 때 기록합니다. 회복 시간은 감속 뒤 10초 관찰 구간에서 요청 처리와 오류율이 회복되고 p95가 준비 단계 수준으로 돌아오는 데 걸린 시간입니다.
- 기본 비교 기준은 오류율 1% 이하, API p95 500ms 이하, 페이지 HTML p95 1,200ms 이하입니다. 비교할 케이스와 프로필, 장비·Docker 자원과 데이터 조건을 동일하게 유지하고 다른 부하가 없는 상태에서 실행합니다. 충분한 표본에서 기준 대비 p95가 25% 이상이고 75ms 이상 늘어나면 회귀로 표시합니다. 예약 요청이 누락되거나 비교 조건이 달라지면 판정 보류로 표시합니다. 해당 단계에서 관측한 지연 기준 초과 경로는 리포트에 표시합니다.
- SQL 표에는 읽은 행 수, 호출 수, 총 실행 시간의 실행 전후 차이가 기록됩니다. 혼합 부하에서 느린 쿼리가 보이면 `--case`로 해당 API를 단독 실행해 범위를 좁힙니다. 수집되지 않은 SQL 통계는 리포트에 표시됩니다.
- 페이지별로 새 Chromium 컨텍스트에서 부하 전과 피크 시 첫 바이트(TTFB), 첫 콘텐츠(FCP), 가장 큰 콘텐츠(LCP), 주요 데이터가 표시된 시간을 수집합니다. 페이지·기기·단계별 세 표본의 중앙값을 보여줍니다. 스테이지 밖의 브라우저 요청은 차단하므로 결과는 로컬 실험실 측정값입니다.

## 새 API나 페이지를 등록할 때

`scripts/performance/cases.mjs`에 다음과 같이 항목을 추가합니다. API의 경로와 대표 입력을 실제 데이터가 반환되는 합성 시드에 맞춥니다. 페이지는 표시될 제목과 스켈레톤 뒤에 나타날 데이터의 텍스트를 지정합니다.

```js
{ id: "recent-solves-deep", path: "/api/statistics/recently-solved?page=50&limit=20", kind: "api", weight: 10, data: "nonempty-array" }
{ id: "ranking-mobile", path: "/ranking", kind: "page", weight: 8, text: "월간 랭킹", ready: "perf1000", devices: ["mobile"] }
```

공개 조회의 API나 SQL 성능에 영향을 주는 PR에는 해당 시나리오의 측정 결과와 변경 전후 비교를 적습니다. 표본이 부족하거나 비교 조건이 달라진 경우 해당 조건을 기록합니다. 기본 로컬·PR 검증은 부하 발생 없이 실행됩니다.
