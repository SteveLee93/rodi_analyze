// test/test-basic.js - RODI 1단계 기본 테스트

console.log('🧪 RODI 1단계 테스트 시작\n');

const config = require('../src/config');
const utils = require('../src/utils');

// 간단한 테스트 프레임워크
class SimpleTest {
    constructor() {
        this.tests = [];
        this.passed = 0;
        this.failed = 0;
    }
    
    test(name, fn) {
        this.tests.push({ name, fn });
    }
    
    async run() {
        console.log(`실행할 테스트: ${this.tests.length}개\n`);
        
        for (const { name, fn } of this.tests) {
            try {
                await fn();
                console.log(`✅ ${name}`);
                this.passed++;
            } catch (error) {
                console.log(`❌ ${name}: ${error.message}`);
                this.failed++;
            }
        }
        
        console.log(`\n📊 테스트 결과:`);
        console.log(`   통과: ${this.passed}`);
        console.log(`   실패: ${this.failed}`);
        console.log(`   총합: ${this.tests.length}`);
        
        if (this.failed === 0) {
            console.log('\n🎉 모든 테스트 통과!');
        } else {
            console.log('\n⚠️  일부 테스트 실패');
            process.exit(1);
        }
    }
    
    assert(condition, message) {
        if (!condition) {
            throw new Error(message || '조건이 false입니다');
        }
    }
    
    assertEquals(actual, expected, message) {
        if (actual !== expected) {
            throw new Error(message || `예상: ${expected}, 실제: ${actual}`);
        }
    }
}

// 테스트 실행
async function runTests() {
    const test = new SimpleTest();
    
    // 설정 테스트
    test.test('config.js - 기본 설정 로드', () => {
        test.assert(config.appName, 'appName이 설정되어 있어야 함');
        test.assert(config.version, 'version이 설정되어 있어야 함');
        test.assert(config.logLevel, 'logLevel이 설정되어 있어야 함');
    });
    
    test.test('config.js - 설정 검증 함수', () => {
        test.assert(typeof config.validateConfig === 'function', 'validateConfig 함수가 존재해야 함');
        const result = config.validateConfig();
        test.assertEquals(result, true, '설정 검증이 성공해야 함');
    });
    
    // 유틸리티 테스트
    test.test('utils.js - formatMessage 함수', () => {
        const result = utils.formatMessage('테스트', 'SUCCESS');
        test.assert(result.includes('테스트'), '메시지가 포함되어야 함');
        test.assert(result.includes('SUCCESS'), '상태가 포함되어야 함');
    });
    
    test.test('utils.js - getCurrentTime 함수', () => {
        const result = utils.getCurrentTime();
        test.assert(typeof result === 'string', '문자열을 반환해야 함');
        test.assert(result.length > 0, '빈 문자열이 아니어야 함');
    });
    
    test.test('utils.js - safeStringify 함수', () => {
        const obj = { test: 'value', number: 42 };
        const result = utils.safeStringify(obj);
        test.assert(result.includes('test'), '객체 내용이 포함되어야 함');
        test.assert(result.includes('value'), '객체 값이 포함되어야 함');
    });
    
    test.test('utils.js - delay 함수 (비동기)', async () => {
        const start = Date.now();
        await utils.delay(100);
        const end = Date.now();
        const duration = end - start;
        test.assert(duration >= 90, '최소 지연 시간이 준수되어야 함');
    });
    
    test.test('utils.js - getEnv 함수', () => {
        const result1 = utils.getEnv('NODE_ENV', 'test');
        test.assert(typeof result1 === 'string', '문자열을 반환해야 함');
        
        const result2 = utils.getEnv('NONEXISTENT_VAR', 'default');
        test.assertEquals(result2, 'default', '기본값이 반환되어야 함');
    });
    
    test.test('utils.js - PerformanceTimer 클래스', () => {
        const timer = new utils.PerformanceTimer('테스트');
        test.assert(timer.name === '테스트', '이름이 설정되어야 함');
        
        const duration = timer.stop();
        test.assert(typeof duration === 'number', '숫자를 반환해야 함');
        test.assert(duration >= 0, '양수를 반환해야 함');
    });
    
    // 모듈 로드 테스트
    test.test('모듈 로드 - index.js', () => {
        const indexModule = require('../index');
        test.assert(typeof indexModule.main === 'function', 'main 함수가 존재해야 함');
        test.assert(indexModule.logger, 'logger가 존재해야 함');
    });
    
    // 파일 시스템 테스트
    test.test('파일 존재 - package.json', () => {
        const fs = require('fs');
        const exists = fs.existsSync('./package.json');
        test.assert(exists, 'package.json 파일이 존재해야 함');
    });
    
    await test.run();
}

// 테스트 실행
if (require.main === module) {
    runTests().catch(console.error);
}