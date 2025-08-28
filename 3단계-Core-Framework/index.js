// index.js - RODI 3단계 메인 진입점 (1-2단계 기능 + Core Framework)
const winston = require('winston');
const config = require('./src/config');
const utils = require('./src/utils');

// 2단계 Native Addon
const nativeAddon = require('./src/native/hello');

// 3단계 Core Framework (새로운 기능)
const { initializeCoreFramework } = require('./src/common/core-framework');

// Winston 로거 설정 (1단계와 동일)
const logger = winston.createLogger({
    level: config.logLevel,
    format: winston.format.combine(
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        winston.format.printf(info => {
            return `[${info.timestamp}] ${info.level.toUpperCase()}: ${info.message}`;
        })
    ),
    transports: [
        new winston.transports.Console(),
        new winston.transports.File({ filename: 'app.log' })
    ]
});

// 글로벌 로거 설정 (RODI 패턴)
global.$logger = logger;

async function main() {
    logger.info('RODI 3단계 메인 애플리케이션 시작 (Core Framework 포함)');
    logger.info(`애플리케이션 이름: ${config.appName}`);
    logger.info(`로그 레벨: ${config.logLevel}`);
    
    // 1단계 기능 테스트
    const testMessage = utils.formatMessage('3단계 테스트', 'SUCCESS');
    logger.info(testMessage);
    
    const currentTime = utils.getCurrentTime();
    logger.info(`현재 시간: ${currentTime}`);
    
    // 2단계 Native Addon 기능 테스트
    try {
        logger.info('--- Native Addon 테스트 ---');
        const addonStatus = nativeAddon.getAddonStatus();
        logger.info(`Native Addon 로드: ${addonStatus.loaded ? '✅ 성공' : '⚠️ Mock'}`);
        
        const helloResult = nativeAddon.hello();
        logger.info(`Hello 결과: ${helloResult}`);
        
    } catch (error) {
        logger.error('Native Addon 테스트 중 오류:', error.message);
    }
    
    // 3단계 Core Framework 기능 테스트 (새로운!)
    try {
        logger.info('--- Core Framework 테스트 시작 ---');
        
        // Core Framework 초기화
        const coreFramework = await initializeCoreFramework({
            logLevel: config.logLevel,
            enableGlobalObjects: true,
            autoStart: true
        });
        
        logger.info('✅ Core Framework 초기화 및 시작 완료');
        logger.info(`상태: 초기화됨=${coreFramework.isInitialized}, 시작됨=${coreFramework.isStarted}`);
        
        // 글로벌 객체 확인
        logger.info(`글로벌 객체 확인: EventAggregator=${!!global.$eventAggregator}, ServiceContainer=${!!global.$serviceContainer}`);
        
        // 간단한 이벤트 테스트
        if (global.$eventAggregator) {
            global.$eventAggregator.subscribe('test.event', (data) => {
                logger.info(`이벤트 수신: ${data.message}`);
            });
            
            global.$eventAggregator.publish('test.event', {
                message: '3단계 메인에서 발행한 테스트 이벤트'
            });
        }
        
        // TGOS_CODES 테스트
        if (global.TGOS_CODES) {
            logger.info(`TGOS_CODES 테스트: SUCCESS=${TGOS_CODES.SUCCESS}, ERROR_GENERAL=${TGOS_CODES.ERROR_GENERAL}`);
        }
        
        logger.info('--- Core Framework 테스트 완료 ---');
        
    } catch (error) {
        logger.error('Core Framework 테스트 중 오류:', error.message);
        logger.info('Core Framework 없이 계속 진행');
    }
    
    logger.info('3단계 메인 애플리케이션 완료');
    logger.info('다음 단계: 4단계-Robot-API (⚠️ 고위험 구간)');
}

// 에러 핸들링 (1-2단계와 동일)
process.on('unhandledRejection', (reason, promise) => {
    logger.error('처리되지 않은 Promise 거부:', reason);
});

process.on('uncaughtException', (error) => {
    logger.error('처리되지 않은 예외:', error);
    process.exit(1);
});

// 메인 함수 실행
if (require.main === module) {
    main().catch(console.error);
}

module.exports = {
    main,
    logger,
    nativeAddon,                    // 2단계에서 추가
    initializeCoreFramework        // 3단계에서 추가
};