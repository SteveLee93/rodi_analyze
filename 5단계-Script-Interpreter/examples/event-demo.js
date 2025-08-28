// examples/event-demo.js - RODI 3단계 Core Framework 이벤트 시스템 데모

console.log('🚀 RODI 3단계 Core Framework 예제 시작\n');

// 1-2단계 기능들 (점진적 학습)
const { logger } = require('../index');
const config = require('../src/config');
const utils = require('../src/utils');
const nativeAddon = require('../src/native/hello');

// 3단계 새로운 기능: Core Framework
const { initializeCoreFramework } = require('../src/common/core-framework');

async function runCoreFrameworkDemo() {
    try {
        // 성능 측정 시작
        const timer = new utils.PerformanceTimer('3단계 Core Framework 데모');
        
        console.log('=== RODI 3단계 Core Framework 초기화 ===');
        
        // Core Framework 초기화
        const coreFramework = await initializeCoreFramework({
            logLevel: 'debug',
            enableGlobalObjects: true,
            autoStart: true
        });
        
        console.log('✅ Core Framework 초기화 완료');
        console.log(`   상태: ${coreFramework.isInitialized ? '초기화됨' : '초기화 안됨'}`);
        console.log(`   시작됨: ${coreFramework.isStarted ? '예' : '아니오'}`);
        
        // 글로벌 객체 확인
        console.log('\n--- 글로벌 객체 상태 확인 ---');
        console.log(`$logger: ${!!global.$logger ? '✅' : '❌'}`);
        console.log(`$lodash: ${!!global.$lodash ? '✅' : '❌'}`);
        console.log(`$eventAggregator: ${!!global.$eventAggregator ? '✅' : '❌'}`);
        console.log(`$serviceContainer: ${!!global.$serviceContainer ? '✅' : '❌'}`);
        console.log(`TGOS_CODES: ${!!global.TGOS_CODES ? '✅' : '❌'}`);
        
        // TGOS_CODES 테스트
        console.log('\n--- TGOS 에러 코드 시스템 테스트 ---');
        console.log(`SUCCESS: ${TGOS_CODES.SUCCESS} (${TGOS_CODES.getMessage(TGOS_CODES.SUCCESS)})`);
        console.log(`ERROR_INVALID_PARAM: ${TGOS_CODES.ERROR_INVALID_PARAM} (${TGOS_CODES.getMessage(TGOS_CODES.ERROR_INVALID_PARAM)})`);
        console.log(`ERROR_NOT_CONNECTED: ${TGOS_CODES.ERROR_NOT_CONNECTED} (${TGOS_CODES.getMessage(TGOS_CODES.ERROR_NOT_CONNECTED)})`);
        
        console.log('\n=== 이벤트 시스템 데모 ===');
        
        // 이벤트 리스너 등록
        console.log('--- 이벤트 리스너 등록 ---');
        
        // 사용자 로그인 이벤트 리스너들
        $eventAggregator.subscribe('user.login', (data) => {
            console.log(`[LISTENER] 사용자 로그인 처리: ${data.userId}`);
            console.log(`   로그인 시간: ${data.timestamp}`);
            console.log(`   IP 주소: ${data.ip || 'unknown'}`);
        });
        
        $eventAggregator.subscribe('user.login', (data) => {
            console.log(`[LISTENER] 로그인 로그 기록: ${data.userId}`);
            // 실제로는 데이터베이스에 기록
        });
        
        $eventAggregator.subscribe('user.login', (data) => {
            console.log(`[LISTENER] 환영 이메일 발송 준비: ${data.userId}`);
            // 실제로는 이메일 서비스 호출
        });
        
        // 시스템 이벤트 리스너
        $eventAggregator.subscribe('system.startup', (data) => {
            console.log(`[LISTENER] 시스템 시작 처리 완료`);
            console.log(`   시작 시간: ${data.startTime}`);
            console.log(`   버전: ${data.version}`);
        });
        
        $eventAggregator.subscribe('robot.connected', (data) => {
            console.log(`[LISTENER] 로봇 연결됨: ${data.robotId}`);
            console.log(`   로봇 타입: ${data.type}`);
            console.log(`   연결 상태: ${data.status}`);
        });
        
        // 모듈 생명주기 이벤트 리스너
        $eventAggregator.subscribe('module.registered', (data) => {
            console.log(`[LISTENER] 새 모듈 등록됨: ${data.name}`);
        });
        
        console.log('✅ 이벤트 리스너 등록 완료');
        
        // 이벤트 발행 테스트
        console.log('\n--- 이벤트 발행 테스트 ---');
        
        // 사용자 로그인 이벤트 발행 (여러 리스너가 받음)
        $eventAggregator.publish('user.login', {
            userId: 'user123',
            timestamp: new Date().toISOString(),
            ip: '192.168.1.100',
            browser: 'Chrome'
        });
        
        console.log('');
        
        // 로봇 연결 이벤트 발행 (4단계 준비)
        $eventAggregator.publish('robot.connected', {
            robotId: 'HCR-001',
            type: 'collaborative',
            status: 'ready',
            position: { x: 0, y: 0, z: 0 }
        });
        
        console.log('');
        
        // 시스템 이벤트는 Core Framework가 자동으로 발행했지만 추가로 테스트
        $eventAggregator.publish('system.notification', {
            type: 'info',
            message: '3단계 이벤트 시스템 데모 진행 중',
            timestamp: new Date()
        });
        
        // 모듈 등록 테스트
        console.log('\n--- 모듈 관리 시스템 테스트 ---');
        
        // 간단한 테스트 모듈 생성
        const testModule = {
            name: 'TestModule',
            initialize: async function() {
                console.log('TestModule 초기화됨');
                return TGOS_CODES.SUCCESS;
            },
            start: async function() {
                console.log('TestModule 시작됨');
                return TGOS_CODES.SUCCESS;
            },
            stop: async function() {
                console.log('TestModule 정지됨');
                return TGOS_CODES.SUCCESS;
            }
        };
        
        // 모듈 등록
        coreFramework.registerModule('TestModule', testModule);
        
        // 서비스 컨테이너 테스트
        console.log('\n--- 서비스 컨테이너 테스트 ---');
        
        // 간단한 서비스 등록
        class UserService {
            constructor() {
                this.users = new Map();
                console.log('UserService 생성됨');
            }
            
            addUser(id, name) {
                this.users.set(id, { id, name, createdAt: new Date() });
                console.log(`사용자 추가: ${name} (${id})`);
                
                // 이벤트 발행
                $eventAggregator.publish('user.added', { userId: id, userName: name });
                
                return TGOS_CODES.SUCCESS;
            }
            
            getUser(id) {
                return this.users.get(id);
            }
            
            getUserCount() {
                return this.users.size;
            }
        }
        
        $serviceContainer.registerSingleton('userService', UserService);
        
        // 서비스 해결 및 사용
        const userService = $serviceContainer.resolve('userService');
        userService.addUser('user001', '김철수');
        userService.addUser('user002', '이영희');
        
        console.log(`등록된 사용자 수: ${userService.getUserCount()}`);
        
        // 이벤트 통계
        console.log('\n--- 이벤트 통계 ---');
        const eventStats = $eventAggregator.getStatistics();
        console.log(`총 이벤트 발행: ${eventStats.totalEvents}`);
        console.log(`총 리스너: ${eventStats.totalListeners}`);
        console.log(`활성 이벤트 타입: ${eventStats.activeEvents}`);
        console.log('이벤트별 발행 횟수:', eventStats.eventCounts);
        
        // 서비스 컨테이너 통계
        console.log('\n--- 서비스 컨테이너 통계 ---');
        const serviceStats = $serviceContainer.getStatistics();
        console.log(`총 등록된 서비스: ${serviceStats.totalServices}`);
        console.log(`활성 인스턴스: ${serviceStats.activeInstances}`);
        console.log(`싱글톤 서비스: ${serviceStats.singletonServices}`);
        
        // 비동기 이벤트 테스트
        console.log('\n--- 비동기 이벤트 테스트 ---');
        
        $eventAggregator.subscribe('async.test', async (data) => {
            console.log(`[ASYNC LISTENER 1] 처리 중: ${data.message}`);
            await new Promise(resolve => setTimeout(resolve, 100));
            console.log(`[ASYNC LISTENER 1] 처리 완료`);
            return { listener: 1, result: 'success' };
        });
        
        $eventAggregator.subscribe('async.test', async (data) => {
            console.log(`[ASYNC LISTENER 2] 처리 중: ${data.message}`);
            await new Promise(resolve => setTimeout(resolve, 50));
            console.log(`[ASYNC LISTENER 2] 처리 완료`);
            return { listener: 2, result: 'success' };
        });
        
        const asyncResults = await $eventAggregator.publishAsync('async.test', {
            message: '비동기 이벤트 테스트'
        });
        
        console.log('비동기 이벤트 결과:', asyncResults.map(r => r.result || r.error));
        
        // Core Framework 상태 확인
        console.log('\n--- Core Framework 상태 ---');
        const frameworkStatus = coreFramework.getStatus();
        console.log(`초기화됨: ${frameworkStatus.isInitialized ? '✅' : '❌'}`);
        console.log(`시작됨: ${frameworkStatus.isStarted ? '✅' : '❌'}`);
        console.log(`가동시간: ${Math.round(frameworkStatus.uptime / 1000)}초`);
        console.log(`등록된 모듈: ${frameworkStatus.moduleCount}개`);
        console.log(`모듈 목록:`, frameworkStatus.modules);
        
        // 헬스 체크
        console.log('\n--- 헬스 체크 ---');
        const health = coreFramework.healthCheck();
        console.log(`전체 상태: ${health.healthy ? '✅ 정상' : '❌ 오류'}`);
        console.log('컴포넌트 상태:');
        Object.entries(health.checks).forEach(([component, status]) => {
            console.log(`  ${component}: ${status ? '✅' : '❌'}`);
        });
        
        // 글로벌 디버그 헬퍼 테스트
        console.log('\n--- 글로벌 디버그 헬퍼 테스트 ---');
        $debug.dump({ stage: 3, status: 'success', timestamp: new Date() }, 'Demo Status');
        $debug.memory();
        
        // 성능 측정 헬퍼 테스트
        console.log('\n--- 성능 측정 헬퍼 테스트 ---');
        $perf.start('test-operation');
        
        // 시뮬레이션된 작업
        await new Promise(resolve => setTimeout(resolve, 200));
        
        const duration = $perf.end('test-operation');
        console.log(`측정된 시간: ${duration.toFixed(2)}ms`);
        
        // 이전 단계 기능 회귀 테스트
        console.log('\n--- 이전 단계 기능 회귀 테스트 ---');
        
        // 1단계: 기본 유틸리티
        const message1 = utils.formatMessage('3단계 테스트', 'SUCCESS');
        console.log('✅ 1단계 기능:', message1);
        
        // 2단계: Native Addon
        if (nativeAddon.isNativeAddonLoaded()) {
            const helloResult = nativeAddon.hello();
            console.log('✅ 2단계 기능:', helloResult);
        } else {
            console.log('⚠️ 2단계 기능: Mock 모드');
        }
        
        // 전체 시간 측정 종료
        timer.stop();
        
        console.log('\n=== 3단계 완료 조건 검증 ===');
        
        // 완료 조건 확인
        const completionChecks = [
            { name: 'EventAggregator 초기화', passed: !!global.$eventAggregator },
            { name: '이벤트 발행 성공', passed: eventStats.totalEvents > 0 },
            { name: '이벤트 구독 성공', passed: eventStats.totalListeners > 0 },
            { name: '여러 리스너 수신', passed: eventStats.eventCounts['user.login'] >= 1 },
            { name: '서로 다른 이벤트 타입 처리', passed: eventStats.activeEvents >= 3 },
            { name: 'ServiceContainer 동작', passed: serviceStats.totalServices > 0 },
            { name: '모듈 관리자 동작', passed: frameworkStatus.moduleCount > 0 }
        ];
        
        const allPassed = completionChecks.every(check => check.passed);
        
        completionChecks.forEach(check => {
            console.log(`${check.passed ? '✅' : '❌'} ${check.name}`);
        });
        
        if (allPassed) {
            console.log('\n🎉 축하합니다! 3단계 완료 조건 달성!');
            console.log('   이벤트 시스템으로 메시지 전달이 성공적으로 확인되었습니다.');
            console.log('   다음 단계: 4단계-Robot-API (⚠️ 다시 고위험 구간)');
        } else {
            console.log('\n⚠️ 일부 조건이 미달성되었습니다. 문제를 확인해주세요.');
        }
        
    } catch (error) {
        logger.error('Core Framework 예제 실행 중 오류:', error);
        console.error('❌ 예제 실행 실패:', error.message);
        console.log('\n🔧 문제 해결 방법:');
        console.log('1. npm install (의존성 재설치)');
        console.log('2. Node.js 버전 확인 (14.4.0)');
        console.log('3. TROUBLESHOOTING.md 참조');
        process.exit(1);
    }
}

// 예제 실행
if (require.main === module) {
    runCoreFrameworkDemo();
}