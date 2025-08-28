# RODI 개발 트러블슈팅 가이드

RODI 7단계 학습 프로젝트에서 발생할 수 있는 일반적인 문제들과 해결 방법을 정리한 가이드입니다.

## 🚨 긴급 상황별 빠른 해결책

| 문제 상황 | 빠른 해결책 |
|-----------|-------------|
| 2단계에서 "node-gyp rebuild" 실패 | [문제 1](#문제-1-node-gyp-rebuild-실패) 참조 |
| C++ 컴파일 오류 | [문제 3](#문제-3-c-컴파일-오류) 참조 |
| Python 버전 오류 | [문제 5](#문제-5-nodejs-버전-충돌) 참조 |
| 권한 거부 오류 | [문제 6](#문제-6-권한-문제) 참조 |
| 막혔을 때 | [비상 계획](#🆘-비상-계획) 참조 |

## 2단계 C++ Native Addon 일반적인 문제들

### 문제 1: "node-gyp rebuild" 실패

#### 오류 메시지: "gyp ERR! find Python"
```bash
해결방법:
1. Python 3.8-3.11 설치 확인
   python --version  # Python 3.8+ 출력 확인
   
2. Python 경로 수동 설정
   npm config set python "C:\Python3X\python.exe"
   
3. 환경변수 PATH에 Python 경로 추가
   제어판 → 시스템 → 고급 시스템 설정 → 환경 변수
```

#### 오류 메시지: "gyp ERR! find VS"
```bash
해결방법:
1. Visual Studio Community 2019/2022 설치 확인
   where msbuild  # 경로가 출력되는지 확인
   
2. "Desktop development with C++" 워크로드 확인
   Visual Studio Installer → 수정 → 워크로드 확인
   
3. 관리자 권한으로 명령 프롬프트 실행 후 재시도
   [Win + X] → "Windows PowerShell (관리자)"
```

#### 오류 메시지: "gyp ERR! configure error"
```bash
해결방법:
1. 캐시 정리
   npm cache clean --force
   
2. node_modules 삭제 후 재설치
   rmdir /s node_modules
   npm install
   
3. node-gyp 전역 재설치
   npm uninstall -g node-gyp
   npm install -g node-gyp
```

### 문제 2: binding.gyp 설정 오류

#### 오류 메시지: "gyp ERR! configure error"
```bash
해결방법:
1. binding.gyp 문법 확인 (유효한 JSON 형식인지)
   - 마지막 항목에 쉼표(,) 없어야 함
   - 모든 문자열은 따옴표로 감싸야 함
   
2. 파일 경로에 한글이나 공백 확인
   - 프로젝트 경로에서 한글, 공백 제거
   - 예: C:\RODI-Project\ (O), C:\내 문서\RODI\ (X)
   
3. 예제 binding.gyp 복사 후 단계별 수정
```

**올바른 binding.gyp 예제**:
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

### 문제 3: C++ 컴파일 오류

#### 오류 메시지: "fatal error C1083: Cannot open include file: 'napi.h'"
```bash
해결방법:
1. node-addon-api 패키지 설치
   npm install node-addon-api
   
2. package.json에 의존성 추가 확인
   "dependencies": {
     "node-addon-api": "^5.0.0"
   }
   
3. binding.gyp에 include_dirs 설정 확인
   "include_dirs": [
     "<!@(node -p \"require('node-addon-api').include\")"
   ]
```

#### 오류 메시지: "error C2039: 'Napi': is not a member of 'Napi'"
```bash
해결방법:
1. C++ 파일 상단에 올바른 include 확인
   #include <napi.h>
   
2. 네임스페이스 사용 확인 (선택사항)
   using namespace Napi;
   
3. 함수 선언 시 Napi:: 접두사 사용
   Napi::String Hello(const Napi::CallbackInfo& info)
```

## 4단계 Robot API 바인딩 문제들

### 문제 4: JavaScript ↔ C++ 데이터 변환

#### 오류 증상: 데이터가 제대로 전달되지 않음
```bash
해결방법:
1. Napi::Value 타입 변환 함수 정확히 사용
   // JavaScript → C++
   double x = info[0].As<Napi::Number>().DoubleValue();
   std::string s = info[0].As<Napi::String>().Utf8Value();
   
2. JavaScript 객체 → C++ 구조체 변환 시 null 체크
   if (info[0].IsObject()) {
       Napi::Object obj = info[0].As<Napi::Object>();
       // 변환 로직...
   }
   
3. C++ → JavaScript 반환 시 적절한 타입 사용
   return Napi::Number::New(env, result);
   return Napi::String::New(env, "success");
```

#### 메모리 관리 문제
```bash
해결방법:
1. RAII 패턴 사용 (스마트 포인터 활용)
   std::unique_ptr<Robot> robot = std::make_unique<Robot>();
   
2. JavaScript 객체 참조 시 Persistent 사용
   Napi::Persistent<Napi::Function> callback;
   
3. 메모리 해제 시점 확인
   - C++에서 할당한 메모리는 C++에서 해제
   - JavaScript GC가 관리하는 객체는 자동 해제
```

## 일반적인 개발 환경 문제

### 문제 5: Node.js 버전 충돌

#### 증상: 다른 프로젝트와 Node.js 버전 충돌
```bash
해결방법:
1. nvm-windows 설치
   다운로드: https://github.com/coreybutler/nvm-windows/releases
   
2. RODI 전용 Node.js 설치
   nvm install 14.4.0
   nvm use 14.4.0
   
3. 버전 확인
   node --version  # v14.4.0 출력 확인
   
4. 프로젝트별 .nvmrc 파일 생성 (선택사항)
   echo "14.4.0" > .nvmrc
   nvm use  # .nvmrc 파일 기반으로 자동 전환
```

### 문제 6: 권한 문제

#### 증상: "permission denied" 또는 "access denied"
```bash
해결방법:
1. 관리자 권한으로 명령 프롬프트 실행
   [Win + X] → "Windows PowerShell (관리자)"
   
2. 바이러스 백신 실시간 검사 일시 중지
   - Windows Defender → 바이러스 및 위협 방지 → 실시간 보호 끔
   
3. Windows Defender 제외 폴더 설정
   - 설정 → 업데이트 및 보안 → Windows 보안 → 바이러스 및 위협 방지
   - "바이러스 및 위협 방지 설정 관리" → 제외 → 폴더 추가
   - 프로젝트 폴더 추가
   
4. npm 캐시 권한 문제
   npm config get cache  # 캐시 위치 확인
   # 캐시 폴더의 권한 설정 확인
```

### 문제 7: 한글 경로 문제

#### 증상: 파일 경로에 한글이 있을 때 컴파일 실패
```bash
해결방법:
1. 프로젝트를 영문 경로로 이동
   나쁜 예: C:\내 문서\RODI 프로젝트\
   좋은 예: C:\RODI-Project\
   
2. 사용자 이름이 한글인 경우
   - 새로운 영문 사용자 계정 생성 또는
   - C:\Dev\ 같은 루트 디렉토리에 프로젝트 생성
   
3. npm 글로벌 경로 변경
   npm config set prefix "C:\npm-global"
   # 환경변수 PATH에 C:\npm-global 추가
```

## 🆘 비상 계획

### 2단계에서 막힐 경우

#### 1. Mock 대체 전략
```javascript
// C++ 대신 JavaScript로 가상 함수 구현
// src/native/hello_mock.js
module.exports = {
    hello: function() {
        return "Hello from JavaScript Mock!";
    }
};
```

#### 2. 환경 재설정
```bash
# 개발 도구 완전 삭제 후 재설치
1. Visual Studio 완전 제거
2. Node.js 완전 제거 (AppData 폴더까지)
3. Python 완전 제거
4. 재부팅 후 순서대로 재설치
```

#### 3. Docker 활용 (고급)
```dockerfile
# 미리 설정된 개발 환경 컨테이너 사용
FROM node:14.4.0-windowsservercore
# 필요한 도구들 사전 설치된 이미지
```

#### 4. 스킵 후 복귀
```
1. 2단계를 일시적으로 건너뛰고 3단계 진행
2. 3-7단계를 JavaScript Mock으로 완주
3. 전체 구조 이해 후 2단계로 돌아와서 재도전
```

### 4단계에서 막힐 경우

#### 간단한 구조체부터 시작
```cpp
// 복잡한 클래스 대신 간단한 구조체로 시작
struct Point {
    double x, y;
};

// 나중에 점진적으로 복잡도 증가
class Robot {
    // ...
};
```

## 🔧 디버깅 도구 활용

### Visual Studio Mixed Mode Debugging
```bash
1. Debug 모드로 컴파일
   node-gyp rebuild --debug
   
2. Visual Studio에서 Attach to Process
   - Debug → Attach to Process
   - "Show processes from all users" 체크
   - node.exe 선택
   - Attach type: "Native + JavaScript" 선택
   
3. C++ 파일에 브레이크포인트 설정
   - .cpp 파일에서 직접 디버깅 가능
   - JavaScript ↔ C++ 호출 추적
```

### 로그 출력으로 디버깅
```cpp
// C++에서 디버그 출력
#include <iostream>
std::cout << "Debug: value = " << value << std::endl;
```

```javascript
// JavaScript에서 디버그 출력
console.log('Debug:', addon.hello());
console.log('Type:', typeof result);
```

## 📞 도움 요청하기

### 커뮤니티 지원
- **Stack Overflow**: "node-gyp", "n-api" 태그로 질문
- **GitHub Issues**: node-addon-examples 저장소에서 유사 문제 검색
- **Node.js 한국 커뮤니티**: Facebook 그룹에서 질문

### 질문 시 포함할 정보
```
1. 운영체제: Windows 10/11
2. Node.js 버전: node --version 결과
3. npm 버전: npm --version 결과
4. Python 버전: python --version 결과
5. Visual Studio 버전
6. 정확한 오류 메시지 (전체 스택 트레이스)
7. 시도해본 해결 방법들
```

---

💡 **추가 참고 문서**
- [CLAUDE.md](CLAUDE.md): 전체 RODI 프로젝트 개요
- [SETUP-GUIDE.md](SETUP-GUIDE.md): 개발 환경 설정 가이드
- [LEARNING-GUIDE.md](LEARNING-GUIDE.md): 7단계 학습 가이드