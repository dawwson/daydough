# Daydough 기술 스택

- 적용 범위 · [제품](PRODUCT.md), [화면](DESIGN.md), [브랜드](BRAND.md), [데이터 규칙](DATA_MODEL.md).
- 목표 · 당일 실사용 MVP, 로컬 우선, 선택적 의존성, 향후 REST·모바일 확장 여지.

## 채택 기술

| 영역 | 선택 | 이유와 트레이드오프 |
| --- | --- | --- |
| 로컬 실행·빌드 | Node.js LTS, npm, `.nvmrc`, Vite | 개발 환경을 재현하고 프런트엔드만 로컬에서 실행한다. [환경 분리](ARCHITECTURE.md#실행-환경) 참고. |
| 프런트엔드 | React + TypeScript | 공유 주차와 폼 상태를 컴포넌트로 구성하고 데이터 타입을 검사한다. 빌드와 별개로 타입 검사를 실행한다. |
| 스타일·레이아웃 | Tailwind CSS v4, CSS Variables, CSS Grid/Flexbox, Lucide React, Pretendard | 앱 고유 레이아웃과 위클리 그리드를 직접 구성한다. Tailwind는 스타일 적용, CSS 변수는 디자인 토큰의 원본을 맡는다. 아이콘과 글꼴은 디자인 기준에 맞춰 사용한다. |
| 공통 UI | shadcn/ui + Base UI | 필요한 컴포넌트만 추가하고 소스를 관리한다. shadcn/ui는 앱에 맞춘 공통 UI, Base UI는 상호작용과 접근성 기반을 맡는다. 별도의 Base UI 컴포넌트 체계는 두지 않는다. |
| 영속 저장 | IndexedDB + Dexie | IndexedDB를 원본으로 사용한다. Dexie의 스키마 버전과 트랜잭션으로 중복 검사·쓰기와 전체 복원을 다룬다. 초기 스키마 설계는 필요하지만, localStorage의 전체 JSON 재기록 및 Firestore의 클라우드 운영 부담을 피한다. |
| 비동기 상태 | TanStack Query v5 | `useQuery`, `useMutation`, Query Key, 무효화로 조회·변경 상태와 갱신을 관리한다. REST 전환 시 이 흐름을 재사용할 수 있다. Dexie의 useLiveQuery와 조회를 이중 관리하지 않는다. 로컬에서도 오프라인 조회·저장이 실행되도록 하며, [조회 정책](ARCHITECTURE.md#조회와-집계-갱신) 참고. |
| UI 상태 | React의 useState, 필요시 useReducer·Context | 화면과 입력 중인 값은 React에서 관리한다. TanStack Query 캐시는 저장된 데이터 조회에 사용한다. |
| 날짜·시간 | date-fns v4, @date-fns/tz | 함수 단위로 가져오고 Asia/Seoul을 명시한다. 04:00 플래너 경계와 집계는 앱 규칙으로 분리한다. Day.js도 후보였으나 함수 중심 날짜 계산과 단위 테스트 편의를 우선했다. |
| 데이터 표시 | DOM/CSS, 필요시 SVG | 승인된 집계표와 단순 지표를 직접 구성한다. 복잡한 차트가 필요해지면 Recharts를 검토한다. |
| 품질·검증 | ESLint, Prettier, TypeScript 타입 검사, Vitest, fake-indexeddb, Playwright | 린트·포맷·타입 검사를 구분한다. Vitest와 fake-indexeddb는 로직과 저장 접근을, Playwright는 실제 브라우저 동작을 검증한다. 범위와 기준은 TESTING.md에서 정한다. |

## 버전 호환성과 설치 기준

- 시작 권장 조합 · **Node.js 24 LTS ARM64, React 19, TypeScript 6.0.x, Vite 8, Tailwind CSS 4, TanStack Query 5, date-fns 4**의 최신 호환 안정 패치. TypeScript 6.0.x는 현재 typescript-eslint의 지원 범위(`>=4.8.4 <6.1.0`)에 맞춘 권장값이다. 실제 패치는 초기화 승인 후 `.nvmrc`와 npm 잠금 파일에 기록한다. [Node 릴리스](https://nodejs.org/en/about/previous-releases) · [React 버전](https://react.dev/versions) · [Vite 안정 릴리스](https://vite.dev/blog/announcing-vite8) · [typescript-eslint 지원 범위](https://typescript-eslint.io/users/dependency-versions/)
- 환경 확인 · Apple Silicon macOS 26.6.2. Homebrew Node.js 24.22.3과 npm 11.19.1로 실행 기반을 검증했다. Node.js 24 계열은 Vite·Vitest·ESLint·Playwright 공식 요구 범위에 포함된다. Tailwind v4는 최신 브라우저를 대상으로 하며 Chrome 111+, Safari 16.4+를 기준으로 한다. [Vite](https://vite.dev/guide/) · [Vitest](https://vitest.dev/guide/) · [ESLint](https://eslint.org/docs/latest/use/getting-started) · [Playwright](https://playwright.dev/docs/intro) · [Tailwind 호환성](https://tailwindcss.com/docs/compatibility)
- 설치 경로 · 공식 Vite React TypeScript 템플릿, Tailwind의 `@tailwindcss/vite` 플러그인, shadcn CLI의 Base UI 옵션(`--base base`)을 사용한다. shadcn 컴포넌트는 필요한 항목만 추가한다. [Vite 템플릿](https://vite.dev/guide/) · [Tailwind 설치](https://tailwindcss.com/docs/installation/using-vite) · [shadcn Vite 설치](https://ui.shadcn.com/docs/installation/vite) · [shadcn CLI](https://ui.shadcn.com/docs/cli)
- 테스트 의존성은 개발 의존성으로 관리한다. fake-indexeddb는 인메모리 구현이므로 실제 브라우저에서의 영속 저장 검증도 유지한다. [fake-indexeddb](https://github.com/dumbmatter/fakeIndexedDB)

## 구현 설계

- 모듈, 데이터 접근 경계, 로컬 실행 환경과 캐시 정책은 [ARCHITECTURE.md](ARCHITECTURE.md)를 따른다.

## 도입 보류

- 별도 백엔드·DB·Docker, Firebase 등 관리형 백엔드, 핵심 데이터용 localStorage.
- 전역 상태 라이브러리, 범용 캘린더, 드래그·차트 라이브러리.
- MSW, OpenAPI, CI/CD, DI Container. 낙관적 갱신과 프리페치는 사용상 필요가 확인될 때 검토한다.
