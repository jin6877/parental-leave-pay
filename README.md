![parental-leave-pay](public/thumbnail.png)

# 육아휴직 급여 계산기

> 월 통상임금 하나로 육아휴직 달마다 받는 돈과 상한 때문에 덜 받는 돈을 계산합니다. 6+6 부모육아휴직제, 한부모, 육아기 근로시간 단축까지 포함합니다.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)
![기준](https://img.shields.io/badge/제도_기준-2026·2027-E8611A)

## 🔗 라이브 데모

**https://parental-leave-pay.vercel.app**

## ✨ 주요 기능

- 👶 **일반 육아휴직**: 1~3개월 100%(상한 250만), 4~6개월 100%(상한 200만), 7개월부터 80%(상한 160만), 하한 70만. 부모 모두 사용·중증장애아동 부모는 최대 18개월
- 👨‍👩‍👧 **6+6 부모육아휴직제**: 부모 각각 통상임금·기간을 넣으면 각자 월별 표와 부부 합계, 그리고 일반 규칙 대비 더 받는 금액
- 🧍 **한부모 육아휴직**: 첫 3개월 상한 300만 적용
- ⏱️ **육아기 근로시간 단축**: 최초 10시간분(100%)과 나머지(80%)를 나눠 주당 시간 막대로 보여줌
- 📏 **키재기 차트**: 달마다 받는 돈을 막대로, 그 달의 상한을 주황 계단선으로, 상한에 깎인 부분을 빗금으로 표시
- 🗓️ 휴직 시작 월을 넣으면 기준 연도 자동 선택, 표에 실제 지급 달 표시
- 🔗 입력값이 URL 쿼리에 저장돼 링크로 그대로 공유

## 🧮 제도 수치는 JSON 에만

계산 코드에는 숫자가 없습니다. 상한·하한·지급률은 전부 `public/rules/<연도>.json` 에 있고, 제도가 바뀌면 새 연도 JSON 을 추가하고 `public/rules/index.json` 의 `years` 에 넣으면 됩니다.

```
public/rules/
├── index.json   # { "years": [2026, 2027], "default": 2026 }
├── 2026.json    # 2026-01-01 시행 기준
└── 2027.json    # 2027 예산안 상한 동결 — 2026 과 동일
```

계산 엔진(`src/lib/engine.ts`)은 순수 함수이고, 빌드 전에 검증 테스트가 돕니다.

```bash
npm test   # 일반 12개월 2,310만 / 6+6 1인 2,000만·부부 4,000만 / 단축 40h→25h 82.5만 등 14개
```

## 🛠 기술 스택

React 19 · TypeScript · Vite 8 · Tailwind CSS v4 · Wanted Sans + Gaegu · node:test

정적 `index.html` 에 제도 가이드·상한표·계산 예시·FAQ 와 FAQPage JSON-LD 를 넣어 JS 를 실행하지 않는 크롤러도 내용을 읽을 수 있습니다. 에셋은 상대경로(`base: './'`)로 빌드돼 어떤 서브패스에 올려도 동작합니다.

## 🚀 로컬 실행

```bash
npm install && npm run dev
```

## ⚠️ 고지

모의 계산입니다. 실제 지급액은 고용보험 가입 이력, 휴직 시작일(일할 계산), 회사 지급 금품 등에 따라 달라지므로 [고용24](https://www.work24.go.kr) 또는 고용센터에서 확인하세요.

## 📸 스크린샷

![앱 스크린샷](docs/screenshot.png)
