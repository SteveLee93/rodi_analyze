# RODI 7단계 학습 가이드

새로운 RODI 개발자를 위한 단계별 학습 프로젝트입니다. C++ Native Addon을 포함한 완전한 RODI 아키텍처를 점진적으로 구현하며 학습할 수 있습니다.

## 🎯 7단계 학습 로드맵

**총 학습 기간: 약 5주 (25일)**

| 단계 | 학습 목표 | 구현 시간 | 학습 시간 | 난이도 |
|------|-----------|-----------|-----------|--------|
| **1단계** | Node.js 기초 구조 | 0.5일 | 1-2일 | ⭐ |
| **2단계** | C++ Native Addon 기초 | 1일 | 2-3일 | ⭐⭐ |
| **3단계** | Core Framework + 이벤트 | 1일 | 2-3일 | ⭐⭐ |
| **4단계** | Robot API Wrapper 구현 | 2일 | 3-4일 | ⭐⭐⭐ |
| **5단계** | 스크립트 인터프리터 | 1.5일 | 3-4일 | ⭐⭐⭐ |
| **6단계** | 마이크로서비스 아키텍처 | 1.5일 | 3-4일 | ⭐⭐⭐ |
| **7단계** | 웹 UI + 플러그인 시스템 | 2일 | 4-5일 | ⭐⭐⭐⭐ |

## 📂 각 단계별 성취 목표 및 완료 조건

| 단계 | 핵심 성취 목표 | 완료 조건 (검증 방법) | ⚠️ 위험도 |
|------|----------------|----------------------|----------|
| **1단계** | Node.js 프로젝트 기초 구조 | `npm run example` 실행 시 로그 정상 출력 | 낮음 ⭐ |
| **2단계** | C++ Native Addon 첫 성공 | `console.log(addon.hello())` → "Hello from C++" 출력 | **높음** ⚠️⚠️ |
| **3단계** | Core Framework 이벤트 시스템 | 이벤트 발행/구독으로 메시지 전달 확인 | 중간 ⭐⭐ |
| **4단계** | Robot API C++ 바인딩 | 가상 로봇 이동 API 호출 및 응답 확인 | **높음** ⚠️⚠️ |
| **5단계** | 스크립트 → 로봇 제어 | JavaScript 스크립트로 C++ 로봇 API 호출 | 중간 ⭐⭐⭐ |
| **6단계** | 마이크로서비스 통신 | 여러 프로세스 간 로봇 제어 메시지 전달 | 중간 ⭐⭐⭐ |
| **7단계** | 웹 UI 통합 시스템 | 브라우저에서 버튼 클릭 → C++ 로봇 제어 | 높음 ⭐⭐⭐⭐ |

## 🚨 고위험 구간 및 대응책

### **2단계: C++ Native Addon 첫 도전** ⚠️⚠️
```
위험 요인:
- C++ 컴파일 환경 문제
- node-gyp 설정 오류  
- Python 버전 충돌
- Visual Studio 설정 누락

대응책:
✅ 환경 설정 자동 검증 스크립트 실행 (필수!)
✅ 가장 간단한 "Hello World" 함수만 구현
✅ 단계별 상세 가이드 (스크린샷 포함)
✅ 일반적인 오류와 해결법 문서화

비상 계획: 2단계에서 막힐 경우 JavaScript Mock으로 대체 후 4단계에서 재도전
```

### **4단계: 복잡한 C++ 클래스 바인딩** ⚠️⚠️
```
위험 요인:
- C++ 클래스를 JavaScript로 래핑하는 복잡성
- 메모리 관리 문제
- 데이터 타입 변환 이슈

대응책:
✅ 간단한 구조체부터 시작해서 점진적 증가
✅ 메모리 관리 주의사항 명시적 설명
✅ N-API 패턴 예제 충분히 제공
✅ 일반적인 크래시 패턴과 디버깅 방법
```

## 📂 각 단계별 폴더 구조 미리보기

```
rodi-learning-project/
├── 1단계-Node.js기초/           ✅ 안전 구간
│   ├── package.json
│   ├── index.js
│   ├── src/config.js
│   ├── src/utils.js
│   └── README.md
├── 2단계-Native-Addon기초/       ⚠️ 고위험 구간!
│   ├── (1단계 내용 + 아래 추가)
│   ├── src/native/
│   │   ├── binding.gyp          # 빌드 설정 파일
│   │   ├── hello.cpp            # 간단한 C++ 함수
│   │   └── hello.js             # JavaScript 래퍼
│   ├── setup-checker.js         # 환경 검증 스크립트
│   └── examples/native-basic.js
├── 3단계-Core-Framework/         ✅ 상대적 안전
│   ├── (2단계 내용 + 아래 추가)
│   ├── src/common/core-framework/
│   │   ├── index.js
│   │   ├── modules/eventAggregator.js
│   │   └── lib/logger.js
│   └── examples/event-demo.js
├── 4단계-Robot-API/              ⚠️ 고위험 구간!
│   ├── (3단계 내용 + 아래 추가)
│   ├── src/native/robot_simulator.cpp  # 복잡한 C++ 클래스
│   ├── src/robot-api/clink_api.js      # JavaScript 래퍼
│   └── examples/robot-control.js
├── 5단계-Script-Interpreter/     ✅ 상대적 안전
├── 6단계-Microservices/          ✅ 상대적 안전  
└── 7단계-Web-UI-Plugin/          ⚠️ 통합 복잡도
```

## 🚀 학습 시작하기

### 사전 준비
1. **환경 설정**: [SETUP-GUIDE.md](SETUP-GUIDE.md) 따라서 개발 환경 완전 설정
2. **환경 검증**: `setup-checker.js` 스크립트 실행 → 모든 항목 ✅ 확인
3. **학습 마음가짐**: C++ Native Addon은 도전적이지만 차근차근 진행하면 성공!

### 학습 진행 방법
1. **각 단계별 README 정독**: 단계별 목표와 구현 방법 이해
2. **예제 코드 실행**: 완료 조건 달성까지 반복 테스트
3. **문제 발생 시**: [TROUBLESHOOTING.md](TROUBLESHOOTING.md) 참조
4. **다음 단계로**: 완료 조건 만족하면 다음 단계 진행

### 성공 팁
- **2단계와 4단계는 고위험 구간**: 충분한 시간 확보하고 신중하게 진행
- **막힐 때는 비상 계획 활용**: Mock 대체 → 나중에 재도전
- **커뮤니티 활용**: Stack Overflow, GitHub Issues에서 도움 요청

## 📖 단계별 상세 가이드

각 단계별 폴더에는 다음 파일들이 포함됩니다:

- **README.md**: 해당 단계의 상세 학습 가이드
- **package.json**: 필요한 의존성과 실행 스크립트
- **examples/**: 실행 가능한 예제 코드들
- **src/**: 단계별 구현해야 할 소스 코드

**1단계부터 차근차근 시작해보세요!** 🎯

---

💡 **참고 문서**
- [CLAUDE.md](CLAUDE.md): 전체 RODI 프로젝트 개요
- [SETUP-GUIDE.md](SETUP-GUIDE.md): 개발 환경 설정 가이드  
- [TROUBLESHOOTING.md](TROUBLESHOOTING.md): 문제 해결 가이드