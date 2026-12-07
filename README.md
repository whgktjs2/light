# LIGHT

아이패드에서 조작하고 노트북에서 확인하는 강당 조명 시뮬레이터입니다. 사진의 NTD / GT 1024S 배치를 참고한 조작 화면에서 1~12번 조명의 전원과 밝기를 각각 제어합니다.

## 현재 기능

- 사진을 참고한 목재 단상, 양옆 커튼, 중앙 배경 화면의 3D 무대.
- 조명별 전원과 밝기, 전체 밝기, Blackout 및 이전 상태 복원, 초기화.
- 연결 전 한 화면에서 시험하는 로컬 미리보기.
- 숫자 4자리 연결 코드로 노트북과 아이패드 연결. 앞자리 0도 유지합니다.
- 조작 화면은 상단 슬라이더, 중단 12개 슬라이더와 번호 버튼, 중앙 표시창, 하단 휠 두 개, 오른쪽 기능 버튼으로 구성합니다.
- 번호별 색상은 로컬 JSON 파일로 설정하고 조작 화면에서 불러옵니다. 같은 방의 무대와 재접속한 기기에도 함께 적용됩니다.
- WebSocket 실시간 상태 전달과 자동 재연결. 연결이 끊기면 원격 조작을 중지하고 마지막 상태를 유지합니다.
- 방마다 조작용 컨트롤러 한 대. 무대 화면을 포함해 최대 8개 연결. 생성 24시간 후 방과 상태를 삭제합니다.

무대 치수는 **제작용 설정값 12m × 5m, 개구부 높이 5m, 단차 0.8m**입니다. 실측값이 아닙니다. 조명 12개의 배치는 샘플입니다. 1~12번 전원과 밝기, MASTER, BLACKOUT, 초기화가 작동합니다. 상단의 추가 슬라이더, 휠, 기타 기능 버튼은 사진 배치를 재현한 상태이며 기능 자료 확인 전에는 비활성화합니다. 실제 DMX 출력은 없습니다.

## 번호별 색상 설정

### 색상을 골라 파일로 저장

1. 로컬 파일 `public/fixture-color-editor.html`을 브라우저에서 엽니다. 설치와 서버 실행이 필요 없습니다.
2. 1~12번의 색상을 각각 고릅니다.
3. `fixture-colors.json 저장`을 눌러 파일을 저장합니다.
4. 배포된 사이트의 조작 화면에서 `색상 불러오기`를 누르고 저장한 JSON 파일을 선택합니다.

조작 화면의 `색상 설정파일` 버튼으로 HTML 편집기를 내려받을 수도 있습니다. `JSON 저장`은 현재 방에 적용된 색상을 파일로 저장합니다. 파일을 불러오는 동안 기존 밝기와 전원은 유지되며, 초기화해도 불러온 색상은 유지됩니다. 방 생성 24시간 후에는 상태가 삭제되므로 새 방에서는 파일을 다시 불러옵니다.

### JSON을 직접 수정

기본 설정 파일은 `public/fixture-colors.json`입니다. `fixtures` 배열 안에 `number` 1~12를 각각 한 번씩 넣고 `color`를 `#RRGGBB`로 지정합니다. 배열 순서는 달라도 번호를 기준으로 연결합니다.

```json
{ "number": 1, "color": "#ff0000" }
```

위 항목의 색상을 바꾸면 1번 조명의 색상을 바꿀 수 있습니다. 전체 12개 항목을 유지하세요. 기본값은 1번 빨강, 2번 초록, 3번 파랑, 4~12번 흰색입니다. 처음 밝기는 1~3번 75%, 4~12번 0%입니다. 로컬 JSON을 화면에서 불러오면 재배포가 필요 없습니다. 소스의 기본 파일을 수정해 새 방의 기본값으로 사용하려면 웹과 Worker를 다시 배포합니다.

## 구성

yesno README의 배포 구성을 참고한 독립 프로젝트입니다. 기존 yesno API와 방, 계정 정보 및 비밀 설정을 사용하지 않습니다.

- 화면: React, TypeScript, Vite, Three.js.
- 연결: Cloudflare Worker, SQLite 기반 Durable Objects, WebSocket.
- 웹 배포: GitHub Pages.
- 검증: Vitest, Playwright.

## 로컬 실행

Node.js 24 LTS와 npm을 준비하고 다음을 실행합니다.

```powershell
npm ci
npm run dev
```

노트북에서 <http://localhost:5173>을 엽니다. Vite가 `/api` 요청과 WebSocket을 로컬 Worker의 8787 포트로 전달하므로 `.env.local` 없이 실행할 수 있습니다. 첫 실행에서 Wrangler가 로컬 런타임을 준비할 수 있습니다.

### 아이패드와 함께 사용

1. 노트북과 아이패드를 같은 Wi-Fi에 연결합니다.
2. 노트북에서 `ipconfig`로 Wi-Fi IPv4 주소를 확인합니다.
3. **두 기기 모두** `http://노트북IP:5173`으로 접속합니다.
4. 노트북에서 `코드 만들기`를 누릅니다.
5. 아이패드에서 노트북의 숫자 4자리 코드를 입력하고 `연결`을 누릅니다.
6. 아이패드의 밝기 슬라이더와 전원 버튼을 조작합니다.

Windows 방화벽이 요청하면 개인 네트워크에서 Node.js 개발 서버 접속을 허용해야 합니다. 게스트 Wi-Fi의 기기 간 통신 차단이 있으면 로컬 연결이 제한될 수 있습니다. 코드 입력은 HTTP 로컬 환경에서도 사용 가능하며, 클립보드 복사는 브라우저의 보안 연결 조건에 따라 제한됩니다. 배포 후에는 각 기기가 인터넷으로 접속하므로 같은 Wi-Fi일 필요가 없습니다.

## 검증

```powershell
npm run check
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

브라우저 테스트는 12번 조명의 독립 제어, 색상 파일 적용과 재접속 후 유지, 초기화 시 색상 유지, Blackout 복원, 연결 끊김, 로컬 HTML 편집기의 JSON 저장을 확인합니다. 데스크톱과 아이패드 크기의 스크린샷을 `docs/`에 저장합니다. 작은 세로 화면에서는 컨트롤러를 가로로 스크롤합니다. 실제 iPad Safari와 현장 네트워크 검증은 별도로 필요합니다.

## GitHub 배포

### 1. 별도 Worker 배포

`worker/wrangler.jsonc`의 `ALLOWED_ORIGINS`를 실제 GitHub Pages의 출처로 설정합니다. 기본 예시는 `https://whgktjs2.github.io`이며 저장소 경로는 붙이지 않습니다. 다른 계정으로 배포하면 이 값을 바꿉니다.

```powershell
npx wrangler login
npm run deploy:api
```

명령 결과의 **light-stage-api** 주소를 기록합니다. 이 프로젝트는 별도 Durable Object 네임스페이스를 만듭니다. 로컬 테스트에는 Cloudflare 로그인이나 운영 배포가 필요하지 않습니다. Cloudflare 사용량과 비용은 계정 플랜에 따릅니다.

### 2. GitHub Pages 배포

1. 이 폴더를 새 GitHub 저장소에 올립니다.
2. 저장소 Settings → Pages → Source를 `GitHub Actions`로 설정합니다.
3. Settings → Secrets and variables → Actions → Variables에 `VITE_API_URL`을 추가하고 위의 새 Worker HTTPS 주소를 입력합니다.
4. `main`에 push하거나 `Deploy GitHub Pages` 워크플로를 수동 실행합니다.

`pages.yml`이 테스트와 빌드를 실행하고 배포합니다. 저장소 이름에 맞게 Vite의 기본 경로를 자동 지정합니다. 루트 사용자 사이트 저장소에서는 워크플로의 `VITE_BASE_PATH`를 `/`로 변경합니다. 운영 빌드에서 `VITE_API_URL`이 비어 있으면 기본 서버 `https://light-stage-api.yp21h-yesno-2026.workers.dev`를 사용합니다. 다른 서버로 옮길 때는 `VITE_API_URL`을 등록하고 다시 배포합니다. 로컬 개발은 기존처럼 Vite 프록시를 사용합니다.

선택적으로 `Deploy Light API` 워크플로를 사용하려면 GitHub Actions Secrets에 해당 계정의 `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`를 설정한 뒤 수동 실행합니다. 토큰을 소스나 프런트엔드 환경 변수에 넣지 않습니다.

방 코드는 해당 연습 세션의 접근 키입니다. 코드를 아는 사람은 무대를 열거나 빈 컨트롤러 자리에 참여할 수 있으므로 참여자에게만 공유합니다. 대규모 공개 서비스용 로그인과 남용 방지는 이번 시제품에 포함하지 않았습니다.

## 파일

- `src/Stage.tsx`: 3D 무대와 샘플 조명.
- `src/main.tsx`, `src/style.css`: 무대 화면과 터치 조작 화면.
- `src/Controller.tsx`: 사진 기준 컨트롤러 배치와 12개 조명 조작.
- `public/fixture-colors.json`: 번호별 기본 색상.
- `public/fixture-color-editor.html`: 오프라인에서도 사용하는 색상 파일 편집기.
- `src/connection.ts`: 연결, 재접속, 원격 입력 차단.
- `shared/state.ts`: 조명 정의, 출력 계산, 명령 검증.
- `worker/index.ts`: 방 생성과 실시간 상태 관리.
- `PLAN.md`: 전체 기획.

기능이 확인된 조작부만 무대에 연결하고, 기타 버튼 매핑은 실제 장비 자료 수령 후 확장합니다.
