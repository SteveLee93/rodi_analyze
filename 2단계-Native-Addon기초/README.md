# 2단계: C++ Native Addon 기초

**학습 목표**: C++ Native Addon 첫 성공 및 JavaScript ↔ C++ 바인딩 이해

**완료 조건**: `console.log(addon.hello())` → "Hello from C++" 출력

**위험도**: **높음** ⚠️⚠️ (고위험 구간!)

## 🚨 시작하기 전 필수 사항

### 1. 환경 검증 (필수!)
```bash
cd 2단계-Native-Addon기초
node setup-checker.js
```

**모든 항목이 ✅ 표시되어야 합니다!**

### 2. 고위험 구간 주의사항
- **충분한 시간 확보**: 최소 2-3시간
- **인터넷 연결 필수**: Visual Studio 컴포넌트 다운로드 가능성
- **관리자 권한 필수**: PowerShell을 관리자 권한으로 실행
- **바이러스 백신 일시 중지**: 컴파일 중 오탐 방지

## 🎯 이번 단계에서 배울 것

1. **N-API 기반 C++ Native Addon**
2. **binding.gyp 빌드 설정**
3. **JavaScript ↔ C++ 데이터 교환**
4. **메모리 관리 기초**

## 📂 프로젝트 구조

```
2단계-Native-Addon기초/
├── (1단계 모든 내용 복사됨)
├── src/
│   └── native/                # 새로 추가된 C++ 영역
│       ├── binding.gyp        # 빌드 설정 (중요!)
│       ├── hello.cpp          # C++ 소스코드
│       ├── hello.h            # C++ 헤더
│       └── hello.js           # JavaScript 래퍼
├── examples/
│   └── native-basic.js        # Native Addon 예제
├── setup-checker.js           # 환경 검증 스크립트
└── README.md                  # 이 파일
```

## 🚀 단계별 진행

### 1단계: 환경 검증
```bash
npm install                    # 의존성 설치
node setup-checker.js         # 환경 검증 (필수!)
```

### 2단계: C++ 코드 빌드
```bash
npm run build-native          # 또는 cd src/native && node-gyp rebuild
```

**예상 출력** (성공 시):
```
gyp info it worked if it ends with ok
gyp info using node-gyp@9.x.x
gyp info using node@14.4.0 | win32 | x64
...
gyp info ok
```

### 3단계: 예제 실행
```bash
npm run example
```

**예상 출력**:
```
🚀 RODI 2단계 Native Addon 예제 시작
✅ Native Addon 로드 성공
Hello from C++!
Current Node.js version from C++: 14.4.0
Addition result: 42 + 58 = 100
✅ 2단계 완료 조건 달성!
```

## 📚 핵심 개념 학습

### 1. binding.gyp 파일
```json
{
  "targets": [{
    "target_name": "hello",
    "cflags!": [ "-fno-exceptions" ],
    "cflags_cc!": [ "-fno-exceptions" ],
    "sources": [ "hello.cpp" ],
    "include_dirs": [
      "<!@(node -p \"require('node-addon-api').include\")"
    ],
    "libraries": [],
    "dependencies": [
      "<!(node -p \"require('node-addon-api').gyp\")"
    ],
    "defines": [ "NAPI_DISABLE_CPP_EXCEPTIONS" ]
  }]
}
```

### 2. C++ → JavaScript 함수 노출
```cpp
Napi::Object Init(Napi::Env env, Napi::Object exports) {
    exports.Set(Napi::String::New(env, "hello"), 
                Napi::Function::New(env, Hello));
    return exports;
}

NODE_API_MODULE(hello, Init)
```

### 3. JavaScript에서 Native Addon 사용
```javascript
const addon = require('./src/native/build/Release/hello.node');
console.log(addon.hello()); // "Hello from C++"
```

## ⚠️ 일반적인 문제와 해결책

### 문제 1: "gyp ERR! find Python"
```bash
# 해결책:
python --version          # Python 3.8-3.11 확인
npm config set python "C:\Python3X\python.exe"
```

### 문제 2: "gyp ERR! find VS"
```bash
# 해결책:
where msbuild            # MSBuild 경로 확인
# Visual Studio Desktop Development with C++ 워크로드 설치
```

### 문제 3: "Cannot open include file: 'napi.h'"
```bash
# 해결책:
npm install node-addon-api  # 재설치
node-gyp clean && node-gyp rebuild
```

## 🆘 비상 계획

### 2단계에서 막힐 경우
1. **Mock 대체 사용**:
   ```javascript
   // src/native/hello_mock.js
   module.exports = {
       hello: () => "Hello from JavaScript Mock!",
       add: (a, b) => a + b
   };
   ```

2. **환경 재설정**:
   - Visual Studio 완전 재설치
   - Node.js 완전 재설치
   - 재부팅 후 재시도

3. **스킵 후 복귀**:
   - 3-7단계를 Mock으로 진행
   - 전체 구조 이해 후 2단계 재도전

## ✅ 완료 조건 확인

다음 명령어들이 모두 성공해야 2단계 완료:

```bash
npm run build-native       # 빌드 성공
npm run example           # "Hello from C++" 출력
npm test                  # 모든 테스트 통과
```

## 🔧 디버깅 도구

### Visual Studio Mixed Mode Debugging
```bash
# Debug 모드 빌드
node-gyp rebuild --debug

# Visual Studio에서 Attach to Process
# Debug → Attach to Process → node.exe
# Attach type: "Native + JavaScript"
```

### 로그 기반 디버깅
```cpp
// C++에서
#include <iostream>
std::cout << "Debug: value = " << value << std::endl;
```

## 📖 다음 단계

2단계가 완료되면 **3단계-Core-Framework**로 진행하세요.
✅ 3단계부터는 상대적으로 안전한 구간입니다.

---

💡 **중요 참고 문서**
- [SETUP-GUIDE.md](../SETUP-GUIDE.md): 개발 환경 설정
- [TROUBLESHOOTING.md](../TROUBLESHOOTING.md): 문제 해결 (2단계 전용 섹션)
- [N-API 문서](https://nodejs.org/api/n-api.html): 공식 문서