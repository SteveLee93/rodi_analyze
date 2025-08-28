# RODI 6단계: Microservices Architecture

**학습 목표**: MQTT 기반 마이크로서비스 분산 아키텍처 구축

**완료 조건**: "여러 프로세스 간 로봇 제어 메시지 전달"

**위험도**: 높음 ⚠️⚠️⚠️ (분산 시스템 아키텍처)

## 🎯 이번 단계에서 배울 것

1. **MQTT 메시지 브로커** 구축 - 프로세스 간 통신 중개
2. **마이크로서비스 분산 아키텍처** 설계
3. **로봇 제어 서비스** 구현 - 독립적인 제어 프로세스
4. **데이터 관리 서비스** 구현 - 프로그램/변수 영속화
5. **서비스 간 메시지 전달** 시스템 구축

## 📂 프로젝트 구조

```
6단계-Microservices/
├── (1-5단계 모든 내용 포함)
├── src/
│   ├── common/
│   │   ├── core-framework/       # 3단계: Core Framework 포함
│   │   └── script-interpreter/   # 5단계: Script Interpreter 포함
│   ├── native/                   # 2-4단계: Native Addon + Robot API
│   └── robot-api/                # 4단계: Robot API Wrapper
│
├── services/                     # 🆕 6단계: 마이크로서비스들
│   ├── rodi-broker-svc.js        # MQTT 메시지 브로커 서비스
│   ├── rodi-control-svc.js       # 로봇 제어 서비스 (독립 프로세스)
│   └── rodi-data-svc.js          # 데이터 관리 서비스 (독립 프로세스)
│
├── examples/
│   └── microservices-demo.js    # 🆕 마이크로서비스 데모
├── test/
│   └── test-microservices.js    # 🆕 마이크로서비스 테스트
└── package.json                  # 6단계용 MQTT 의존성 추가
```

## 🏗️ 마이크로서비스 아키텍처

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│  Client App     │    │  RODI Broker    │    │  Control Svc    │
│  (Main Process) │ ←→ │  (MQTT Broker)  │ ←→ │  (로봇 제어)     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                              ↕
                       ┌─────────────────┐
                       │   Data Svc      │
                       │  (데이터 관리)   │
                       └─────────────────┘

메시지 흐름: Client → Broker → Control/Data Services
응답 흐름: Services → Broker → Client
```

## 🚀 시작하기

### 1. 의존성 설치
```bash
cd 6단계-Microservices
npm install
```

### 2. 마이크로서비스 데모 실행
```bash
npm run example
# 또는
node examples/microservices-demo.js
```

### 3. 완료 조건 테스트
```bash
npm run test
# 또는  
node test/test-microservices.js
```

**예상 출력**:
```
🚀 RODI 마이크로서비스 시작

1️⃣ MQTT 브로커 서비스 시작...
✅ MQTT 브로커 시작 완료: 포트 1883

2️⃣ 데이터 서비스 시작...
✅ 데이터 서비스 시작 완료: ./microservices-data

3️⃣ 로봇 제어 서비스 시작...
✅ 로봇 제어 서비스 시작 완료

✅ 모든 마이크로서비스 시작 완료!

📡 프로세스 간 통신 데모 시작
완료 조건: "여러 프로세스 간 로봇 제어 메시지 전달"

1️⃣ 로봇 이동 명령 전달...
   📤 MQTT 토픽: rodi/control/robot/move
   📥 제어 서비스에서 메시지 수신 및 처리
   ✅ 이동 명령 처리 완료

2️⃣ 프로그램 저장 요청...
   📤 MQTT 토픽: rodi/data/program/save
   📥 데이터 서비스에서 메시지 수신 및 처리
   ✅ 프로그램 저장 완료

3️⃣ 스크립트 실행 요청...
   📤 MQTT 토픽: rodi/control/script/execute
   📥 제어 서비스에서 스크립트 실행
   ✅ 스크립트 실행 완료

🎉 프로세스 간 로봇 제어 메시지 전달 성공!
✅ 6단계 완료 조건 달성!
```

## 🔧 마이크로서비스 상세

### 1. MQTT 브로커 서비스 (rodi-broker-svc.js)

```javascript
const RODIBrokerService = require('./services/rodi-broker-svc');

// 브로커 서비스 시작
const broker = new RODIBrokerService({
    port: 1883,
    logLevel: 'info'
});

await broker.start();
console.log('MQTT 브로커 서비스 시작됨');
```

**주요 기능**:
- MQTT 프로토콜 기반 메시지 브로커
- 토픽 기반 pub/sub 메시지 라우팅
- 서비스 간 통신 중개
- 메시지 로깅 및 모니터링

**주요 토픽**:
- `rodi/control/robot/*` - 로봇 제어 명령
- `rodi/control/script/*` - 스크립트 실행 명령
- `rodi/data/program/*` - 프로그램 관리
- `rodi/system/status/*` - 시스템 상태

### 2. 로봇 제어 서비스 (rodi-control-svc.js)

```javascript
const RODIControlService = require('./services/rodi-control-svc');

// 제어 서비스 시작
const controlService = new RODIControlService({
    logLevel: 'info'
});

await controlService.start();
console.log('로봇 제어 서비스 시작됨');
```

**주요 기능**:
- 독립적인 로봇 제어 프로세스
- MQTT를 통한 제어 명령 수신/처리
- 스크립트 인터프리터 통합 (5단계)
- Robot API 직접 호출 (4단계)

**처리하는 메시지**:
- 로봇 이동 명령 (`moveToPosition`, `moveRelative`)
- 홈 위치 복귀 (`resetToHome`)
- 긴급 정지 (`emergencyStop`)
- 스크립트 실행 (`executeScript`)

### 3. 데이터 관리 서비스 (rodi-data-svc.js)

```javascript
const RODIDataService = require('./services/rodi-data-svc');

// 데이터 서비스 시작
const dataService = new RODIDataService({
    dataDir: './microservices-data',
    logLevel: 'info'
});

await dataService.start();
console.log('데이터 관리 서비스 시작됨');
```

**주요 기능**:
- 프로그램 및 변수 영속화
- MQTT를 통한 데이터 요청 처리
- 파일 시스템 기반 데이터 저장
- 백업 및 복구 기능

**처리하는 메시지**:
- 프로그램 저장 (`saveProgram`)
- 프로그램 로드 (`loadProgram`)
- 변수 저장/로드 (`saveVariable`, `loadVariable`)
- 데이터 백업 (`createBackup`)

## 🌐 MQTT 토픽 구조

### 제어 명령 토픽
```
rodi/control/robot/move       # 로봇 이동 명령
rodi/control/robot/home       # 홈 위치 복귀
rodi/control/robot/stop       # 긴급 정지
rodi/control/script/execute   # 스크립트 실행
```

### 데이터 관리 토픽
```
rodi/data/program/save        # 프로그램 저장
rodi/data/program/load        # 프로그램 로드
rodi/data/program/list        # 프로그램 목록
rodi/data/variable/save       # 변수 저장
rodi/data/variable/load       # 변수 로드
```

### 시스템 상태 토픽
```
rodi/system/status/broker     # 브로커 상태
rodi/system/status/control    # 제어 서비스 상태
rodi/system/status/data       # 데이터 서비스 상태
```

## 💬 메시지 전달 예제

### 로봇 이동 명령 전달
```javascript
// 클라이언트에서 메시지 발송
const moveCommand = {
    command: 'moveToPosition',
    params: {
        position: { x: 100, y: 150, z: 75 },
        speed: 300
    },
    requestId: 'demo-001',
    timestamp: Date.now()
};

// MQTT로 제어 서비스에 전달
await broker.publish('rodi/control/robot/move', JSON.stringify(moveCommand));

// 제어 서비스에서 수신 및 처리
controlService.on('robot:move', async (message) => {
    const { command, params } = JSON.parse(message);
    await robotAPI.moveToPosition(params.position, params.speed);
    console.log('로봇 이동 완료');
});
```

### 프로그램 저장 요청
```javascript
// 프로그램 저장 요청
const saveRequest = {
    type: 'program',
    data: {
        name: '마이크로서비스 데모',
        script: 'log("프로세스 간 통신을 통한 로봇 제어!");'
    },
    requestId: 'demo-002'
};

// 데이터 서비스로 전달
await broker.publish('rodi/data/program/save', JSON.stringify(saveRequest));

// 데이터 서비스에서 처리
dataService.on('program:save', async (message) => {
    const { data } = JSON.parse(message);
    await saveToFile(`programs/${data.name}.json`, data);
    console.log('프로그램 저장 완료');
});
```

## 🧪 완료 조건 검증

6단계 완료 조건: **"여러 프로세스 간 로봇 제어 메시지 전달"**

```javascript
// 완료 조건 검증 - 여러 프로세스 간 메시지 전달
async function testInterprocessCommunication() {
    // 1. 브로커 서비스 (프로세스 1)
    const broker = new RODIBrokerService({ port: 1883 });
    await broker.start();
    
    // 2. 제어 서비스 (프로세스 2) 
    const control = new RODIControlService();
    await control.start();
    
    // 3. 데이터 서비스 (프로세스 3)
    const data = new RODIDataService({ dataDir: './test-data' });
    await data.start();
    
    // 4. 메시지 전달 테스트
    // 클라이언트 → 브로커 → 제어 서비스
    await broker.publish('rodi/control/robot/move', JSON.stringify({
        position: { x: 100, y: 150, z: 75 }
    }));
    
    // 5. 응답 확인
    // 제어 서비스 → 브로커 → 클라이언트
    const result = await broker.subscribe('rodi/control/robot/response');
    
    console.log('✅ 여러 프로세스 간 로봇 제어 메시지 전달 성공!');
    return true;
}
```

## 🔧 문제 해결

### 1. MQTT 포트 충돌
**증상**: `Error: listen EADDRINUSE :::1883`  
**해결**: 다른 포트 사용 또는 기존 MQTT 서비스 종료

### 2. 서비스 간 통신 실패
**증상**: 메시지 전달되지 않음  
**해결**: 
- 브로커 서비스 먼저 시작
- 토픽 이름 정확성 확인
- 네트워크 연결 상태 확인

### 3. 메시지 처리 지연
**증상**: 응답 시간 길어짐  
**해결**: 
- QoS 레벨 조정
- 메시지 크기 최적화
- 비동기 처리 확인

## 📊 서비스 모니터링

### 서비스 상태 확인
```javascript
// 각 서비스의 상태 조회
const brokerStatus = broker.getServiceStatus();
console.log('브로커 상태:', brokerStatus);
// { isRunning: true, uptime: 15000, messageCount: 45 }

const controlStatus = control.getServiceStatus();
console.log('제어 서비스 상태:', controlStatus);
// { isRunning: true, uptime: 12000, processedCommands: 8 }

const dataStatus = data.getServiceStatus();
console.log('데이터 서비스 상태:', dataStatus);
// { isRunning: true, uptime: 10000, savedPrograms: 3 }
```

### 메시지 통계
```javascript
// 메시지 처리 통계 확인
const stats = broker.getMessageStats();
console.log('메시지 통계:', {
    received: stats.received,
    processed: stats.processed,
    errors: stats.errors,
    averageResponseTime: stats.avgResponseTime
});
```

## 🎯 학습 성과

### 아키텍처 이해
✅ **마이크로서비스 아키텍처** 설계 및 구현  
✅ **MQTT 프로토콜** 기반 메시지 통신  
✅ **서비스 분리** 및 독립적 프로세스 관리  
✅ **프로세스 간 통신** (IPC) 구현  
✅ **분산 시스템** 설계 원칙 적용  

### 실무 역량
- **마이크로서비스 패턴**: 서비스 분해, 통신 패턴
- **메시지 큐 시스템**: MQTT, Pub/Sub 패턴
- **분산 아키텍처**: 장애 격리, 확장성
- **시스템 모니터링**: 상태 관리, 로깅

## 📈 다음 단계

6단계 완료 후 **7단계 Web UI + Plugin System**으로 진행:
- React 기반 웹 사용자 인터페이스
- GraphQL API 서버 구축  
- ASAR 기반 플러그인 시스템
- 브라우저에서 로봇 제어

## 🎉 성취 확인

✅ **6단계 완료 조건**: "여러 프로세스 간 로봇 제어 메시지 전달"  
✅ **MQTT 브로커**: 메시지 중개 서비스 구축  
✅ **제어 서비스**: 독립적인 로봇 제어 프로세스  
✅ **데이터 서비스**: 프로그램/변수 영속화 서비스  
✅ **서비스 간 통신**: MQTT 기반 안정적인 메시지 전달  
✅ **분산 아키텍처**: 확장 가능한 마이크로서비스 시스템  

---

**축하합니다! 🎊 RODI 6단계 Microservices Architecture를 성공적으로 완료했습니다!**

이제 여러 개의 독립적인 프로세스가 MQTT를 통해 협력하여 로봇을 제어하는 분산 시스템을 구축하셨습니다!