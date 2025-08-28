// setup-checker.js - RODI 2단계 환경 설정 자동 검증
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🔍 RODI 2단계 Native Addon 환경 설정 검증 중...\n');

const checks = [
    { 
        name: 'Node.js', 
        cmd: 'node --version', 
        expect: 'v14.4.0',
        critical: true,
        help: 'Node.js 14.4.0을 설치하세요. 다른 버전은 호환성 문제가 있을 수 있습니다.'
    },
    { 
        name: 'npm', 
        cmd: 'npm --version', 
        expect: '6.14.',
        critical: true,
        help: 'Node.js 14.4.0과 함께 설치된 npm을 사용하세요.'
    },
    { 
        name: 'Python', 
        cmd: 'python --version', 
        expect: 'Python 3.',
        critical: true,
        help: 'Python 3.8-3.11을 설치하고 PATH에 추가하세요. (3.12는 호환성 문제)'
    },
    { 
        name: 'Git', 
        cmd: 'git --version', 
        expect: 'git version',
        critical: false,
        help: 'Git for Windows를 설치하세요.'
    },
    { 
        name: 'MSBuild (Visual Studio)', 
        cmd: 'where msbuild', 
        expect: 'MSBuild.exe',
        critical: true,
        help: 'Visual Studio 2019/2022 Community를 "Desktop development with C++" 워크로드와 함께 설치하세요.'
    },
    { 
        name: 'node-gyp', 
        cmd: 'node-gyp --version', 
        expect: 'v9',
        critical: true,
        help: 'npm install -g node-gyp 명령어로 설치하세요.'
    }
];

// 추가 환경 검사
const additionalChecks = [
    {
        name: 'node-addon-api 패키지',
        check: () => {
            try {
                require('node-addon-api');
                return { success: true, result: '설치됨' };
            } catch (error) {
                return { success: false, result: '미설치', help: 'npm install node-addon-api 실행' };
            }
        },
        critical: true
    },
    {
        name: '관리자 권한',
        check: () => {
            try {
                // Windows에서 관리자 권한 확인 (간접적)
                const testPath = path.join(process.env.WINDIR || 'C:\\Windows', 'temp', 'rodi-test');
                fs.writeFileSync(testPath, 'test');
                fs.unlinkSync(testPath);
                return { success: true, result: '확인됨' };
            } catch (error) {
                return { success: false, result: '권한 부족', help: 'PowerShell을 관리자 권한으로 실행하세요' };
            }
        },
        critical: true
    },
    {
        name: '바이러스 백신 상태',
        check: () => {
            // 실제로는 확인하기 어려우므로 경고 메시지만
            return { 
                success: true, 
                result: '확인 필요',
                help: '컴파일 중 오탐을 방지하기 위해 바이러스 백신을 일시 중지하거나 프로젝트 폴더를 제외 목록에 추가하세요'
            };
        },
        critical: false
    }
];

let allPassed = true;
let criticalIssues = [];

console.log('=== 기본 도구 검증 ===');
checks.forEach(check => {
    try {
        const result = execSync(check.cmd, {encoding: 'utf8', timeout: 5000}).trim();
        if (result.includes(check.expect)) {
            console.log(`✅ ${check.name}: ${result.split('\\n')[0]}`);
        } else {
            console.log(`❌ ${check.name}: 버전 불일치 - ${result.split('\\n')[0]}`);
            if (check.critical) {
                criticalIssues.push(check);
            }
            allPassed = false;
        }
    } catch (error) {
        console.log(`❌ ${check.name}: 설치되지 않음`);
        if (check.critical) {
            criticalIssues.push(check);
        }
        allPassed = false;
    }
});

console.log('\\n=== 추가 환경 검증 ===');
additionalChecks.forEach(check => {
    const result = check.check();
    if (result.success) {
        console.log(`✅ ${check.name}: ${result.result}`);
        if (result.help) {
            console.log(`   💡 참고: ${result.help}`);
        }
    } else {
        console.log(`❌ ${check.name}: ${result.result}`);
        if (result.help) {
            console.log(`   🔧 해결책: ${result.help}`);
        }
        if (check.critical) {
            criticalIssues.push({ name: check.name, help: result.help });
        }
        allPassed = false;
    }
});

console.log('\\n=== 프로젝트 구조 검증 ===');
const requiredFiles = [
    'package.json',
    'src/native/binding.gyp',
    'src/native/hello.cpp',
    'src/native/hello.h'
];

requiredFiles.forEach(file => {
    if (fs.existsSync(file)) {
        console.log(`✅ ${file}: 존재함`);
    } else {
        console.log(`❌ ${file}: 파일이 없음`);
        allPassed = false;
    }
});

console.log('\\n=======================================');

if (allPassed) {
    console.log('🎉 모든 환경 설정이 완료되었습니다!');
    console.log('');
    console.log('다음 명령어로 Native Addon을 빌드해보세요:');
    console.log('   npm run build-native');
    console.log('');
    console.log('빌드 성공 후 예제를 실행하세요:');
    console.log('   npm run example');
} else {
    console.log('⚠️  Native Addon 빌드를 위해 다음 사항들을 해결해야 합니다:');
    
    if (criticalIssues.length > 0) {
        console.log('\\n🚨 중요한 문제들:');
        criticalIssues.forEach((issue, index) => {
            console.log(`   ${index + 1}. ${issue.name}`);
            if (issue.help) {
                console.log(`      → ${issue.help}`);
            }
        });
    }
    
    console.log('\\n📖 자세한 해결 방법은 다음 문서를 참조하세요:');
    console.log('   - SETUP-GUIDE.md: 개발 환경 설정');
    console.log('   - TROUBLESHOOTING.md: 2단계 전용 문제 해결');
    
    console.log('\\n🆘 비상 계획:');
    console.log('   2단계에서 막힐 경우 JavaScript Mock을 사용하여');
    console.log('   3-7단계를 먼저 진행한 후 다시 도전할 수 있습니다.');
}

console.log('=======================================\\n');