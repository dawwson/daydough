# Daydough

Daydough는 시간을 기록하고, 하루와 한 주를 돌아보는 개인용 로컬 웹 앱입니다.

- [구현 진행 상태](docs/ROADMAP.md)
- [제품 범위와 완료 기준](docs/PRODUCT.md)
- [브랜드와 표기](docs/BRAND.md)
- [개발 작업 안내](AGENTS.md)

## 시작하기

프로젝트 폴더에서 Node.js 24와 npm을 사용한다. Homebrew로 설치한 경우 현재 셸에 Node.js 경로를 추가한다.

```sh
export PATH="$(brew --prefix node@24)/bin:$PATH"
npm ci
```

## 실행과 테스트

| 목적 | 명령 | 주소 |
| --- | --- | --- |
| 일상 사용 | `npm start` | `http://127.0.0.1:4173` |
| 개발 | `npm run dev` | `http://127.0.0.1:5173` |
| 브라우저 테스트 | `npm run test:e2e` | `http://127.0.0.1:5174` |

- `npm start`는 타입 검사와 빌드를 실행한 뒤 고정 주소에서 앱을 제공한다. 브라우저에서 위 주소를 열고 종료할 때는 터미널에서 Ctrl+C를 누른다.
- 정적 검증 · `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run build`.
- 핵심 규칙·저장 테스트 · `npm test`. Chromium이 없다면 처음 한 번 `npx playwright install chromium`을 실행한다.
- [실행 환경 분리](docs/ARCHITECTURE.md#실행-환경) · [로컬 데이터 접근 조건](docs/DATA_MODEL.md#저장과-복원) · [검증 전략](docs/TESTING.md).
