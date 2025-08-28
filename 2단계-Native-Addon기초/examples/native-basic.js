// examples/native-basic.js - RODI 2단계 Native Addon 기본 예제

console.log('🚀 RODI 2단계 Native Addon 예제 시작\n');

// 1단계 내용도 포함 (점진적 학습)
const { logger } = require('../index');
const config = require('../src/config');
const utils = require('../src/utils');

// 2단계 Native Addon
const nativeAddon = require('../src/native/hello');

async function runNativeAddonExample() {
    try {
        // 성능 측정 시작
        const timer = new utils.PerformanceTimer('2단계 Native Addon 예제');
        
        logger.info('=== RODI 2단계 Native Addon 예제 시작 ===');
        
        // Native Addon 상태 확인
        const addonStatus = nativeAddon.getAddonStatus();
        logger.info(`Native Addon 로드 상태: ${addonStatus.loaded ? '✅ 성공' : '⚠️ Mock 모드'}`);
        logger.info(`버전: ${addonStatus.version}`);
        logger.info(`사용 가능한 함수들: ${addonStatus.functions.join(', ')}`);
        
        console.log('\n--- 기본 Hello 함수 테스트 ---');
        const helloResult = nativeAddon.hello();
        console.log('✅ addon.hello():', helloResult);
        logger.info(`Hello 결과: ${helloResult}`);
        
        // 완료 조건 검증: "Hello from C++" 포함 여부
        if (helloResult.includes('Hello from C++')) {
            console.log('🎉 완료 조건 달성: "Hello from C++" 출력 확인!');
            logger.info('✅ 2단계 완료 조건 달성!');
        } else {
            console.log('⚠️ Native Addon Mock 모드 - 실제 C++ 함수가 아님');
            logger.warn('Mock 모드로 실행 중 - C++ 빌드 필요');
        }
        
        console.log('\n--- Node.js 버전 정보 테스트 ---');
        const versionResult = nativeAddon.getNodeVersion();
        console.log('✅ addon.getNodeVersion():', versionResult);
        
        console.log('\n--- 숫자 더하기 함수 테스트 ---');
        const addResult = nativeAddon.add(42, 58);
        console.log(`✅ addon.add(42, 58): ${addResult}`);
        
        if (addResult === 100) {
            console.log('✅ 계산 결과 정확함: 42 + 58 = 100');
        } else {
            console.log(`❌ 계산 결과 오류: 예상 100, 실제 ${addResult}`);
        }
        
        console.log('\n--- 객체 생성 함수 테스트 ---');
        const pointResult = nativeAddon.createPoint(10.5, 20.7);
        console.log('✅ addon.createPoint(10.5, 20.7):');
        console.log(utils.safeStringify(pointResult));
        
        console.log('\n--- 배열 처리 함수 테스트 ---');
        const testArray = [1, 2, 3, 4, 5, 10, -2, 8.5];
        const arrayResult = nativeAddon.processArray(testArray);
        console.log(`✅ addon.processArray([${testArray.join(', ')}]):`);
        console.log(utils.safeStringify(arrayResult));
        
        // 데이터 타입 변환 테스트
        console.log('\n--- 데이터 타입 변환 테스트 ---');
        try {
            // 잘못된 인자로 테스트 (에러 핸들링 확인)
            const errorTest = nativeAddon.add("문자열", 42);
            console.log('❌ 에러 핸들링 실패:', errorTest);
        } catch (error) {
            console.log('✅ 에러 핸들링 성공:', error.message);
        }
        
        // 성능 테스트
        console.log('\n--- 성능 테스트 ---');
        const performanceTimer = new utils.PerformanceTimer('Native Addon 성능 테스트');
        
        // C++ vs JavaScript 성능 비교
        const iterations = 10000;
        const startTime = process.hrtime.bigint();
        
        for (let i = 0; i < iterations; i++) {
            nativeAddon.add(i, i + 1);
        }
        
        const endTime = process.hrtime.bigint();
        const nativeDuration = Number(endTime - startTime) / 1000000; // 나노초 → 밀리초
        
        console.log(`C++ Native Addon: ${iterations}번 호출, ${nativeDuration.toFixed(2)}ms`);
        
        // JavaScript 동등한 작업
        const jsStartTime = process.hrtime.bigint();
        
        for (let i = 0; i < iterations; i++) {
            const result = i + (i + 1); // 동등한 JavaScript 계산
        }
        
        const jsEndTime = process.hrtime.bigint();
        const jsDuration = Number(jsEndTime - jsStartTime) / 1000000;
        
        console.log(`JavaScript: ${iterations}번 호출, ${jsDuration.toFixed(2)}ms`);
        console.log(`성능 비율: Native Addon은 JavaScript의 ${(nativeDuration / jsDuration).toFixed(2)}배 시간 소요`);
        
        performanceTimer.stop();
        
        // 메모리 사용량 체크
        const memUsage = process.memoryUsage();
        console.log('\n--- 메모리 사용량 ---');
        console.log(`RSS: ${(memUsage.rss / 1024 / 1024).toFixed(2)} MB`);
        console.log(`Heap Used: ${(memUsage.heapUsed / 1024 / 1024).toFixed(2)} MB`);
        console.log(`Heap Total: ${(memUsage.heapTotal / 1024 / 1024).toFixed(2)} MB`);
        
        // 전체 시간 측정 종료
        timer.stop();
        
        // 학습 완료 메시지
        console.log('\n=== 2단계 학습 성과 ===');
        console.log('✅ C++ Native Addon 빌드 및 로드');
        console.log('✅ JavaScript ↔ C++ 데이터 교환');
        console.log('✅ 다양한 데이터 타입 처리 (숫자, 문자열, 객체, 배열)');
        console.log('✅ 에러 핸들링 및 타입 검증');
        console.log('✅ 성능 측정 및 비교');
        
        logger.info('🎉 RODI 2단계 Native Addon 예제 완료');
        
        if (nativeAddon.isNativeAddonLoaded()) {
            console.log('\n🚀 축하합니다! 2단계 완료 조건 달성!');
            console.log('   다음 단계: 3단계-Core-Framework (상대적으로 안전한 구간)');
        } else {
            console.log('\n⚠️ Native Addon이 Mock 모드로 실행됨');
            console.log('   npm run build-native 명령어로 C++ 빌드 필요');
            console.log('   또는 비상 계획: Mock으로 3-7단계 진행 후 재도전');
        }
        
    } catch (error) {
        logger.error('Native Addon 예제 실행 중 오류:', error);
        console.error('❌ 예제 실행 실패:', error.message);
        console.log('\n🆘 문제 해결 방법:');
        console.log('1. npm run check-env (환경 검증)');
        console.log('2. npm run build-native (C++ 빌드)');
        console.log('3. TROUBLESHOOTING.md 문서 참조');
        process.exit(1);
    }
}

// 예제 실행
if (require.main === module) {
    runNativeAddonExample();
}