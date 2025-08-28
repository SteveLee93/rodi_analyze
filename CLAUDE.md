# CLAUDE.md

이 파일은 RODI v3 프로젝트에서 작업할 때 Claude Code(claude.ai/code)를 위한 가이드를 제공합니다.

## 프로젝트 개요

**RODI (Robot Development Interface)**는 한화시스템의 HCR(Hanwha Collaborative Robot) 시리즈를 위한 통합 로봇 개발 플랫폼입니다. 실시간 로봇 제어, 스크립트 기반 프로그래밍, 웹 기반 사용자 인터페이스를 제공하는 복합 시스템입니다.

**프로젝트 위치**: `C:\git\v3\v3\`

## 📚 학습 가이드

새로운 개발자를 위한 학습 자료:
- **[LEARNING-GUIDE.md](LEARNING-GUIDE.md)**: 7단계 학습 로드맵
- **[SETUP-GUIDE.md](SETUP-GUIDE.md)**: 개발 환경 설정 가이드
- **[TROUBLESHOOTING.md](TROUBLESHOOTING.md)**: 문제 해결 가이드

## 주요 아키텍처

### 시스템 계층 구조
```
웹 사용자 인터페이스 (React/Electron)
     ↓
RODI 서비스 계층 (Node.js Microservices)
     ↓
RODI API 계층 (JavaScript + Native Addon)
     ↓
Native Addon Wrapper (C++ ↔ Node.js 브리지)
     ↓
ControLINK 계층 (C++ Real-time Control)
     ↓
로봇 하드웨어 (HCR Series)
```

### 핵심 디렉토리 구조

```
src/
├── ctrlink/              # C++ 실시간 제어 시스템
│   ├── build_intime/     # INTIME RTOS 빌드 환경
│   ├── build_win/        # Windows 빌드 환경
│   └── code/             # ControLINK 소스코드
└── rodi/                 # RODI 플랫폼 (Node.js)
    ├── app/              # 애플리케이션 계층
    │   ├── deploy/       # 빌드 및 배포 스크립트
    │   ├── hcr_wrapper/  # 🔥 C++ Native Addon (중요!)
    │   ├── launcher/     # C# 런처 애플리케이션
    │   ├── plugins/      # ASAR 패키지 플러그인
    │   └── robot_info/   # React 기반 로봇 정보 UI
    ├── code/             # RODI 실행 환경
    │   ├── services/     # Node.js 마이크로서비스
    │   └── watchdog/     # 시스템 감시
    ├── common/           # 공통 프레임워크
    │   ├── core-framework/      # 핵심 프레임워크
    │   ├── robot-api/           # 로봇 API 래퍼
    │   ├── script-interpreter/  # JavaScript 스크립트 해석기
    │   ├── persisted-domain/    # 데이터 영속화
    │   └── ui-api/             # UI 상호작용 API
    └── doc/              # 문서 및 매뉴얼
```

## 개발 환경 빌드 명령어

### ControLINK (C++) 빌드
```bash
# Windows 환경 빌드
cd src\ctrlink\build_win
.\build_win.bat

# INTIME 실시간 환경 빌드
cd src\ctrlink\build_intime
.\build_intime.bat
```

### RODI Native Addon 빌드 (중요!)
```bash
# 개발 환경 확인 (필수!)
node-gyp --version       # node-gyp 설치 확인
python --version         # Python 설치 확인
where msbuild           # Visual Studio 설치 확인

# HCR Wrapper 빌드 (C++ → Node.js addon)
cd src\rodi\app\hcr_wrapper\clink_api_js
npm install             # 의존성 설치
node-gyp rebuild        # C++ 컴파일 및 바인딩
# 또는
.\build.bat             # 기존 빌드 스크립트

cd src\rodi\app\hcr_wrapper\win_api_js
npm install
node-gyp rebuild
# 또는
.\build.bat
```

### RODI 서비스 빌드
```bash
# 모든 서비스 빌드
cd src\rodi\app\deploy
.\build_real_robot.bat    # 실제 로봇용
.\build_sim.bat           # 시뮬레이터용

# 개별 서비스 빌드
cd src\rodi\app\deploy\build_services
.\build_rodi-broker-svc.bat
.\build_rodi-control-svc.bat
.\build_rodi-data-svc.bat
.\build_rodi-web-svc.bat
.\build_rodi-x-svc.bat
```

### 웹 UI 빌드
```bash
# Robot Info 웹 애플리케이션
cd src\rodi\app\robot_info
npm start                 # 개발 서버
npm run build            # 프로덕션 빌드

# RODI-Y 웹 애플리케이션
cd src\rodi\app\rodi_y
yarn start               # 개발 서버
yarn build               # 프로덕션 빌드
```

## 핵심 프레임워크 이해

### Core Framework (`src/rodi/common/core-framework/`)
- **싱글톤 패턴**으로 구현된 중앙 집중식 모듈 관리자
- **의존성 주입(DI)** 패턴으로 모듈 간 결합도 최소화
- **글로벌 객체들**:
  - `$logger`: Winston 기반 로깅 시스템
  - `TGOS_CODES`: 시스템 전체 에러 코드 관리
  - `$lodash`: 유틸리티 함수
- **주요 모듈들**:
  - `eventAggregator`: 이벤트 기반 통신
  - `dbManager`: MongoDB 연동
  - `serviceContainer`: 서비스 등록/관리

### Native Addon Wrapper (`src/rodi/app/hcr_wrapper/`) 🔥
- **C++ ControLINK ↔ Node.js 브리지** 역할
- **N-API 기반** Native Addon 구현
- **binding.gyp**를 통한 빌드 설정
- **주요 파일들**:
  - `clink_api_js/`: 로봇 제어 API 바인딩
  - `win_api_js/`: Windows API 바인딩
  - `*.cpp`: C++ 네이티브 구현
  - `*.node`: 컴파일된 바이너리 모듈

### 로봇 API (`src/rodi/common/robot-api/`)
- Native Addon의 **JavaScript 래퍼 계층**
- C++ 함수를 JavaScript 개발자 친화적으로 변환
- **데이터 모델 검증** 및 타입 변환
- **에러 핸들링** 및 상태 관리

### 스크립트 인터프리터 (`src/rodi/common/script-interpreter/`)
- **Esprima** 기반 JavaScript AST 파싱
- 로봇 전용 API가 내장된 JavaScript 실행 환경
- 구문 분석 → 의미 분석 → 실행 단계별 처리

## 마이크로서비스 구조

### 서비스별 역할
- **rodi-broker-svc**: MQTT 메시지 브로커, 서비스 간 통신 중개
- **rodi-control-svc**: 로봇 제어 로직, 스크립트 실행 관리
- **rodi-data-svc**: 데이터베이스 연동, 프로그램/변수 영속화
- **rodi-web-svc**: Electron 기반 웹 UI 서버
- **rodi-x-svc**: 확장 기능, 플러그인 시스템 관리

### 통신 패턴
- **MQTT**: 서비스 간 비동기 메시지 통신
- **IPC**: Node.js 프로세스 간 직접 통신
- **HTTP/WebSocket**: 웹 클라이언트와 서버 간 통신

## 일반적인 개발 워크플로우

### 1. 새로운 로봇 API 추가
```bash
# 1단계: C++ Native Addon에 함수 추가
# src/rodi/app/hcr_wrapper/clink_api_js/src/clink_api.cpp
# 
# Napi::Value NewRobotFunction(const Napi::CallbackInfo& info) {
#     // C++ 구현...
# }

# 2단계: binding.gyp에 새 함수 export 등록
# src/rodi/app/hcr_wrapper/clink_api_js/binding.gyp

# 3단계: Native Addon 재컴파일
cd src/rodi/app/hcr_wrapper/clink_api_js
node-gyp rebuild

# 4단계: JavaScript 래퍼 함수 추가
# src/rodi/common/robot-api/lib/clink_api.js

# 5단계: 스크립트 인터프리터에 API 등록
# src/rodi/common/script-interpreter/builtin/robot_api.js
```

### 2. 새로운 UI 컴포넌트 추가
```bash
# React 컴포넌트 개발
cd src/rodi/app/robot_info/src

# 플러그인으로 패키징
cd src/rodi/app/plugins/1.samples
# ASAR 파일 생성
```

### 3. 새로운 서비스 추가
```bash
# 서비스 디렉토리 생성
cd src/rodi/code/services
mkdir my-new-svc

# Core Framework 기반 서비스 구현
# package.json 및 index.js 작성

# 빌드 스크립트 추가
cd src/rodi/app/deploy/build_services
# build_my-new-svc.bat 작성
```

## 디버깅 및 로깅

### 로그 파일 위치
- RODI 서비스 로그: `logs/` 디렉토리
- 시스템 로그: Windows Event Log
- 스크립트 실행 로그: 스크립트별 개별 로그

### 디버깅 도구
- **Node.js 서비스**: Chrome DevTools, VS Code 디버거
- **C++ Native Addon**: Visual Studio 디버거 (Mixed Mode Debugging)
- **웹 UI**: 브라우저 개발자 도구

자세한 디버깅 방법은 [TROUBLESHOOTING.md](TROUBLESHOOTING.md) 참조

## 주의사항

### 버전 호환성
- **Node.js**: v14.4.0 (정확한 버전 중요!)
- **Visual Studio**: 2019/2022 (C++ 빌드 도구 포함)
- **Python**: 3.8-3.11 (3.12는 호환성 이슈)
- **node-gyp**: 9.x 이상

### Native Addon 관련 주의사항
- **ABI 호환성**: Node.js 버전별 바이너리 호환성 확인 필요
- **메모리 관리**: C++에서 JavaScript 객체 참조 시 주의
- **스레드 안전성**: Node.js 단일 스레드 특성 고려
- **예외 처리**: C++ 예외를 JavaScript Error로 적절히 변환

### 실시간 환경
- **INTIME**: 실시간 성능이 중요한 경우
- **Windows**: 개발/테스트 환경

## 플러그인 시스템

### 플러그인 구조 (`src/rodi/app/plugins/`)
- **ASAR 파일**: 암호화된 아카이브 형태의 플러그인
- **샘플 플러그인들**: `1.samples/` 디렉토리
- **플러그인 API**: UI 컴포넌트, 명령어, 워크플로우 확장 가능

## 문서 및 리소스

### 학습 가이드
- **[LEARNING-GUIDE.md](LEARNING-GUIDE.md)**: 7단계 체계적 학습 과정
- **[SETUP-GUIDE.md](SETUP-GUIDE.md)**: 개발 환경 설정 상세 가이드
- **[TROUBLESHOOTING.md](TROUBLESHOOTING.md)**: 문제 해결 및 디버깅 가이드

### 내부 문서
- `src/rodi/doc/`: 상세 기술 문서
- `src/rodi/doc/Rodi-Script/`: 스크립트 API 문서
- `src/rodi/doc/Rodi-X/`: 플러그인 개발 가이드

### 외부 참조
- **N-API 문서**: https://nodejs.org/api/n-api.html
- **node-gyp 가이드**: https://github.com/nodejs/node-gyp
- **C++ N-API 예제**: https://github.com/nodejs/node-addon-examples

## 🚀 시작하기

1. **환경 설정**: [SETUP-GUIDE.md](SETUP-GUIDE.md) 따라 개발 환경 구축
2. **학습 시작**: [LEARNING-GUIDE.md](LEARNING-GUIDE.md)의 7단계 과정 진행
3. **문제 발생 시**: [TROUBLESHOOTING.md](TROUBLESHOOTING.md) 참조

**새로운 RODI 개발자라면 반드시 학습 가이드부터 시작하세요!** 📚


-----------------------------------------------------------------------------------


🤖 4단계 Robot API 진행을 위한 프롬프트

  4단계 Robot API 프로젝트를 시작하겠습니다.

  **중요 컨텍스트 정보**:
  - 현재 위치: C:\Users\user\Documents\study\code\rodi_analyze\
  - 완료된 단계: 1-3단계 (Node.js 기초, Native Addon, Core Framework)
  - 다음 단계: 4단계-Robot-API (⚠️ 고위험 구간)

  **4단계 요구사항 (LEARNING-GUIDE.md 기반)**:
  - 학습 목표: Robot API C++ 바인딩 및 가상 로봇 제어 시스템
  - 완료 조건: 가상 로봇 이동 API 호출 및 응답 확인
  - 위험도: 높음 ⚠️⚠️ (복잡한 C++ 클래스 바인딩)
  - 예상 소요 시간: 구현 2일 + 학습 3-4일

  **점진적 학습 구조 유지**:
  - 1-3단계 모든 내용을 4단계에 포함해야 함
  - 기존 기능들의 회귀 테스트 포함
  - Native Addon Mock 대체 시스템 유지

  **4단계 핵심 구현 요소**:
  1. **C++ 로봇 시뮬레이터 클래스** (src/native/robot_simulator.cpp)
     - Robot 클래스: 위치, 속도, 상태 관리
     - 이동 함수들: moveToPosition, moveRelative, stop
     - 상태 조회: getCurrentPosition, getStatus
     - 에러 처리: 경계 검사, 안전 정지

  2. **JavaScript Robot API 래퍼** (src/robot-api/)
     - Native C++ 클래스를 JavaScript 친화적으로 래핑
     - 데이터 검증 및 타입 변환
     - Core Framework 이벤트 시스템과 통합
     - 에러 핸들링

  3. **RODI 아키텍처 통합**
     - Core Framework EventAggregator로 로봇 이벤트 발행
     - ServiceContainer에 RobotService 등록
     - TGOS_CODES 에러 시스템 활용

  **파일 구조**:
  4단계-Robot-API/
  ├── (1-3단계 모든 내용 포함)
  ├── src/
  │   ├── native/
  │   │   ├── robot_simulator.cpp  # 새로 추가
  │   │   ├── robot_simulator.h    # 새로 추가
  │   │   └── (기존 hello.cpp 확장)
  │   └── robot-api/               # 새로 추가
  │       └── clink_api.js         # JavaScript 래퍼
  ├── examples/
  │   └── robot-control.js         # 로봇 제어 예제
  └── test/
      └── test-robot.js            # 로봇 API 테스트

  **Mock 대체 시스템**:
  - C++ 빌드 실패 시 JavaScript로 로봇 시뮬레이터 구현
  - 동일한 API 인터페이스 유지
  - 완료 조건 달성 가능하도록 설계

  **완료 조건 검증**:
  ```javascript
  // 예상 실행 결과
  const robot = new RobotAPI();
  await robot.moveToPosition({x: 100, y: 200, z: 50});
  const position = robot.getCurrentPosition();
  console.log('로봇 위치:', position); // {x: 100, y: 200, z: 50}

  비상 계획:
  - C++ 컴파일 실패 시 Mock 모드로 전환
  - JavaScript 시뮬레이터로 동일한 기능 제공
  - 5-7단계 진행 가능하도록 인터페이스 유지

  이 컨텍스트를 바탕으로 4단계 Robot API 프로젝트를 체계적으로 구현해 주세요.

  이 프롬프트로 4단계를 시작하시면 됩니다! 특히 **고위험 구간**임을 명심하고 Mock 대체 시스템을 확실히 준비해서
   진행하는 것이 중요합니다.