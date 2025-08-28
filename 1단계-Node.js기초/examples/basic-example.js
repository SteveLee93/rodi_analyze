// examples/basic-example.js - RODI 1단계 기본 예제

console.log('🚀 RODI 1단계 학습 예제 시작\n');

// 메인 애플리케이션 모듈 import
const { main, logger } = require('../index');
const config = require('../src/config');
const utils = require('../src/utils');

async function runBasicExample() {
    try {
        // 설정 정보 출력
        config.printConfig();
        console.log('');
        
        // 성능 측정 시작
        const timer = new utils.PerformanceTimer('1단계 예제 실행');
        
        // 로거 테스트
        logger.info('RODI 1단계 학습 시작');
        logger.info('Winston 로거가 초기화되었습니다.');
        
        // 다양한 로그 레벨 테스트
        logger.debug('디버그 메시지 예제');
        logger.warn('경고 메시지 예제');
        logger.error('에러 메시지 예제 (테스트용)');
        
        // 유틸리티 함수 테스트
        const messages = [
            utils.formatMessage('시스템 초기화', 'SUCCESS'),
            utils.formatMessage('사용자 로그인', 'INFO'),
            utils.formatMessage('메모리 부족', 'WARNING'),
            utils.formatMessage('데이터베이스 연결 실패', 'ERROR')
        ];
        
        messages.forEach(msg => logger.info(msg));
        
        // 시간 관련 테스트
        logger.info(`현재 시간: ${utils.getCurrentTime()}`);
        
        // 객체 직렬화 테스트
        const testData = {
            stage: 1,
            name: 'Node.js 기초',
            features: ['Winston 로깅', '설정 관리', '유틸리티 함수'],
            timestamp: new Date(),
            config: {
                logLevel: config.logLevel,
                environment: config.nodeEnv
            }
        };
        
        logger.info('테스트 데이터:');
        logger.info(utils.safeStringify(testData));
        
        // 비동기 작업 시뮬레이션
        logger.info('비동기 작업 시뮬레이션 시작...');
        await utils.delay(1000);
        logger.info('비동기 작업 완료');
        
        // 모듈 정보 출력
        utils.printModuleInfo('Config');
        utils.printModuleInfo('Utils');
        utils.printModuleInfo('Logger');
        
        // 성능 측정 종료
        timer.stop();
        
        // 완료 메시지
        logger.info('🎉 1단계 완료 조건 달성!');
        logger.info('다음 단계: 2단계-Native-Addon기초 (⚠️ 고위험 구간)');
        
        console.log('\n✅ 1단계 학습 완료!');
        console.log('   로그 파일 위치: ./app.log');
        console.log('   다음 단계로 진행하세요.');
        
    } catch (error) {
        logger.error('예제 실행 중 오류 발생:', error);
        console.error('❌ 예제 실행 실패:', error.message);
        process.exit(1);
    }
}

// 예제 실행
if (require.main === module) {
    runBasicExample();
}