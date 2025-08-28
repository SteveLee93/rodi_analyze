# 3단계: Core Framework + 이벤트 시스템

**학습 목표**: Core Framework 이벤트 시스템 구현 및 RODI 아키텍처 기초 이해

**완료 조건**: 이벤트 발행/구독으로 메시지 전달 확인

**위험도**: 중간 ⭐⭐ (상대적으로 안전한 구간)

## 🎯 이번 단계에서 배울 것

1. **RODI Core Framework 아키텍처**
2. **이벤트 기반 통신 시스템 (EventAggregator)**
3. **의존성 주입 (Dependency Injection) 패턴**
4. **서비스 컨테이너 시스템**
5. **싱글톤 패턴과 모듈 관리**

## 📂 프로젝트 구조

```
3단계-Core-Framework/
├── (1-2단계 모든 내용 포함)
├── src/
│   ├── common/
│   │   └── core-framework/           # 새로 추가된 핵심 영역
│   │       ├── index.js             # Core Framework 메인 진입점
│   │       ├── modules/
│   │       │   ├── eventAggregator.js    # 이벤트 시스템 핵심
│   │       │   ├── serviceContainer.js   # 의존성 주입 컨테이너
│   │       │   └── moduleManager.js      # 모듈 생명주기 관리
│   │       └── lib/
│   │           ├── logger.js             # 통합 로깅 시스템
│   │           └── globalObjects.js      # 글로벌 객체 관리
│   └── native/ (2단계 내용 그대로)
├── examples/
│   └── event-demo.js                # 이벤트 시스템 데모
├── test/
│   └── test-framework.js           # Core Framework 테스트
└── README.md
```

## 🚀 시작하기

### 1. 의존성 설치
```bash
cd 3단계-Core-Framework
npm install
```

### 2. Core Framework 테스트
```bash
npm run example
```

**예상 출력**:
```
🚀 RODI 3단계 Core Framework 예제 시작
✅ Core Framework 초기화 완료
[EVENT] user.login 이벤트 발행: {"userId": "user123", "timestamp": "..."}
[LISTENER] 사용자 로그인 처리: user123
[LISTENER] 로그인 로그 기록: user123
[EVENT] system.startup 이벤트 발행
[LISTENER] 시스템 시작 처리 완료
🎉 3단계 완료 조건 달성: 이벤트 시스템으로 메시지 전달 성공!
```

### 3. 테스트 실행
```bash
npm test
```

## 📚 핵심 개념 학습

### 1. EventAggregator 패턴
```javascript
// 이벤트 발행
$eventAggregator.publish('user.login', { userId: 'user123' });

// 이벤트 구독
$eventAggregator.subscribe('user.login', (data) => {
    console.log('사용자 로그인:', data.userId);
});
```

### 2. 서비스 컨테이너 (의존성 주입)
```javascript
// 서비스 등록
$serviceContainer.register('userService', new UserService());

// 서비스 해결
const userService = $serviceContainer.resolve('userService');
```

### 3. 글로벌 객체 시스템
```javascript
// RODI에서 사용되는 글로벌 객체들
global.$logger          // Winston 로거
global.$lodash          // Lodash 유틸리티
global.$eventAggregator // 이벤트 시스템
global.$serviceContainer // 서비스 컨테이너
```

## 🏗️ RODI Core Framework 아키텍처

### 핵심 컴포넌트
1. **EventAggregator**: 느슨한 결합의 이벤트 기반 통신
2. **ServiceContainer**: 의존성 주입과 서비스 생명주기 관리
3. **ModuleManager**: 모듈의 초기화와 종료 관리
4. **Logger**: 통합 로깅 시스템
5. **GlobalObjects**: 전역 객체 관리

### 설계 원칙
- **느슨한 결합**: 이벤트를 통한 모듈 간 통신
- **단일 책임**: 각 컴포넌트는 하나의 책임만
- **의존성 역전**: 인터페이스에 의존, 구체적 구현에 의존하지 않음
- **싱글톤 패턴**: 핵심 서비스는 애플리케이션 전체에서 하나의 인스턴스

## 🔄 이벤트 시스템 활용

### 일반적인 이벤트 패턴
```javascript
// 시스템 이벤트
'system.startup'    // 시스템 시작
'system.shutdown'   // 시스템 종료
'system.error'      // 시스템 오류

// 사용자 이벤트  
'user.login'        // 사용자 로그인
'user.logout'       // 사용자 로그아웃
'user.action'       // 사용자 액션

// 로봇 이벤트 (4단계에서 활용)
'robot.connected'   // 로봇 연결
'robot.moved'       // 로봇 이동
'robot.error'       // 로봇 오류
```

## ✅ 완료 조건 확인

다음 명령어를 실행했을 때 이벤트가 정상적으로 전달되면 3단계 완료:

```bash
npm run example
```

**확인 사항**:
- ✅ EventAggregator가 정상 초기화
- ✅ 이벤트 발행(publish) 성공
- ✅ 이벤트 구독(subscribe) 성공  
- ✅ 여러 리스너가 동일 이벤트 수신
- ✅ 서로 다른 이벤트 타입 처리

## 🔧 문제 해결

### Core Framework 초기화 실패
- 의존성 설치 확인: `npm install`
- Node.js 버전 확인: `node --version` (14.4.0)

### 이벤트가 전달되지 않음
- 이벤트 이름 일치 확인 (대소문자 구분)
- 구독이 발행보다 먼저 실행되었는지 확인

### 글로벌 객체 undefined
- Core Framework 초기화 순서 확인
- require 순서 점검

## 📖 다음 단계

3단계가 완료되면 **4단계-Robot-API**로 진행하세요.
⚠️ 주의: 4단계는 다시 고위험 구간입니다 (복잡한 C++ 클래스 바인딩)

---

💡 **참고 문서**
- [SETUP-GUIDE.md](../SETUP-GUIDE.md): 개발 환경 설정
- [TROUBLESHOOTING.md](../TROUBLESHOOTING.md): 문제 해결 가이드
- [EventEmitter3 문서](https://github.com/primus/eventemitter3): 이벤트 라이브러리