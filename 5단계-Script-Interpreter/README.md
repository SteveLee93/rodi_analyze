# RODI 5단계: Script Interpreter

**학습 목표**: JavaScript AST 파싱 + 로봇 스크립트 실행 시스템 구현

**완료 조건**: 스크립트를 통한 로봇 제어 및 결과 확인

**위험도**: 높음 ⚠️⚠️ (복잡한 AST 파싱 및 스크립트 실행)

## 🎯 이번 단계에서 배울 것

1. **JavaScript AST (Abstract Syntax Tree) 파싱** - Esprima 사용
2. **스크립트 인터프리터 엔진** 구현
3. **로봇 전용 JavaScript 실행 컨텍스트** 구축
4. **스크립트 디버깅 및 로깅** 시스템
5. **Core Framework와 스크립트 엔진** 통합

## 📂 프로젝트 구조

```
5단계-Script-Interpreter/
├── (1-4단계 모든 내용 포함)
├── src/
│   ├── common/
│   │   ├── core-framework/       # 3단계: Core Framework 포함
│   │   └── script-interpreter/   # 🆕 5단계: 스크립트 인터프리터
│   │       ├── index.js          # 메인 RODIScriptInterpreter 클래스
│   │       ├── lib/
│   │       │   ├── parser.js     # Esprima 기반 AST 파서
│   │       │   ├── interpreter.js # AST 실행 엔진
│   │       │   └── debugger.js   # 스크립트 디버거
│   │       └── builtin/
│   │           └── robot_context.js # 로봇 API 실행 컨텍스트
│   ├── native/                   # 2-4단계: Native Addon + Robot API
│   └── robot-api/                # 4단계: Robot API Wrapper
├── examples/
│   └── script-demo.js            # 🆕 스크립트 실행 데모
├── test/
│   └── test-script-interpreter.js # 🆕 스크립트 인터프리터 테스트
└── package.json                  # 5단계용 의존성 추가 (esprima)
```

## 🚀 시작하기

### 1. 의존성 설치
```bash
cd 5단계-Script-Interpreter
npm install
```

### 2. 스크립트 인터프리터 테스트
```bash
npm run test
# 또는
node test/test-script-interpreter.js
```

### 3. 스크립트 데모 실행
```bash
npm run example
# 또는
node examples/script-demo.js
```

**예상 출력**:
```
=== RODI 5단계 Script Interpreter 데모 시작 ===

1. Core Framework 초기화 중...
2. Script Interpreter 초기화 중...
📜 [Event] 스크립트 인터프리터 초기화됨

=== JavaScript 스크립트 실행 데모 ===

🔍 1단계: 스크립트 파싱 (AST 생성)
   스크립트 길이: 127자
   AST 노드 개수: 8개
   파싱 시간: 15ms

🧠 2단계: 의미 분석 (Semantic Analysis)
   변수 선언: 2개
   함수 호출: 3개
   로봇 API 호출: 1개

🚀 3단계: 스크립트 실행 (Execution)
   [스크립트 로그] 스크립트 실행 시작!
   [로봇 API] 현재 위치: (0, 0, 0)
   [로봇 API] 로봇 이동: (100, 150, 75)
   [스크립트 로그] 로봇 이동 완료!
   실행 시간: 45ms

✅ 5단계 완료 조건 달성: 스크립트를 통한 로봇 제어 및 결과 확인 성공!
```

## 🧮 스크립트 인터프리터 사용법

### 기본 사용법

```javascript
const RODIScriptInterpreter = require('./src/common/script-interpreter');

// 스크립트 인터프리터 초기화
const interpreter = new RODIScriptInterpreter();
await interpreter.initialize();

// 스크립트 실행
const script = `
log("스크립트 실행 시작!");

// 현재 로봇 위치 확인
const currentPos = robot.getCurrentPosition();
log("현재 위치:", JSON.stringify(currentPos));

// 로봇을 지정된 위치로 이동
await robot.moveToPosition({x: 100, y: 150, z: 75}, 300);
log("로봇 이동 완료!");

// 최종 위치 확인
const finalPos = robot.getCurrentPosition();
log("최종 위치:", JSON.stringify(finalPos));
`;

const result = await interpreter.runScript(script);
console.log('실행 결과:', result);
```

### Core Framework 통합 사용법

```javascript
const coreFramework = require('./src/common/core-framework');
const RODIScriptInterpreter = require('./src/common/script-interpreter');

// Core Framework 초기화
await coreFramework.initialize();

// 스크립트 인터프리터를 Core Framework에 등록
const interpreter = new RODIScriptInterpreter();
await interpreter.initializeWithFramework({
    logger: global.$logger,
    eventAggregator: global.eventAggregator
});

// 스크립트 실행 이벤트 구독
global.eventAggregator.subscribe('script:execution:completed', (data) => {
    console.log('스크립트 실행 완료:', data);
});

// 스크립트 실행
await interpreter.runScript(script);
```

## 🔧 스크립트 인터프리터 아키텍처

### 1. AST 파싱 단계 (parser.js)
- **Esprima** 기반 JavaScript AST 생성
- 구문 오류 검증 및 보고
- AST 최적화 및 전처리

```javascript
// AST 파싱 예시
const parser = new ScriptParser();
const ast = parser.parse(`
    log("Hello World");
    await robot.moveToPosition({x: 100, y: 200, z: 50});
`);
console.log('AST:', ast);
```

### 2. 의미 분석 단계 (interpreter.js)
- 변수 스코프 분석
- 함수 호출 검증
- 로봇 API 사용 검증

### 3. 실행 단계 (interpreter.js)
- AST 노드별 실행
- 비동기 함수 처리 (async/await)
- 실행 컨텍스트 관리

### 4. 로봇 API 컨텍스트 (robot_context.js)
```javascript
// 스크립트에서 사용 가능한 로봇 API
const robotContext = {
    robot: {
        getCurrentPosition: () => robotAPI.getCurrentPosition(),
        moveToPosition: async (pos, speed) => await robotAPI.moveToPosition(pos, speed),
        moveRelative: async (offset, speed) => await robotAPI.moveRelative(offset, speed),
        resetToHome: async () => await robotAPI.resetToHome(),
        emergencyStop: () => robotAPI.emergencyStop()
    },
    log: (message, ...args) => logger.info(message, ...args),
    sleep: (ms) => new Promise(resolve => setTimeout(resolve, ms))
};
```

## 🧪 완료 조건 검증

5단계 완료 조건: **스크립트를 통한 로봇 제어 및 결과 확인**

```javascript
// 완료 조건 검증 스크립트
const testScript = `
log("완료 조건 검증 시작");

// 1. 로봇 상태 확인
const initialPos = robot.getCurrentPosition();
log("초기 위치:", JSON.stringify(initialPos));

// 2. 스크립트를 통한 로봇 제어
await robot.moveToPosition({x: 100, y: 150, z: 75}, 300);

// 3. 결과 확인
const finalPos = robot.getCurrentPosition();
log("최종 위치:", JSON.stringify(finalPos));

// 4. 검증 완료
log("✅ 스크립트를 통한 로봇 제어 및 결과 확인 완료!");
`;

const interpreter = new RODIScriptInterpreter();
await interpreter.runScript(testScript);
// ✅ 완료 조건 충족!
```

## 🛡️ 에러 처리 및 디버깅

### 스크립트 오류 처리
```javascript
try {
    const result = await interpreter.runScript(buggyScript);
} catch (error) {
    console.error('스크립트 실행 오류:');
    console.error('  타입:', error.type); // 'SYNTAX_ERROR', 'RUNTIME_ERROR', 'API_ERROR'
    console.error('  메시지:', error.message);
    console.error('  라인:', error.line);
    console.error('  컬럼:', error.column);
}
```

### 디버깅 모드
```javascript
const interpreter = new RODIScriptInterpreter({
    debugMode: true,
    logLevel: 'debug'
});

// 디버그 정보와 함께 실행
const result = await interpreter.runScript(script);
```

## 📊 스크립트 성능 분석

```javascript
const result = await interpreter.runScript(script);

console.log('성능 분석:');
console.log('  파싱 시간:', result.performance.parseTime, 'ms');
console.log('  분석 시간:', result.performance.analysisTime, 'ms');
console.log('  실행 시간:', result.performance.executionTime, 'ms');
console.log('  총 시간:', result.performance.totalTime, 'ms');
```

## 🔧 문제 해결

### 1. Esprima 의존성 오류
**증상**: `Cannot find module 'esprima'`  
**해결**: `npm install esprima`

### 2. AST 파싱 실패
**증상**: SyntaxError in parsing  
**해결**: 스크립트 문법 검증 후 재실행

### 3. 로봇 API 호출 실패
**증상**: robot API 함수 undefined  
**해결**: Robot API 초기화 상태 확인

## 🎯 학습 성과

### 기술적 성과
✅ **JavaScript AST 파싱** 마스터 (Esprima)  
✅ **스크립트 인터프리터 엔진** 구현  
✅ **실행 컨텍스트 관리** 시스템  
✅ **비동기 스크립트 실행** 처리  
✅ **Core Framework 통합** 완료  

### 학습 효과
- **언어 이론**: AST, 구문 분석, 의미 분석
- **시스템 설계**: 인터프리터 아키텍처
- **실무 스킴**: 스크립트 엔진 개발 경험

## 📈 다음 단계

5단계 완료 후 **6단계 Microservices Architecture**로 진행:
- MQTT 기반 메시지 브로커
- 마이크로서비스 분산 아키텍처
- 프로세스 간 통신 (IPC)

## 🎉 성취 확인

✅ **5단계 완료 조건**: 스크립트를 통한 로봇 제어 및 결과 확인  
✅ **JavaScript AST 파싱**: Esprima 기반 구문 분석 엔진  
✅ **스크립트 인터프리터**: 완전한 실행 환경 구축  
✅ **로봇 API 통합**: 스크립트에서 로봇 제어 가능  
✅ **Core Framework 통합**: 이벤트 시스템 연동 완료  
✅ **종합 테스트**: 모든 기능 검증 완료  

---

**축하합니다! 🎊 RODI 5단계 Script Interpreter를 성공적으로 완료했습니다!**

이제 JavaScript 스크립트로 로봇을 제어할 수 있는 완전한 인터프리터 시스템을 구축하셨습니다!