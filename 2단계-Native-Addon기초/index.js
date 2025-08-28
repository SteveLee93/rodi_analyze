// index.js - RODI 2단계 메인 진입점 (1단계 기능 + Native Addon)
const winston = require('winston');
const config = require('./src/config');
const utils = require('./src/utils');

// Native Addon 추가 (2단계 새로운 기능)
const nativeAddon = require('./src/native/hello');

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

function main() {
    logger.info('RODI 2단계 메인 애플리케이션 시작 (Native Addon 포함)');
    logger.info(`애플리케이션 이름: ${config.appName}`);
    logger.info(`로그 레벨: ${config.logLevel}`);
    
    // 1단계 기능 테스트
    const testMessage = utils.formatMessage('2단계 테스트', 'SUCCESS');
    logger.info(testMessage);
    
    const currentTime = utils.getCurrentTime();
    logger.info(`현재 시간: ${currentTime}`);
    
    // 2단계 Native Addon 기능 테스트
    try {
        logger.info('--- Native Addon 테스트 시작 ---');
        
        // Native Addon 상태 확인
        const addonStatus = nativeAddon.getAddonStatus();
        logger.info(`Native Addon 로드: ${addonStatus.loaded ? '✅ 성공' : '⚠️ Mock'}`);
        logger.info(`버전: ${addonStatus.version}`);
        
        // 기본 함수 테스트
        const helloResult = nativeAddon.hello();
        logger.info(`Hello 결과: ${helloResult}`);
        
        // 계산 함수 테스트
        const addResult = nativeAddon.add(15, 25);
        logger.info(`Add 결과: 15 + 25 = ${addResult}`);
        
        // 완료 조건 확인
        if (helloResult.includes('Hello from C++')) {
            logger.info('🎉 2단계 완료 조건 달성: C++ Native Addon 성공!');
        } else {
            logger.warn('Native Addon이 Mock 모드로 실행 중');
        }
        
        logger.info('--- Native Addon 테스트 완료 ---');
        
    } catch (error) {
        logger.error('Native Addon 테스트 중 오류:', error.message);
        logger.info('비상 계획: Mock 모드로 계속 진행');
    }
    
    logger.info('2단계 메인 애플리케이션 완료');
    logger.info('다음 단계: 3단계-Core-Framework');
}

// 에러 핸들링 (1단계와 동일)
process.on('unhandledRejection', (reason, promise) => {
    logger.error('처리되지 않은 Promise 거부:', reason);
});

process.on('uncaughtException', (error) => {
    logger.error('처리되지 않은 예외:', error);
    process.exit(1);
});

// 메인 함수 실행
if (require.main === module) {
    main();
}

module.exports = {
    main,
    logger,
    nativeAddon  // 2단계에서 추가된 export
};