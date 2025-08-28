// test/test-framework.js - RODI 3단계 Core Framework 종합 테스트

console.log('🧪 RODI 3단계 Core Framework 테스트 시작\n');

// 1-2단계 기능들 (회귀 테스트)
const config = require('../src/config');
const utils = require('../src/utils');
const nativeAddon = require('../src/native/hello');

// 3단계 Core Framework (새로운 기능)
const { initializeCoreFramework } = require('../src/common/core-framework');

// 확장된 테스트 프레임워크 (1-2단계에서 발전)
class AdvancedTest {
    constructor() {
        this.tests = [];
        this.passed = 0;
        this.failed = 0;
        this.skipped = 0;
        this.categories = new Map();
    }
    
    category(name) {
        this.currentCategory = name;
        if (!this.categories.has(name)) {
            this.categories.set(name, { passed: 0, failed: 0, skipped: 0 });
        }
        return this;
    }
    
    test(name, fn) {
        this.tests.push({ 
            name, 
            fn, 
            type: 'test', 
            category: this.currentCategory || 'general' 
        });
        return this;
    }
    
    skipIf(condition, name, fn) {
        this.tests.push({ 
            name, 
            fn, 
            type: 'skipIf', 
            condition,
            category: this.currentCategory || 'general'
        });
        return this;
    }
    
    async test(name, fn) {
        this.tests.push({ 
            name, 
            fn, 
            type: 'asyncTest',
            category: this.currentCategory || 'general'
        });
        return this;
    }
    
    async run() {
        console.log(`실행할 테스트: ${this.tests.length}개`);
        console.log(`카테고리: ${Array.from(this.categories.keys()).join(', ')}\n`);
        
        for (const testCase of this.tests) {
            const { name, fn, type, condition, category } = testCase;
            const categoryStats = this.categories.get(category);
            
            if (type === 'skipIf' && condition) {
                console.log(`⏭️ [${category}] ${name} (조건부 스킵)`);
                this.skipped++;
                categoryStats.skipped++;
                continue;
            }
            
            try {
                await fn();
                console.log(`✅ [${category}] ${name}`);
                this.passed++;
                categoryStats.passed++;
            } catch (error) {
                console.log(`❌ [${category}] ${name}: ${error.message}`);
                this.failed++;
                categoryStats.failed++;
            }
        }
        
        console.log(`\n📊 전체 테스트 결과:`);
        console.log(`   통과: ${this.passed}`);
        console.log(`   실패: ${this.failed}`);
        console.log(`   스킵: ${this.skipped}`);
        console.log(`   총합: ${this.tests.length}`);
        
        console.log(`\n📋 카테고리별 결과:`);
        for (const [category, stats] of this.categories) {
            const total = stats.passed + stats.failed + stats.skipped;
            console.log(`   ${category}: ✅${stats.passed} ❌${stats.failed} ⏭️${stats.skipped} (총 ${total})`);
        }
        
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
            if (error.message === (message || '예외가 발생해야 하는데 발생하지 않음')) {
                throw error;
            }
        }
    }
    
    async assertAsync(asyncFn, message) {
        try {
            await asyncFn();
        } catch (error) {
            throw new Error(message || `비동기 검증 실패: ${error.message}`);
        }
    }
}

// 테스트 실행
async function runCoreFrameworkTests() {
    const test = new AdvancedTest();
    
    // === 1단계 회귀 테스트 ===
    test.category('1단계-Node.js-기초')
        .test('config.js - 기본 설정 로드', () => {
            test.assert(config.appName, 'appName이 설정되어 있어야 함');
            test.assert(config.version, 'version이 설정되어 있어야 함');
            test.assertEquals(config.version, '3.0.0', '3단계 버전이어야 함');
            test.assert(config.logLevel, 'logLevel이 설정되어 있어야 함');
        })
        
        .test('config.js - 3단계 설정 확장', () => {
            test.assert(config.rodi.coreFrameworkEnabled, 'Core Framework가 활성화되어야 함');
            test.assert(config.coreFramework, 'Core Framework 설정이 존재해야 함');
            test.assertType(config.coreFramework.enableGlobalObjects, 'boolean', '글로벌 객체 설정이 boolean이어야 함');
        })
        
        .test('utils.js - 1단계 함수들', () => {
            const result = utils.formatMessage('테스트', 'SUCCESS');
            test.assertContains(result, '테스트', '메시지가 포함되어야 함');
            test.assertContains(result, 'SUCCESS', '상태가 포함되어야 함');
            
            const time = utils.getCurrentTime();
            test.assertType(time, 'string', '시간이 문자열이어야 함');
            
            const obj = { test: 'value' };
            const json = utils.safeStringify(obj);
            test.assertContains(json, 'test', 'JSON에 객체 내용이 포함되어야 함');
        })
        
        .test('utils.js - 3단계 확장 함수들', () => {
            test.assertType(utils.checkCoreFrameworkHealth, 'function', 'Core Framework 헬스 체크 함수가 존재해야 함');
            test.assertType(utils.publishEvent, 'function', '이벤트 발행 헬퍼 함수가 존재해야 함');
            test.assertType(utils.LogLevel, 'object', 'LogLevel 객체가 존재해야 함');
        });

    // === 2단계 회귀 테스트 ===
    test.category('2단계-Native-Addon')
        .test('Native Addon - 모듈 로드', () => {
            test.assert(nativeAddon, 'Native Addon 모듈이 로드되어야 함');
            test.assertType(nativeAddon.hello, 'function', 'hello 함수가 존재해야 함');
            test.assertType(nativeAddon.getAddonStatus, 'function', 'getAddonStatus 함수가 존재해야 함');
        })
        
        .test('Native Addon - 기본 함수들', () => {
            const status = nativeAddon.getAddonStatus();
            test.assertType(status.loaded, 'boolean', 'loaded 상태가 boolean이어야 함');
            
            const hello = nativeAddon.hello();
            test.assertType(hello, 'string', 'hello 함수가 문자열을 반환해야 함');
            
            const add = nativeAddon.add(5, 3);
            test.assertEquals(add, 8, '5 + 3 = 8');
        });

    // === 3단계 Core Framework 테스트 ===
    let coreFramework;
    
    test.category('3단계-Core-Framework-초기화')
        .test('Core Framework - 모듈 로드', () => {
            const { initializeCoreFramework } = require('../src/common/core-framework');
            test.assertType(initializeCoreFramework, 'function', 'initializeCoreFramework 함수가 존재해야 함');
        })
        
        .test('Core Framework - 초기화', async () => {
            coreFramework = await initializeCoreFramework({
                logLevel: 'debug',
                enableGlobalObjects: true,
                autoStart: true
            });
            
            test.assert(coreFramework, 'Core Framework 인스턴스가 생성되어야 함');
            test.assert(coreFramework.isInitialized, 'Core Framework가 초기화되어야 함');
            test.assert(coreFramework.isStarted, 'Core Framework가 시작되어야 함');
        });

    test.category('3단계-글로벌-객체')
        .test('글로벌 객체 - 존재 확인', () => {
            test.assert(global.$logger, '$logger 글로벌 객체가 존재해야 함');
            test.assert(global.$lodash, '$lodash 글로벌 객체가 존재해야 함');
            test.assert(global.$eventAggregator, '$eventAggregator 글로벌 객체가 존재해야 함');
            test.assert(global.$serviceContainer, '$serviceContainer 글로벌 객체가 존재해야 함');
            test.assert(global.TGOS_CODES, 'TGOS_CODES 글로벌 객체가 존재해야 함');
        })
        
        .test('TGOS_CODES - 에러 코드 시스템', () => {
            test.assertEquals(TGOS_CODES.SUCCESS, 0, 'SUCCESS 코드가 0이어야 함');
            test.assert(TGOS_CODES.ERROR_GENERAL > 0, 'ERROR_GENERAL이 양수여야 함');
            test.assertType(TGOS_CODES.getMessage, 'function', 'getMessage 함수가 존재해야 함');
            
            const successMsg = TGOS_CODES.getMessage(TGOS_CODES.SUCCESS);
            test.assertEquals(successMsg, 'Success', 'SUCCESS 메시지 확인');
            
            const error = TGOS_CODES.createError(TGOS_CODES.ERROR_INVALID_PARAM, '테스트 에러');
            test.assertEquals(error.code, TGOS_CODES.ERROR_INVALID_PARAM, '에러 코드가 설정되어야 함');
            test.assertContains(error.message, '테스트 에러', '에러 메시지가 설정되어야 함');
        })
        
        .test('글로벌 디버그 헬퍼', () => {
            test.assert(global.$debug, '$debug 글로벌 객체가 존재해야 함');
            test.assertType(global.$debug.dump, 'function', 'dump 함수가 존재해야 함');
            test.assertType(global.$debug.memory, 'function', 'memory 함수가 존재해야 함');
            
            // 디버그 헬퍼 실행 테스트
            global.$debug.dump({ test: 'value' }, 'Test Object');
            const memInfo = global.$debug.memory();
            test.assertType(memInfo.rss, 'string', '메모리 정보가 문자열 형태여야 함');
        })
        
        .test('글로벌 성능 헬퍼', () => {
            test.assert(global.$perf, '$perf 글로벌 객체가 존재해야 함');
            test.assertType(global.$perf.start, 'function', 'start 함수가 존재해야 함');
            test.assertType(global.$perf.end, 'function', 'end 함수가 존재해야 함');
            
            // 성능 측정 테스트
            global.$perf.start('test-timer');
            const duration = global.$perf.end('test-timer');
            test.assertType(duration, 'number', '측정된 시간이 숫자여야 함');
            test.assert(duration >= 0, '측정 시간이 0 이상이어야 함');
        });

    test.category('3단계-EventAggregator')
        .test('EventAggregator - 기본 기능', () => {
            test.assertType($eventAggregator.publish, 'function', 'publish 함수가 존재해야 함');
            test.assertType($eventAggregator.subscribe, 'function', 'subscribe 함수가 존재해야 함');
            test.assertType($eventAggregator.getStatistics, 'function', 'getStatistics 함수가 존재해야 함');
        })
        
        .test('EventAggregator - 이벤트 발행/구독', () => {
            let receivedData = null;
            
            // 이벤트 구독
            const unsubscribe = $eventAggregator.subscribe('test.event', (data) => {
                receivedData = data;
            });
            
            // 이벤트 발행
            $eventAggregator.publish('test.event', { message: '테스트 데이터' });
            
            // 검증
            test.assert(receivedData, '이벤트 데이터가 수신되어야 함');
            test.assertEquals(receivedData.message, '테스트 데이터', '정확한 데이터가 전달되어야 함');
            
            // 구독 해제
            unsubscribe();
        })
        
        .test('EventAggregator - 여러 리스너', () => {
            let count = 0;
            
            // 여러 리스너 등록
            $eventAggregator.subscribe('multi.test', () => count++);
            $eventAggregator.subscribe('multi.test', () => count++);
            $eventAggregator.subscribe('multi.test', () => count++);
            
            // 이벤트 발행
            $eventAggregator.publish('multi.test', {});
            
            // 검증
            test.assertEquals(count, 3, '3개 리스너가 모두 호출되어야 함');
            
            // 정리
            $eventAggregator.removeAllListeners('multi.test');
        })
        
        .test('EventAggregator - 통계', () => {
            const statsBefore = $eventAggregator.getStatistics();
            
            $eventAggregator.publish('stats.test', {});
            
            const statsAfter = $eventAggregator.getStatistics();
            
            test.assert(statsAfter.totalEvents > statsBefore.totalEvents, '이벤트 카운트가 증가해야 함');
            test.assertType(statsAfter.eventCounts, 'object', 'eventCounts가 객체여야 함');
        })
        
        .test('EventAggregator - 비동기 이벤트', async () => {
            let asyncResult = null;
            
            $eventAggregator.subscribe('async.test', async (data) => {
                await new Promise(resolve => setTimeout(resolve, 10));
                asyncResult = `processed: ${data.value}`;
                return { processed: true };
            });
            
            const results = await $eventAggregator.publishAsync('async.test', { value: 'test' });
            
            test.assert(Array.isArray(results), '비동기 결과가 배열이어야 함');
            test.assertEquals(results.length, 1, '1개 리스너 결과여야 함');
            test.assert(results[0].success, '비동기 실행이 성공해야 함');
            
            // 정리
            $eventAggregator.removeAllListeners('async.test');
        });

    test.category('3단계-ServiceContainer')
        .test('ServiceContainer - 기본 기능', () => {
            test.assertType($serviceContainer.register, 'function', 'register 함수가 존재해야 함');
            test.assertType($serviceContainer.resolve, 'function', 'resolve 함수가 존재해야 함');
            test.assertType($serviceContainer.getStatistics, 'function', 'getStatistics 함수가 존재해야 함');
        })
        
        .test('ServiceContainer - 서비스 등록/해결', () => {
            class TestService {
                constructor() {
                    this.name = 'TestService';
                    this.created = new Date();
                }
                
                getName() {
                    return this.name;
                }
            }
            
            // 서비스 등록
            $serviceContainer.registerSingleton('testService', TestService);
            
            // 서비스 해결
            const service1 = $serviceContainer.resolve('testService');
            const service2 = $serviceContainer.resolve('testService');
            
            // 검증
            test.assert(service1, '서비스가 해결되어야 함');
            test.assertEquals(service1.getName(), 'TestService', '서비스가 정상 동작해야 함');
            test.assert(service1 === service2, '싱글톤이므로 같은 인스턴스여야 함');
            
            // 정리
            $serviceContainer.unregister('testService');
        })
        
        .test('ServiceContainer - Transient 생명주기', () => {
            class TransientService {
                constructor() {
                    this.id = Math.random();
                }
            }
            
            $serviceContainer.registerTransient('transientService', TransientService);
            
            const service1 = $serviceContainer.resolve('transientService');
            const service2 = $serviceContainer.resolve('transientService');
            
            test.assert(service1.id !== service2.id, 'Transient는 매번 새 인스턴스여야 함');
            
            // 정리
            $serviceContainer.unregister('transientService');
        })
        
        .test('ServiceContainer - 팩토리 함수', () => {
            const factory = (container) => {
                return {
                    type: 'factory-created',
                    timestamp: Date.now()
                };
            };
            
            $serviceContainer.registerFactory('factoryService', factory);
            
            const service = $serviceContainer.resolve('factoryService');
            
            test.assertEquals(service.type, 'factory-created', '팩토리 함수로 생성되어야 함');
            test.assertType(service.timestamp, 'number', '타임스탬프가 숫자여야 함');
            
            // 정리
            $serviceContainer.unregister('factoryService');
        })
        
        .test('ServiceContainer - 통계', () => {
            const stats = $serviceContainer.getStatistics();
            
            test.assertType(stats.totalServices, 'number', '총 서비스 수가 숫자여야 함');
            test.assertType(stats.activeInstances, 'number', '활성 인스턴스 수가 숫자여야 함');
            test.assert(stats.totalServices > 0, '등록된 서비스가 있어야 함'); // Core 서비스들
        });

    test.category('3단계-ModuleManager')
        .test('ModuleManager - 기본 기능', () => {
            test.assert(global.$moduleManager, 'ModuleManager가 글로벌에 존재해야 함');
            test.assertType($moduleManager.addModule, 'function', 'addModule 함수가 존재해야 함');
            test.assertType($moduleManager.getStatistics, 'function', 'getStatistics 함수가 존재해야 함');
        })
        
        .test('ModuleManager - 모듈 등록', () => {
            const testModule = {
                name: 'TestModule',
                initialize: async () => console.log('TestModule 초기화'),
                start: async () => console.log('TestModule 시작'),
                stop: async () => console.log('TestModule 정지')
            };
            
            $moduleManager.addModule('TestModule', testModule);
            
            const moduleInfo = $moduleManager.getModuleInfo('TestModule');
            test.assert(moduleInfo, '모듈 정보가 존재해야 함');
            test.assertEquals(moduleInfo.name, 'TestModule', '모듈 이름이 정확해야 함');
            test.assertEquals(moduleInfo.state, 'registered', '초기 상태가 registered여야 함');
        })
        
        .test('ModuleManager - 통계', () => {
            const stats = $moduleManager.getStatistics();
            
            test.assertType(stats.totalModules, 'number', '총 모듈 수가 숫자여야 함');
            test.assertType(stats.states, 'object', '상태별 통계가 객체여야 함');
        });

    test.category('3단계-통합-테스트')
        .test('Core Framework - 전체 상태 확인', () => {
            const status = coreFramework.getStatus();
            
            test.assert(status.isInitialized, 'Core Framework가 초기화되어야 함');
            test.assert(status.isStarted, 'Core Framework가 시작되어야 함');
            test.assertType(status.uptime, 'number', '가동시간이 숫자여야 함');
            test.assert(status.uptime > 0, '가동시간이 양수여야 함');
        })
        
        .test('Core Framework - 헬스 체크', () => {
            const health = coreFramework.healthCheck();
            
            test.assert(health.healthy, '전체적으로 정상이어야 함');
            test.assert(health.checks.logger, 'Logger가 정상이어야 함');
            test.assert(health.checks.eventAggregator, 'EventAggregator가 정상이어야 함');
            test.assert(health.checks.serviceContainer, 'ServiceContainer가 정상이어야 함');
            test.assert(health.checks.moduleManager, 'ModuleManager가 정상이어야 함');
        })
        
        .test('유틸리티 - Core Framework 헬스 체크', () => {
            const health = utils.checkCoreFrameworkHealth();
            
            test.assert(health.healthy, 'Core Framework가 정상이어야 함');
            test.assert(health.globalObjects.logger, '$logger가 존재해야 함');
            test.assert(health.globalObjects.eventAggregator, '$eventAggregator가 존재해야 함');
        })
        
        .test('완료 조건 - 이벤트 시스템 메시지 전달', () => {
            let messageReceived = false;
            let receivedMessage = '';
            
            // 완료 조건 검증을 위한 이벤트 리스너
            $eventAggregator.subscribe('completion.test', (data) => {
                messageReceived = true;
                receivedMessage = data.message;
            });
            
            // 완료 조건 이벤트 발행
            $eventAggregator.publish('completion.test', {
                message: '3단계 완료 조건 달성!'
            });
            
            // 검증
            test.assert(messageReceived, '이벤트 메시지가 수신되어야 함');
            test.assertContains(receivedMessage, '3단계 완료', '완료 메시지가 전달되어야 함');
            
            console.log(`\n🎯 완료 조건 검증: ${receivedMessage}`);
            
            // 정리
            $eventAggregator.removeAllListeners('completion.test');
        });

    // 테스트 실행
    const success = await test.run();
    
    if (success) {
        console.log('\n🎉 3단계 Core Framework 테스트 완료!');
        console.log('✅ EventAggregator, ServiceContainer, ModuleManager 모든 기능 정상');
        console.log('✅ 글로벌 객체 시스템 정상 동작');
        console.log('✅ 1-2단계 기능 회귀 테스트 통과');
        console.log('🚀 축하합니다! 3단계 완료 조건 달성!');
        
        console.log('\n📈 다음 단계: 4단계-Robot-API');
        console.log('⚠️ 주의: 4단계는 다시 고위험 구간입니다 (복잡한 C++ 클래스 바인딩)');
        
    } else {
        console.log('\n❌ 일부 테스트 실패 - 문제를 해결해주세요');
        process.exit(1);
    }
}

// 테스트 실행
if (require.main === module) {
    runCoreFrameworkTests().catch(console.error);
}