# 키즈케이드 · Kidscade

초등학생이 교과 게임을 즐기고 자신의 기록과 업적을 확인하는 웹 플랫폼입니다. 교사는 학급을 관리하고 학생들과 함께 게임을 활용할 수 있습니다.

[키즈케이드 열기](https://kidscade.revernus.workers.dev) · [개발 규칙](AGENTS.md) · [저장소 구조와 PR 점검 기록](docs/repository-review-2026-12-19.md)

## 처음 실행하기

Git으로 복제한 작업 폴더에서 CI와 같은 Node.js 22와 npm을 사용합니다. 빌드가 Git 추적 파일 목록을 읽으므로 압축 파일만 내려받으면 동작하지 않을 수 있습니다.

```sh
npm ci
npm run dev:cloudflare
```

빌드가 끝나면 Wrangler가 터미널에 표시하는 로컬 주소를 엽니다. 로비에서 게임을 찾아 실행하고 홈으로 돌아오는 흐름부터 확인합니다. Google 로그인과 학급 기능은 로컬 바인딩 및 인증 설정에 따라 이용 범위가 달라집니다. 테스트에는 가상 계정과 예시 학급을 사용합니다.

## 어디를 수정할까?

| 작업 | 먼저 볼 곳 |
| --- | --- |
| 홈 화면과 공통 기능 | [로비](index.html), [앱 모듈](app/) |
| 게임 등록과 실행 | [게임 목록](data/games.json), [게임별 소스](games/), [공통 SDK](kidscade-game-sdk.js) |
| 기록 저장과 계정 | [저장 모듈](kidscade-storage.js), [계정 클라이언트](account-client.js), [Worker 진입점](worker/main.mjs) |
| 학급 관리 | [교사용 화면](teacher/index.html), [DB 변경 이력](migrations/) |
| 효과음 사용 | [오디오 라이브러리와 원본 품질 메모](docs/audio-library.md) |

게임 ID와 기존 URL은 저장 기록과 바로가기에 영향을 줄 수 있습니다. 변경 전 게임 목록과 저장 키, 기존 링크를 함께 확인하세요. 학생 이름이나 학급 코드, 인증 정보가 담긴 화면과 로그는 공개 이슈에 올리지 마세요.

## 검증과 배포

- `npm run health:strict`로 플랫폼 기본 검사를 실행합니다.
- `npm run build:cloudflare`로 정적 파일을 `dist/`에 구성합니다. 새 파일은 Git 추적 여부를 확인하고 생성된 결과물은 원본에서 수정합니다.
- `npm run test:ci`로 회귀 검사를 실행합니다. 게임 동작을 바꿨다면 터치 조작과 재접속 후 기록도 확인합니다.

[배포 워크플로](.github/workflows/deploy-cloudflare.yml)는 지정된 경로의 main 변경 또는 수동 실행으로 시작합니다. 품질 검사를 통과하고 배포 조건이 충족되면 Worker와 정적 파일을 게시합니다. 이후 로비 빌드와 계정 설정, 게이트 이미지 및 브라우저 동작을 확인합니다. 병합 후에는 해당 커밋의 배포 작업과 후속 검사 결과를 각각 확인하세요.

[Wrangler 설정](wrangler.jsonc)에서 Worker와 정적 파일 경로를 확인할 수 있습니다. 운영 D1 변경은 별도 승인과 적용 확인이 필요한 작업입니다.
