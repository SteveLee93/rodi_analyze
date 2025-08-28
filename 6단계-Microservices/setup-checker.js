// setup-checker.js - RODI 3단계 환경 설정 자동 검증 (2단계 기반 + Core Framework 체크)
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🔍 RODI 3단계 Core Framework 환경 설정 검증 중...\n');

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
        critical: false,  // 3단계에서는 Native Addon이 선택사항
        help: 'Python 3.8-3.11을 설치하고 PATH에 추가하세요. (Native Addon용)'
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
        critical: false,  // 3단계에서는 Native Addon이 선택사항
        help: 'Visual Studio 2019/2022 Community를 "Desktop development with C++" 워크로드와 함께 설치하세요. (Native Addon용)'
    },
    { 
        name: 'node-gyp', 
        cmd: 'node-gyp --version', 
        expect: 'v9',
        critical: false,  // 3단계에서는 Native Addon이 선택사항
        help: 'npm install -g node-gyp 명령어로 설치하세요. (Native Addon용)'
    }
];

// 추가 환경 검사 (3단계에서 확장)
const additionalChecks = [
    {
        name: 'winston (로깅 라이브러리)',
        check: () => {
            try {
                require('winston');
                return { success: true, result: '설치됨' };
            } catch (error) {
                return { success: false, result: '미설치', help: 'npm install winston 실행' };
            }
        },
        critical: true
    },
    {
        name: 'lodash (유틸리티 라이브러리)', 
        check: () => {
            try {
                require('lodash');
                return { success: true, result: '설치됨' };
            } catch (error) {
                return { success: false, result: '미설치', help: 'npm install lodash 실행' };
            }
        },
        critical: true
    },
    {
        name: 'eventemitter3 (이벤트 라이브러리)',
        check: () => {
            try {
                require('eventemitter3');
                return { success: true, result: '설치됨' };
            } catch (error) {
                return { success: false, result: '미설치', help: 'npm install eventemitter3 실행' };
            }
        },
        critical: true
    },
    {
        name: 'node-addon-api 패키지 (Native Addon용)',
        check: () => {
            try {
                require('node-addon-api');
                return { success: true, result: '설치됨' };
            } catch (error) {
                return { success: false, result: '미설치', help: 'npm install node-addon-api 실행 (Native Addon용, 선택사항)' };
            }
        },
        critical: false  // 3단계에서는 선택사항
    },
    {
        name: '관리자 권한 (Native Addon용)',
        check: () => {
            try {
                // Windows에서 관리자 권한 확인 (간접적)
                const testPath = path.join(process.env.WINDIR || 'C:\\Windows', 'temp', 'rodi-test');
                fs.writeFileSync(testPath, 'test');
                fs.unlinkSync(testPath);
                return { success: true, result: '확인됨' };
            } catch (error) {
                return { success: false, result: '권한 부족', help: 'PowerShell을 관리자 권한으로 실행하세요 (Native Addon 빌드용, 선택사항)' };
            }
        },
        critical: false  // 3단계에서는 선택사항
    }
];

let allPassed = true;
let criticalIssues = [];
let warnings = [];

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
            } else {
                warnings.push(check);
            }
            allPassed = false;
        }
    } catch (error) {
        console.log(`❌ ${check.name}: 설치되지 않음`);
        if (check.critical) {
            criticalIssues.push(check);
        } else {
            warnings.push(check);
        }
        allPassed = false;
    }
});

console.log('\\n=== Core Framework 의존성 검증 ===');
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
        } else {
            warnings.push({ name: check.name, help: result.help });
        }
        if (check.critical) allPassed = false;
    }
});

console.log('\\n=== 프로젝트 구조 검증 ===');
const requiredFiles = [
    'package.json',
    'src/common/core-framework/index.js',
    'src/common/core-framework/modules/eventAggregator.js',
    'src/common/core-framework/modules/serviceContainer.js',
    'src/common/core-framework/lib/logger.js'
];

const optionalFiles = [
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

console.log('\\n--- 선택적 파일들 (Native Addon) ---');
optionalFiles.forEach(file => {
    if (fs.existsSync(file)) {
        console.log(`✅ ${file}: 존재함 (Native Addon 지원)`);
    } else {
        console.log(`⚠️ ${file}: 파일이 없음 (Native Addon은 Mock으로 동작)`);
    }
});

console.log('\\n=======================================');

if (allPassed) {
    console.log('🎉 Core Framework 환경 설정이 완료되었습니다!');
    console.log('');
    console.log('다음 명령어로 Core Framework를 실행해보세요:');
    console.log('   npm run example');
    console.log('');
    console.log('선택적으로 Native Addon을 빌드할 수 있습니다:');
    console.log('   npm run build-native');
} else {
    console.log('⚠️ Core Framework 실행을 위해 다음 사항들을 해결해야 합니다:');
    
    if (criticalIssues.length > 0) {
        console.log('\\n🚨 중요한 문제들:');
        criticalIssues.forEach((issue, index) => {
            console.log(`   ${index + 1}. ${issue.name}`);
            if (issue.help) {
                console.log(`      → ${issue.help}`);
            }
        });
    }
    
    if (warnings.length > 0) {
        console.log('\\n⚠️ 경고 (선택사항):');
        warnings.forEach((warning, index) => {
            console.log(`   ${index + 1}. ${warning.name}`);
            if (warning.help) {
                console.log(`      → ${warning.help}`);
            }
        });
        console.log('\\n💡 경고 항목들은 Core Framework 실행에는 영향을 주지 않습니다.');
        console.log('   Native Addon을 사용하려면 해결해주세요.');
    }
}

console.log('\\n📖 자세한 해결 방법은 다음 문서를 참조하세요:');
console.log('   - SETUP-GUIDE.md: 개발 환경 설정');
console.log('   - TROUBLESHOOTING.md: 문제 해결 가이드');
console.log('\\n💡 3단계 특징:');
console.log('   - Core Framework는 Native Addon 없이도 동작합니다');
console.log('   - 이벤트 시스템과 서비스 컨테이너가 핵심 기능입니다');
console.log('   - 상대적으로 안전한 구간입니다');

console.log('=======================================\\n');