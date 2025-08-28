// index.js - RODI 4단계 메인 진입점 (1-3단계 기능 + Robot API)
const winston = require('winston');
const config = require('./src/config');
const utils = require('./src/utils');

// 2단계 Native Addon
const nativeAddon = require('./src/native/hello');

// 3단계 Core Framework
const { initializeCoreFramework } = require('./src/common/core-framework');

// 4단계 Robot API (새로운 기능!)
const { RobotAPI, RobotService } = require('./src/robot-api');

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
    logger.info('RODI 4단계 메인 애플리케이션 시작 (Robot API 포함)');
    logger.info(`애플리케이션 이름: ${config.appName}`);
    logger.info(`로그 레벨: ${config.logLevel}`);
    
    // 1단계 기능 테스트
    const testMessage = utils.formatMessage('4단계 테스트', 'SUCCESS');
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
    
    // 4단계 Robot API 기능 테스트 (새로운!)
    try {
        logger.info('--- Robot API 테스트 시작 ---');
        
        // Robot API 초기화
        const robot = new RobotAPI();
        const initResult = await robot.init();
        logger.info(`Robot API 초기화: ${initResult ? '✅ 성공' : '❌ 실패'}`);
        
        const robotInfo = robot.getInfo();
        logger.info(`Robot API 정보: ${robotInfo.version} (${robotInfo.mockMode ? 'Mock' : 'Native'} 모드)`);
        
        if (initResult) {
            // 완료 조건 테스트: 가상 로봇 이동 API 호출 및 응답 확인
            logger.info('📍 완료 조건 테스트: 가상 로봇 이동 API 호출');
            
            // 1. 초기 위치 확인
            let position = robot.getCurrentPosition();
            logger.info(`초기 위치: (${position.x}, ${position.y}, ${position.z})`);
            
            // 2. 가상 로봇 이동 API 호출
            logger.info('로봇 이동 중...');
            const moveResult = await robot.moveToPosition({x: 100, y: 200, z: 50}, 400);
            logger.info(`이동 결과: ${moveResult ? '성공' : '실패'}`);
            
            // 3. 응답 확인
            position = robot.getCurrentPosition();
            logger.info(`이동 후 위치: (${position.x}, ${position.y}, ${position.z})`);
            
            // 완료 조건 달성 여부 확인
            const isPositionCorrect = (position.x === 100 && position.y === 200 && position.z === 50);
            if (moveResult && isPositionCorrect) {
                logger.info('🎉 4단계 완료 조건 달성: 가상 로봇 이동 API 호출 및 응답 확인 성공!');
            } else {
                logger.warn('⚠️ 4단계 완료 조건 미달성');
            }
            
            // 추가 기능 테스트
            logger.info('추가 기능 테스트...');
            const status = robot.getStatus();
            logger.info(`로봇 상태: ${status.status}, 진행률: ${status.progress}%`);
            
            // 홈으로 복귀
            const homeResult = await robot.resetToHome();
            logger.info(`홈 복귀: ${homeResult ? '성공' : '실패'}`);
            
            position = robot.getCurrentPosition();
            logger.info(`홈 복귀 후 위치: (${position.x}, ${position.y}, ${position.z})`);
        }
        
        logger.info('--- Robot API 테스트 완료 ---');
        
    } catch (error) {
        logger.error('Robot API 테스트 중 오류:', error.message);
    }
    
    // Core Framework와 Robot API 통합 테스트
    if (global.$eventAggregator) {
        try {
            logger.info('--- Core Framework + Robot API 통합 테스트 ---');
            
            const robotService = new RobotService();
            const serviceInit = await robotService.initializeService({
                logger: global.$logger,
                eventAggregator: global.$eventAggregator
            });
            
            logger.info(`RobotService 초기화: ${serviceInit ? '✅ 성공' : '❌ 실패'}`);
            
            if (serviceInit) {
                // 이벤트 구독
                global.$eventAggregator.subscribe('robot:position:changed', (data) => {
                    logger.info(`🤖 [Event] 로봇 위치 변경: (${data.newPosition.x}, ${data.newPosition.y}, ${data.newPosition.z})`);
                });
                
                // RobotService를 통한 이동 (이벤트 발행됨)
                logger.info('RobotService를 통한 이동 테스트...');
                await robotService.moveToPosition({x: 75, y: 125, z: 25}, 300);
                
                const serviceInfo = robotService.getServiceInfo();
                logger.info(`RobotService 정보: ${serviceInfo.serviceName}, 지원 이벤트: ${serviceInfo.supportedEvents.length}개`);
            }
            
            logger.info('--- 통합 테스트 완료 ---');
            
        } catch (error) {
            logger.error('통합 테스트 중 오류:', error.message);
        }
    }
    
    logger.info('4단계 메인 애플리케이션 완료');
    logger.info('다음 단계: 5단계-Script-Interpreter');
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
    initializeCoreFramework,        // 3단계에서 추가
    RobotAPI,                      // 4단계에서 추가
    RobotService                   // 4단계에서 추가
};