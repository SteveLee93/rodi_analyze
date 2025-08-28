# RODI 단계별 이해도 향상 가이드

## 📊 단계별 핵심 추적 포인트

### 1단계 → 2단계: "Native Addon 통합"
**추적할 변화점:**
- `package.json`: `"gypfile": true` 추가
- `binding.gyp` 파일 생성 (C++ 빌드 설정)
- `src/native/hello.cpp` 생성 (C++ 구현)
- `index.js`: `require('./build/Release/hello.node')` 추가

**이해 포인트:** JavaScript가 어떻게 C++ 함수를 호출하는가?

### 2단계 → 3단계: "Core Framework 도입"
**추적할 변화점:**
- `src/core-framework/` 디렉토리 생성
- `singleton_manager.js`: 전역 객체 관리
- `event_aggregator.js`: 이벤트 기반 통신
- `service_container.js`: 의존성 주입

**이해 포인트:** 모듈 간 결합도를 어떻게 낮추는가?

### 3단계 → 4단계: "Robot API 추상화"
**추적할 변화점:**
- `src/robot-api/clink_api.js`: JavaScript 래퍼
- Native Addon에 로봇 시뮬레이터 클래스 추가
- 데이터 검증 및 에러 핸들링 추가

**이해 포인트:** C++ 클래스를 JavaScript에서 어떻게 사용하는가?

### 4단계 → 5단계: "스크립트 실행 환경"
**추적할 변화점:**
- `src/script-interpreter/`: Esprima 기반 파서
- `builtin/robot_api.js`: 내장 API 제공
- 동적 스크립트 실행 엔진

**이해 포인트:** JavaScript로 JavaScript를 어떻게 해석/실행하는가?

### 5단계 → 6단계: "마이크로서비스 분산"
**추적할 변화점:**
- 다중 `package.json` (각 서비스별)
- MQTT 브로커 및 클라이언트 설정
- 서비스 간 메시지 프로토콜 정의

**이해 포인트:** 단일 프로세스를 여러 프로세스로 어떻게 분할하는가?

### 6단계 → 7단계: "웹 UI 통합"
**추적할 변화점:**
- GraphQL 스키마 정의 (`typeDefs`, `resolvers`)
- React Apollo Client 설정
- ASAR 플러그인 매니저 추가

**이해 포인트:** 서버-클라이언트 간 실시간 통신을 어떻게 구현하는가?

## 🔍 디버깅 체크리스트

### 각 단계에서 확인할 사항:

**1-2단계:** 
- [ ] `node-gyp rebuild` 성공적으로 완료
- [ ] `hello.node` 파일 생성 확인
- [ ] C++ 함수 호출 시 결과 값 정확성

**3-4단계:**
- [ ] Core Framework 전역 객체들(`$logger`, `TGOS_CODES`) 접근 가능
- [ ] 로봇 API 호출 시 예상 결과 반환
- [ ] 이벤트 발행/구독 정상 작동

**5-6단계:**
- [ ] 스크립트 파싱 및 실행 성공
- [ ] MQTT 메시지 송수신 확인
- [ ] 여러 프로세스 간 통신 성공

**7단계:**
- [ ] GraphQL playground에서 쿼리/뮤테이션 실행 성공
- [ ] 웹 브라우저에서 로봇 제어 버튼 작동
- [ ] 실시간 상태 업데이트 확인

## 💡 학습 팁

### 1. "역추적 학습법"
7단계에서 시작해서 1단계까지 역으로 추적:
- 웹 버튼 클릭 → GraphQL 뮤테이션 → 서비스 호출 → 로봇 API → Native Addon → C++ 함수

### 2. "데이터 흐름 추적"
사용자 입력이 최종 로봇 동작까지 어떻게 전달되는지 추적:
```
브라우저 입력 → React State → Apollo Client → GraphQL → Node.js Service → 
MQTT → Robot Control Service → Robot API → Native Addon → C++ Robot Class
```

### 3. "컴포넌트 의존성 매핑"
각 단계에서 추가되는 의존성과 그 이유:
- Esprima (5단계): JavaScript AST 파싱
- MQTT.js (6단계): 서비스 간 통신
- Apollo (7단계): GraphQL 클라이언트
- ASAR (7단계): 플러그인 패키징

### 4. "문제 해결 시나리오"
각 단계에서 발생할 수 있는 문제와 해결 방법:
- Native Addon 빌드 실패 → Mock 모드로 대체
- MQTT 연결 실패 → 연결 상태 확인 및 재시도
- GraphQL 타입 오류 → 스키마와 resolver 일치성 확인

## 🎯 실습 가이드

### 단계별 필수 실습:

**1-3단계:** Core 시스템 이해
```bash
cd 3단계-Core-Framework
npm test  # 모든 테스트 통과 확인
node examples/core-usage.js  # 사용 예제 실행
```

**4-5단계:** 로봇 제어 시스템 이해
```bash
cd 5단계-Script-Interpreter
node examples/script-execution.js  # 스크립트 실행 확인
```

**6-7단계:** 분산 시스템 이해
```bash
cd 7단계-Web-UI-Plugin
npm run dev:all  # 모든 서비스 동시 실행
# 브라우저에서 http://localhost:3000 접속 후 로봇 제어 테스트
```

이 가이드를 통해 각 단계의 핵심 개념과 구현 방식을 체계적으로 이해할 수 있습니다.