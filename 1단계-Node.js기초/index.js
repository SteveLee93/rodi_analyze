// index.js - RODI 1단계 메인 진입점
const winston = require('winston');
const config = require('./src/config');
const utils = require('./src/utils');

// Winston 로거 설정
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
    logger.info('RODI 1단계 메인 애플리케이션 시작');
    logger.info(`애플리케이션 이름: ${config.appName}`);
    logger.info(`로그 레벨: ${config.logLevel}`);
    
    // 유틸리티 함수 테스트
    const testMessage = utils.formatMessage('1단계 테스트', 'SUCCESS');
    logger.info(testMessage);
    
    // 현재 시간 출력
    const currentTime = utils.getCurrentTime();
    logger.info(`현재 시간: ${currentTime}`);
    
    logger.info('1단계 메인 애플리케이션 완료');
}

// 에러 핸들링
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
    logger
};