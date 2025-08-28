# RODI 개발 환경 설정 가이드

RODI 7단계 학습 프로젝트를 위한 완전한 개발 환경 설정 가이드입니다.

## 🛠️ 개발 환경 설정 (중요! ⚠️)

**주의**: C++ Native Addon 개발을 위해 복잡한 환경 설정이 필요합니다. 시간을 충분히 확보하고 단계별로 진행하세요.

## Windows 환경 필수 도구 (상세)

### **1. Visual Studio 2019/2022 Community (무료)**
```bash
다운로드: https://visualstudio.microsoft.com/ko/vs/community/
설치 옵션:
✅ "Desktop development with C++" 워크로드
✅ MSVC v142/v143 컴파일러 도구 세트  
✅ Windows 10/11 SDK (최신)
✅ CMake tools for Visual Studio
✅ Git for Windows (통합)

⚠️ 주의: 약 3-4GB 용량, 설치 시간 30-60분
```

### **2. Python 3.x (node-gyp 필수 의존성)**
```bash
다운로드: https://www.python.org/downloads/
권장 버전: Python 3.8-3.11 (3.12는 호환성 이슈 있음)
설치 옵션:
✅ "Add Python to PATH" 체크
✅ "Install launcher for all users" 체크
```

### **3. Node.js 14.4.0 (정확한 버전 중요!)**
```bash
다운로드: https://nodejs.org/download/release/v14.4.0/
파일: node-v14.4.0-x64.msi (Windows용)
⚠️ 주의: 다른 버전 사용 시 호환성 문제 발생 가능
```

### **4. Git for Windows**
```bash
다운로드: https://git-scm.com/download/win
기본 설정으로 설치 가능
```

## 🔍 환경 설정 상세 검증 (필수!)

### 1단계: 기본 도구 버전 확인
```bash
node --version          # 출력: v14.4.0
npm --version           # 출력: 6.14.5
python --version        # 출력: Python 3.8+ (3.12 제외)
git --version           # 출력: git version 2.x
```

### 2단계: C++ 빌드 도구 확인
```bash
where msbuild          # MSBuild.exe 경로가 출력되어야 함
cl                     # MSVC 컴파일러 정보 출력
```

### 3단계: node-gyp 설치 및 테스트
```bash
npm install -g node-gyp
node-gyp --version     # 출력: v9.x.x
```

### 4단계: 빌드 환경 테스트
```bash
node-gyp configure     # 설정 파일 생성 테스트
```

## 🚨 환경 설정 자동 검증 스크립트

다음 스크립트를 `setup-checker.js` 파일로 저장하고 실행하세요:

```javascript
// setup-checker.js - 환경 설정 자동 검증
const { execSync } = require('child_process');
const fs = require('fs');

console.log('🔍 RODI 학습 환경 설정 검증 중...\n');

const checks = [
    { name: 'Node.js', cmd: 'node --version', expect: 'v14.4.0' },
    { name: 'npm', cmd: 'npm --version', expect: '6.14.5' },
    { name: 'Python', cmd: 'python --version', expect: 'Python 3.' },
    { name: 'Git', cmd: 'git --version', expect: 'git version' },
    { name: 'MSBuild', cmd: 'where msbuild', expect: 'MSBuild.exe' },
    { name: 'node-gyp', cmd: 'node-gyp --version', expect: 'v9' }
];

let allPassed = true;
checks.forEach(check => {
    try {
        const result = execSync(check.cmd, {encoding: 'utf8'}).trim();
        if (result.includes(check.expect)) {
            console.log(`✅ ${check.name}: ${result}`);
        } else {
            console.log(`❌ ${check.name}: 버전 불일치 - ${result}`);
            allPassed = false;
        }
    } catch (error) {
        console.log(`❌ ${check.name}: 설치되지 않음`);
        allPassed = false;
    }
});

if (allPassed) {
    console.log('\n🎉 모든 환경 설정이 완료되었습니다!');
    console.log('이제 RODI 7단계 학습을 시작할 수 있습니다.');
} else {
    console.log('\n⚠️  일부 환경 설정이 필요합니다.');
    console.log('위의 ❌ 항목들을 먼저 설치/수정해 주세요.');
}
```

**실행 방법**:
```bash
node setup-checker.js
```

## 💡 추가 설정 팁

### Node.js 버전 관리 (권장)
다른 프로젝트와 Node.js 버전 충돌을 방지하려면:

```bash
# nvm-windows 설치
다운로드: https://github.com/coreybutler/nvm-windows

# RODI 전용 Node.js 버전 설치 및 사용
nvm install 14.4.0
nvm use 14.4.0
```

### Visual Studio 설정 확인
Visual Studio Installer에서 다음 항목들이 설치되어 있는지 확인:

- ✅ C++ CMake tools for Windows
- ✅ C++ core features  
- ✅ MSVC v142/v143 compiler toolset
- ✅ Windows 10/11 SDK

### 권한 설정
개발 과정에서 권한 문제를 방지하려면:

1. **관리자 권한으로 명령 프롬프트 실행** (권장)
2. **Windows Defender 제외 폴더 설정**: 프로젝트 폴더를 실시간 검사에서 제외
3. **바이러스 백신 일시 중지**: Native Addon 컴파일 시

## ✅ 설정 완료 확인

모든 설정이 완료되면:

1. `setup-checker.js` 실행 → 모든 항목 ✅ 
2. [LEARNING-GUIDE.md](LEARNING-GUIDE.md) 참조하여 1단계 시작
3. 문제 발생 시 [TROUBLESHOOTING.md](TROUBLESHOOTING.md) 참조

**환경 설정이 완료되면 RODI 7단계 학습을 시작할 준비가 되었습니다!** 🚀