# 1단계: Node.js 기초 구조

**학습 목표**: Node.js 프로젝트 기초 구조 이해 및 로깅 시스템 구현

**완료 조건**: `npm run example` 실행 시 로그 정상 출력

**위험도**: 낮음 ⭐

## 🎯 이번 단계에서 배울 것

1. **Node.js 프로젝트 기본 구조**
2. **Winston 로깅 시스템**
3. **모듈 시스템과 의존성 관리**
4. **기본적인 설정 관리**

## 📂 프로젝트 구조

```
1단계-Node.js기초/
├── package.json          # 프로젝트 설정 및 의존성
├── index.js              # 메인 진입점
├── src/
│   ├── config.js         # 설정 관리
│   └── utils.js          # 유틸리티 함수들
├── examples/
│   └── basic-example.js  # 실행 예제
├── test/
│   └── test-basic.js     # 간단한 테스트
└── README.md             # 이 파일
```

## 🚀 시작하기

### 1. 의존성 설치
```bash
cd 1단계-Node.js기초
npm install
```

### 2. 예제 실행
```bash
npm run example
```

**예상 출력**:
```
[2024-01-20 10:30:15] INFO: RODI 1단계 학습 시작
[2024-01-20 10:30:15] INFO: Winston 로거가 초기화되었습니다.
[2024-01-20 10:30:15] DEBUG: 디버그 메시지 예제
[2024-01-20 10:30:15] WARN: 경고 메시지 예제
[2024-01-20 10:30:15] INFO: 1단계 완료 조건 달성!
```

### 3. 테스트 실행
```bash
npm test
```

## 📚 핵심 개념 학습

### 1. Winston 로깅 시스템
RODI에서는 Winston을 사용하여 체계적인 로깅을 합니다.

### 2. 모듈 시스템
CommonJS require/module.exports 패턴을 사용합니다.

### 3. 설정 관리
환경별 설정을 분리하여 관리합니다.

## ✅ 완료 조건 확인

다음 명령어를 실행했을 때 오류 없이 로그가 출력되면 1단계 완료:

```bash
npm run example
```

## 🔧 문제 해결

### Node.js 버전 문제
- Node.js 14.4.0이 아닌 경우 `nvm use 14.4.0`으로 변경

### 의존성 설치 실패
- `npm cache clean --force` 후 `npm install` 재시도

## 📖 다음 단계

1단계가 완료되면 **2단계-Native-Addon기초**로 진행하세요.
⚠️ 주의: 2단계는 고위험 구간이므로 충분한 시간을 확보하고 진행하세요.

---

💡 **참고 문서**
- [SETUP-GUIDE.md](../SETUP-GUIDE.md): 개발 환경 설정
- [TROUBLESHOOTING.md](../TROUBLESHOOTING.md): 문제 해결 가이드