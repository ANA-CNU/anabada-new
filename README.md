# ANABADA

충남대 ANA의 알고리즘 풀이, 월간 랭킹, 대회와 이벤트를 한곳에서 보는 서비스입니다. Next.js가 공개 페이지와 게시판을 렌더링하고 Bun/Elysia가 랭킹·활동 API와 백준 풀이 수집을 담당합니다. MySQL에는 회원·랭킹·게시판 메타데이터를, 비공개 MinIO에는 게시판 본문과 첨부를 저장합니다.

## 로컬에서 실행하기

Node.js 22 LTS, Bun 1.4.2, Docker Engine 또는 Docker Desktop과 Compose가 필요합니다. macOS나 Linux에서 실행하고, Windows에서는 WSL2를 사용합니다. Docker를 시작한 뒤 저장소 루트에서 실행합니다.

```sh
npm run dev
```

[localhost:8080](http://localhost:8080/)에서 접속합니다. 첫 실행에 `.env.dev`가 자동 생성되고, MySQL·MinIO가 Docker에서 시작됩니다. 일회성 마이그레이터가 빈 로컬 DB에 스키마를 적용하고 합성 풀이·랭킹·이벤트를 채웁니다. 이후 Next.js와 Bun API는 호스트에서 실행돼 파일을 수정하면 다시 로드됩니다.

| 구성 | 주소 | 실행 방식 |
| --- | --- | --- |
| Next.js | `http://localhost:8080` | 호스트 · 핫 리로드 |
| Bun/Elysia API | `http://127.0.0.1:3000` | 호스트 · 파일 감시 |
| MySQL | `127.0.0.1:3307` | Compose named volume |
| MinIO | `http://127.0.0.1:9001` | Compose named volume |

`Ctrl+C`로 앱을 멈춘 뒤 `npm run dev:stop`으로 인프라를 중지합니다. 다음 실행에서도 볼륨을 사용합니다. DB와 MinIO만 직접 띄우려면 한 번 `.env.dev`를 생성한 뒤 다음 명령을 사용합니다.

```sh
docker compose -p anabada-local-dev --env-file .env.dev -f docker-compose.dev.yaml up -d
```

### 로컬 로그인과 합성 데이터

- [localhost:8080/login?dev=1](http://localhost:8080/login?dev=1)에서 데모 회원 또는 관리자로 로그인합니다. 휴대폰 화면에서도 같은 경로를 사용합니다. 브라우저의 모바일 에뮬레이션을 켜고 새로고침하면 모바일 라우팅을 확인할 수 있습니다.
- 개발 로그인은 개발 서버, 로컬 주소, 명시적으로 활성화한 설정을 모두 확인한 뒤 합성 계정에만 세션을 발급합니다. `ANABADA_DEV_LOGIN=0`으로 개발 서버에서도 끌 수 있습니다. 스테이지와 운영에서는 직접 요청해도 404를 반환합니다.
- `npm run seed:generate`는 `.local/demo.sql`을 생성합니다. 별도 경로는 `npm run seed:generate -- /path/to/demo.sql`로 지정합니다. 생성된 SQL은 마이그레이션 뒤 적용합니다. 자동 초기화는 로컬 볼륨에서 한 번만 실행됩니다.
- 기본 개발 실행에는 solved.ac 키와 개인 데이터가 필요 없습니다. 실제 OAuth를 시험하는 기여자는 개인 Backstage 앱 자격 증명을 `.env.dev`에 추가하고 `http://localhost:8080/auth/solved-ac/callback`을 등록합니다. OAuth는 현재 DB의 기존 회원과만 연결됩니다. 테스트 계정을 로컬 DB에 별도로 준비하세요.

## 기여하기

1. 최신 `main`에서 `feat/...` 또는 `fix/...` 브랜치를 만들고, 이슈에서 재현 절차나 변경 범위를 확인합니다.
2. `npm run dev`를 실행해 정상 경로와 실패 경로를 재현합니다. UI를 바꾸면 PC와 모바일에서 확인합니다.
3. 영향을 받는 단위 테스트를 실행합니다. DB·인증·게시판·수집 계약을 바꿨다면 관련 통합 테스트를 실행합니다.
4. PR에는 문제, 원인, 해결 방식, 검증 결과를 적습니다. DB 변경이면 마이그레이션 순서와 운영 영향도 함께 기록하세요.

| 명령 | 검증 범위 |
| --- | --- |
| `npm test` | 환경 설정, 인증, ASCII, 백엔드·마이그레이터·수집기 단위 테스트, 프런트엔드와 백엔드의 타입·린트 |
| `npm run test:integration` | 일회용 MySQL 기반 수집·API 계약, 운영 빌드 기반 브라우저 스모크 |
| `npm run test:local-auth` | 실행 중인 dev/stage에서 회원·관리자 로그인, 교차 출처 차단, 운영 모드 차단 |
| `npm --prefix frontend run build` | Next.js 프로덕션 빌드 |
| `cd backend && bun run test:unit` | 백엔드 단위 테스트만 실행 |

릴리스 규칙은 [브랜치와 배포 절차](./docs/branch-workflow.md), 파일 위치와 범위별 작업 요령은 [AGENTS.md](./AGENTS.md)를 참고하세요.

## 스테이지와 운영

```sh
npm run stage
```

[localhost:8081](http://localhost:8081/)에서 Nginx 뒤의 Next.js·Bun **프로덕션 이미지**를 확인합니다. 스테이지의 `.env.stage`와 MySQL·MinIO 볼륨은 개발 및 운영과 분리돼 있습니다. 실서비스 자격 증명 없이도 합성 데이터로 공개 페이지를 확인할 수 있습니다. `npm run stage:stop`은 스테이지만 중지합니다.

운영 배포는 `main` 푸시로 시작되며 `production` Environment의 Secrets를 사용하는 `bada_deploy` self-hosted runner에서 실행합니다. 러너는 정확한 워크플로 커밋을 체크아웃하고, 프로덕션 이미지를 빌드한 뒤 마이그레이션을 통과해야 새 앱을 시작합니다. [배포 워크플로](./.github/workflows/deploy.yaml)

- DB 변경은 `migrations/`에 다음 번호의 SQL을 추가합니다. 배포된 파일의 내용과 체크섬은 고정됩니다. 마이그레이션 실패 시 배포가 중단되고 자동 롤백은 수행되지 않습니다. [마이그레이션 규칙](./migrations/README.md)
- 운영 solved.ac OAuth 콜백은 `https://bada.anacnu.com/auth/solved-ac/callback`입니다. Backstage 앱을 로그인과 풀이 수집에 사용합니다. 로컬 dev/stage는 백그라운드 수집 없이 API를 실행합니다. [수집 운영 안내](./docs/boj-ingestion.md)
- 운영의 DB·JWT·MinIO 자격 증명은 GitHub Environment에 둡니다. 로컬 값은 `.env.dev`와 `.env.stage`에만 둡니다. [환경 변수 안내](./.env.example)

## 운영 아키텍처

![ANABADA 운영 아키텍처. 브라우저 요청이 Nginx를 거쳐 Next.js로 들어오고, Next.js가 Bun API와 MySQL·MinIO에 연결합니다. Bun API는 MySQL에 연결하고 solved.ac는 Next.js 인증과 Bun 수집에 연동됩니다.](./docs/assets/anabada-architecture.png)
