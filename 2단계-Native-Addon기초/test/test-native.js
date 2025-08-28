// test/test-native.js - RODI 2단계 Native Addon 테스트

console.log('🧪 RODI 2단계 Native Addon 테스트 시작\n');

// 1단계 테스트도 포함
const config = require('../src/config');
const utils = require('../src/utils');
const nativeAddon = require('../src/native/hello');

// 간단한 테스트 프레임워크 (1단계에서 확장)
class SimpleTest {
    constructor() {
        this.tests = [];
        this.passed = 0;
        this.failed = 0;
        this.skipped = 0;
    }
    
    test(name, fn) {
        this.tests.push({ name, fn, type: 'test' });
    }
    
    skipIf(condition, name, fn) {
        this.tests.push({ name, fn, type: 'skipIf', condition });
    }
    
    async run() {
        console.log(`실행할 테스트: ${this.tests.length}개\n`);
        
        for (const testCase of this.tests) {
            const { name, fn, type, condition } = testCase;
            
            if (type === 'skipIf' && condition) {
                console.log(`⏭️ ${name} (조건부 스킵)`);
                this.skipped++;
                continue;
            }
            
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
        console.log(`   스킵: ${this.skipped}`);
        console.log(`   총합: ${this.tests.length}`);
        
        if (this.failed === 0) {
            console.log('\n🎉 모든 테스트 통과!');
            return true;
        } else {
            console.log('\n⚠️ 일부 테스트 실패');
            return false;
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
    
    assertContains(str, substring, message) {
        if (!str.includes(substring)) {
            throw new Error(message || `"${str}"에 "${substring}"이 포함되지 않음`);
        }
    }
    
    assertType(value, expectedType, message) {
        const actualType = typeof value;
        if (actualType !== expectedType) {
            throw new Error(message || `타입 불일치: 예상 ${expectedType}, 실제 ${actualType}`);
        }
    }
    
    assertThrows(fn, message) {
        try {
            fn();
            throw new Error(message || '예외가 발생해야 하는데 발생하지 않음');
        } catch (error) {
            // 예외가 발생하면 성공 (우리가 던진 에러가 아닌 경우)
            if (error.message === (message || '예외가 발생해야 하는데 발생하지 않음')) {
                throw error;
            }
        }
    }
}

// 테스트 실행
async function runNativeAddonTests() {
    const test = new SimpleTest();
    
    // Native Addon 상태 확인
    const addonStatus = nativeAddon.getAddonStatus();
    const isNativeLoaded = addonStatus.loaded;
    
    console.log(`Native Addon 상태: ${isNativeLoaded ? '✅ 실제 C++' : '⚠️ Mock 모드'}`);
    console.log(`버전: ${addonStatus.version}`);
    console.log('');
    
    // === 기본 기능 테스트 ===
    test.test('Native Addon - 모듈 로드', () => {
        test.assert(nativeAddon, 'Native Addon 모듈이 로드되어야 함');
        test.assert(typeof nativeAddon.hello === 'function', 'hello 함수가 존재해야 함');
    });
    
    test.test('Native Addon - hello 함수', () => {
        const result = nativeAddon.hello();
        test.assertType(result, 'string', 'hello 함수는 문자열을 반환해야 함');
        test.assert(result.length > 0, '빈 문자열이 아니어야 함');
    });
    
    // C++ 빌드가 성공한 경우에만 테스트
    test.skipIf(!isNativeLoaded, 'Native Addon - C++ hello 함수 (실제 빌드)', () => {
        const result = nativeAddon.hello();
        test.assertContains(result, 'Hello from C++', 'C++에서 생성된 메시지여야 함');
    });
    
    test.test('Native Addon - getNodeVersion 함수', () => {
        const result = nativeAddon.getNodeVersion();
        test.assertType(result, 'string', '문자열을 반환해야 함');
        test.assertContains(result, 'version', '버전 정보가 포함되어야 함');
    });
    
    // === 데이터 타입 테스트 ===
    test.test('Native Addon - add 함수 (정수)', () => {
        const result = nativeAddon.add(10, 20);
        test.assertEquals(result, 30, '10 + 20 = 30');
    });
    
    test.test('Native Addon - add 함수 (실수)', () => {
        const result = nativeAddon.add(3.14, 2.86);
        test.assert(Math.abs(result - 6.0) < 0.01, '3.14 + 2.86 ≈ 6.0');
    });
    
    test.test('Native Addon - add 함수 (음수)', () => {
        const result = nativeAddon.add(-5, 3);
        test.assertEquals(result, -2, '-5 + 3 = -2');
    });
    
    test.test('Native Addon - add 함수 에러 처리 (잘못된 타입)', () => {
        test.assertThrows(() => {
            nativeAddon.add("문자열", 42);
        }, '문자열 인자에 대해 예외가 발생해야 함');
    });
    
    test.test('Native Addon - add 함수 에러 처리 (인자 부족)', () => {
        test.assertThrows(() => {
            nativeAddon.add(42);
        }, '인자가 부족할 때 예외가 발생해야 함');
    });
    
    // === 객체 생성 테스트 ===
    test.test('Native Addon - createPoint 함수 (기본값)', () => {
        const point = nativeAddon.createPoint();
        test.assertType(point, 'object', '객체를 반환해야 함');
        test.assertEquals(point.x, 0, 'x 기본값은 0');
        test.assertEquals(point.y, 0, 'y 기본값은 0');
        test.assertEquals(point.type, 'Point', 'type은 "Point"');
        test.assertType(point.created_at, 'number', 'created_at은 숫자(타임스탬프)');
    });
    
    test.test('Native Addon - createPoint 함수 (사용자 값)', () => {
        const point = nativeAddon.createPoint(10.5, -20.7);
        test.assertEquals(point.x, 10.5, 'x 값이 정확해야 함');
        test.assertEquals(point.y, -20.7, 'y 값이 정확해야 함');
    });
    
    // === 배열 처리 테스트 ===
    test.test('Native Addon - processArray 함수 (기본)', () => {
        const result = nativeAddon.processArray([1, 2, 3, 4, 5]);
        test.assertType(result, 'object', '객체를 반환해야 함');
        test.assertEquals(result.count, 5, '요소 개수가 5개');
        test.assertEquals(result.sum, 15, '합계가 15');
        test.assertEquals(result.average, 3, '평균이 3');
        test.assertEquals(result.min, 1, '최솟값이 1');
        test.assertEquals(result.max, 5, '최댓값이 5');
    });
    
    test.test('Native Addon - processArray 함수 (실수 포함)', () => {
        const result = nativeAddon.processArray([1.5, 2.5, 3.5]);
        test.assertEquals(result.count, 3, '요소 개수가 3개');
        test.assertEquals(result.sum, 7.5, '합계가 7.5');
        test.assertEquals(result.average, 2.5, '평균이 2.5');
    });
    
    test.test('Native Addon - processArray 함수 (빈 배열)', () => {
        const result = nativeAddon.processArray([]);
        test.assert(result === null, '빈 배열에 대해 null 반환');
    });
    
    test.test('Native Addon - processArray 함수 에러 처리', () => {
        test.assertThrows(() => {
            nativeAddon.processArray("문자열");
        }, '배열이 아닌 인자에 대해 예외가 발생해야 함');
    });
    
    // === 성능 테스트 ===
    test.test('Native Addon - 성능 테스트 (반복 호출)', () => {
        const iterations = 1000;
        const startTime = process.hrtime.bigint();
        
        for (let i = 0; i < iterations; i++) {
            nativeAddon.add(i, i + 1);
        }
        
        const endTime = process.hrtime.bigint();
        const duration = Number(endTime - startTime) / 1000000; // 밀리초
        
        test.assert(duration > 0, '실행 시간이 측정되어야 함');
        test.assert(duration < 1000, '1초 이내에 완료되어야 함'); // 합리적인 성능 기대
        
        console.log(`   성능: ${iterations}회 호출, ${duration.toFixed(2)}ms`);
    });
    
    // === 메타 정보 테스트 ===
    test.test('Native Addon - 메타 정보', () => {
        test.assertType(nativeAddon.version, 'string', 'version 정보가 있어야 함');
        test.assertType(nativeAddon.stage, 'string', 'stage 정보가 있어야 함');
    });
    
    test.test('Native Addon - 상태 확인 함수', () => {
        const status = nativeAddon.getAddonStatus();
        test.assertType(status.loaded, 'boolean', 'loaded는 boolean');
        test.assertType(status.version, 'string', 'version은 string');
        test.assert(Array.isArray(status.functions), 'functions는 배열');
    });
    
    // === 1단계 회귀 테스트 (1단계 기능이 여전히 작동하는지) ===
    test.test('회귀 테스트 - config 모듈', () => {
        test.assert(config.appName, 'config.appName이 존재해야 함');
        test.assert(typeof config.validateConfig === 'function', 'validateConfig 함수 존재');
    });
    
    test.test('회귀 테스트 - utils 모듈', () => {
        const result = utils.formatMessage('테스트', 'SUCCESS');
        test.assertContains(result, '테스트', 'utils.formatMessage 정상 동작');
    });
    
    // 테스트 실행
    const success = await test.run();
    
    if (success) {
        console.log('\n🎉 2단계 Native Addon 테스트 완료!');
        
        if (isNativeLoaded) {
            console.log('✅ 실제 C++ Native Addon으로 모든 테스트 통과');
            console.log('🚀 축하합니다! 2단계 완료 조건 달성!');
        } else {
            console.log('⚠️ Mock 모드로 테스트 통과');
            console.log('💡 npm run build-native 명령어로 실제 C++ 빌드를 시도해보세요');
        }
    } else {
        console.log('\n❌ 일부 테스트 실패 - 문제를 해결해주세요');
        process.exit(1);
    }
}

// 테스트 실행
if (require.main === module) {
    runNativeAddonTests().catch(console.error);
}