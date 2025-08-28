// rodi-control-svc.js - RODI 로봇 제어 서비스
// 로봇 제어 로직과 스크립트 실행을 담당하는 마이크로서비스

const winston = require('winston');
const EventEmitter = require('eventemitter3');

// Core Framework 및 Robot API 로드
const { initializeCoreFramework } = require('../src/common/core-framework');
const { RobotService } = require('../src/robot-api');
const RODIScriptInterpreter = require('../src/common/script-interpreter');

/**
 * RODI 로봇 제어 서비스
 * 로봇 제어와 스크립트 실행을 담당
 */
class RODIControlService {
    constructor(options = {}) {
        this.options = {
            serviceName: 'rodi-control-svc',
            logLevel: options.logLevel || 'info',
            brokerHost: options.brokerHost || 'localhost',
            brokerPort: options.brokerPort || 1883,
            ...options
        };
        
        this.isRunning = false;
        this.robotService = null;
        this.scriptInterpreter = null;
        this.eventEmitter = new EventEmitter();
        
        // 메시지 통계
        this.messageStats = {
            received: 0,
            processed: 0,
            errors: 0
        };
        
        // 로거 설정
        this.logger = winston.createLogger({
            level: this.options.logLevel,
            format: winston.format.combine(
                winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
                winston.format.printf(info => {
                    return `[${info.timestamp}] [CONTROL] ${info.level.toUpperCase()}: ${info.message}`;
                })
            ),
            transports: [
                new winston.transports.Console(),
                new winston.transports.File({ filename: 'control-service.log' })
            ]
        });
    }
    
    /**
     * 서비스 시작
     */
    async start() {
        try {
            this.logger.info('RODI 제어 서비스 시작 중...');
            this.startTime = new Date();
            
            // Core Framework 초기화
            await this.initializeCoreFramework();
            
            // Robot Service 초기화
            await this.initializeRobotService();
            
            // Script Interpreter 초기화
            await this.initializeScriptInterpreter();
            
            // 메시지 브로커 연결 시뮬레이션
            await this.connectToBroker();
            
            // 메시지 처리 시작
            this.startMessageProcessing();
            
            this.isRunning = true;
            this.logger.info('✅ RODI 제어 서비스 시작 완료');
            
            return true;
            
        } catch (error) {
            this.logger.error('제어 서비스 시작 실패:', error.message);
            return false;
        }
    }
    
    /**
     * Core Framework 초기화
     */
    async initializeCoreFramework() {
        this.logger.info('Core Framework 초기화 중...');
        
        const coreFramework = await initializeCoreFramework({
            logLevel: this.options.logLevel,
            enableGlobalObjects: true,
            autoStart: true
        });
        
        this.coreFramework = coreFramework;
        this.logger.info('Core Framework 초기화 완료');
    }
    
    /**
     * Robot Service 초기화
     */
    async initializeRobotService() {
        this.logger.info('Robot Service 초기화 중...');
        
        this.robotService = new RobotService();
        await this.robotService.initializeService({
            logger: this.logger,
            eventAggregator: global.$eventAggregator
        });
        
        // 로봇 이벤트 구독
        if (global.$eventAggregator) {
            global.$eventAggregator.subscribe('robot:position:changed', (data) => {
                this.handleRobotPositionChange(data);
            });
            
            global.$eventAggregator.subscribe('robot:status:changed', (data) => {
                this.handleRobotStatusChange(data);
            });
        }
        
        this.logger.info('Robot Service 초기화 완료');
    }
    
    /**
     * Script Interpreter 초기화
     */
    async initializeScriptInterpreter() {
        this.logger.info('Script Interpreter 초기화 중...');
        
        this.scriptInterpreter = new RODIScriptInterpreter({
            enableDebugMode: true,
            enableRobotAPI: true,
            maxExecutionTime: 30000,
            logger: this.logger
        });
        
        await this.scriptInterpreter.initialize({
            robotService: this.robotService
        });
        
        this.logger.info('Script Interpreter 초기화 완료');
    }
    
    /**
     * 브로커 연결 시뮬레이션
     */
    async connectToBroker() {
        this.logger.info(`브로커 연결 중... (${this.options.brokerHost}:${this.options.brokerPort})`);
        
        // 실제 구현에서는 MQTT 클라이언트 연결
        this.brokerConnection = {
            connected: true,
            topics: [
                'rodi/robot/command',
                'rodi/script/execute',
                'rodi/service/heartbeat'
            ]
        };
        
        this.logger.info('브로커 연결 완료');
    }
    
    /**
     * 메시지 처리 시작
     */
    startMessageProcessing() {
        // 주기적 헬스체크
        this.healthCheckInterval = setInterval(() => {
            this.sendHealthCheck();
        }, 10000); // 10초마다
        
        // 데모 메시지 처리 시뮬레이션
        this.startDemoMessageProcessing();
        
        this.logger.info('메시지 처리 시작');
    }
    
    /**
     * 데모 메시지 처리 시뮬레이션
     */
    startDemoMessageProcessing() {
        // 5초 후 데모 로봇 명령 처리
        setTimeout(() => {
            this.processRobotCommand({
                command: 'moveToPosition',
                params: {
                    position: { x: 100, y: 150, z: 75 },
                    speed: 300
                },
                requestId: 'demo-001'
            });
        }, 5000);
        
        // 10초 후 데모 스크립트 실행
        setTimeout(() => {
            const demoScript = `
// 데모 로봇 제어 스크립트
log("마이크로서비스 데모 스크립트 시작");

const currentPos = robot.getCurrentPosition();
log("현재 위치:", JSON.stringify(currentPos));

await robot.moveToPosition({x: 200, y: 250, z: 100}, 400);
log("로봇 이동 완료");

const newPos = robot.getCurrentPosition();
log("새로운 위치:", JSON.stringify(newPos));
log("마이크로서비스 데모 완료");
            `;
            
            this.processScriptExecution({
                script: demoScript,
                requestId: 'script-demo-001'
            });
        }, 10000);
    }
    
    /**
     * 로봇 명령 처리
     */
    async processRobotCommand(message) {
        try {
            this.messageStats.received++;
            this.logger.info(`로봇 명령 수신: ${message.command} (ID: ${message.requestId})`);
            
            let result;
            
            switch (message.command) {
                case 'moveToPosition':
                    result = await this.robotService.moveToPosition(
                        message.params.position,
                        message.params.speed
                    );
                    break;
                    
                case 'getCurrentPosition':
                    result = this.robotService.getCurrentPosition();
                    break;
                    
                case 'getStatus':
                    result = this.robotService.getStatus();
                    break;
                    
                case 'resetToHome':
                    result = await this.robotService.resetToHome();
                    break;
                    
                default:
                    throw new Error(`지원되지 않는 명령: ${message.command}`);
            }
            
            // 응답 메시지 발행 (실제로는 브로커로 전송)
            const response = {
                requestId: message.requestId,
                command: message.command,
                success: true,
                result: result,
                timestamp: new Date().toISOString(),
                service: this.options.serviceName
            };
            
            this.publishResponse('rodi/robot/response', response);
            this.messageStats.processed++;
            
            this.logger.info(`로봇 명령 처리 완료: ${message.command} (ID: ${message.requestId})`);
            
        } catch (error) {
            this.messageStats.errors++;
            this.logger.error(`로봇 명령 처리 실패: ${error.message}`);
            
            // 에러 응답
            const errorResponse = {
                requestId: message.requestId,
                command: message.command,
                success: false,
                error: error.message,
                timestamp: new Date().toISOString(),
                service: this.options.serviceName
            };
            
            this.publishResponse('rodi/robot/error', errorResponse);
        }
    }
    
    /**
     * 스크립트 실행 처리
     */
    async processScriptExecution(message) {
        try {
            this.messageStats.received++;
            this.logger.info(`스크립트 실행 요청 수신 (ID: ${message.requestId})`);
            
            const result = await this.scriptInterpreter.runScript(message.script);
            
            // 응답 메시지 발행
            const response = {
                requestId: message.requestId,
                success: result.success,
                executionTime: result.totalExecutionTime,
                result: result.success ? {
                    parseResult: result.parseResult,
                    analysisResult: result.analysisResult
                } : null,
                error: result.success ? null : result.error,
                timestamp: new Date().toISOString(),
                service: this.options.serviceName
            };
            
            this.publishResponse('rodi/script/response', response);
            this.messageStats.processed++;
            
            this.logger.info(`스크립트 실행 완료 (ID: ${message.requestId}): ${result.success ? '성공' : '실패'}`);
            
        } catch (error) {
            this.messageStats.errors++;
            this.logger.error(`스크립트 실행 실패: ${error.message}`);
            
            const errorResponse = {
                requestId: message.requestId,
                success: false,
                error: error.message,
                timestamp: new Date().toISOString(),
                service: this.options.serviceName
            };
            
            this.publishResponse('rodi/script/error', errorResponse);
        }
    }
    
    /**
     * 로봇 위치 변경 처리
     */
    handleRobotPositionChange(data) {
        this.logger.info(`로봇 위치 변경: (${data.newPosition.x}, ${data.newPosition.y}, ${data.newPosition.z})`);
        
        // 브로커로 위치 정보 발행
        this.publishResponse('rodi/robot/position', {
            position: data.newPosition,
            previousPosition: data.oldPosition,
            timestamp: new Date().toISOString(),
            service: this.options.serviceName
        });
    }
    
    /**
     * 로봇 상태 변경 처리
     */
    handleRobotStatusChange(data) {
        this.logger.info(`로봇 상태 변경: ${data.newStatus}`);
        
        // 브로커로 상태 정보 발행
        this.publishResponse('rodi/robot/status', {
            status: data.newStatus,
            previousStatus: data.oldStatus,
            timestamp: new Date().toISOString(),
            service: this.options.serviceName
        });
    }
    
    /**
     * 응답 메시지 발행 (시뮬레이션)
     */
    publishResponse(topic, message) {
        // 실제 구현에서는 MQTT 브로커로 메시지 발행
        this.logger.debug(`메시지 발행: ${topic}`);
        this.eventEmitter.emit('message:published', { topic, message });
    }
    
    /**
     * 헬스체크 발송
     */
    sendHealthCheck() {
        const healthData = {
            service: this.options.serviceName,
            status: 'healthy',
            uptime: Date.now() - this.startTime.getTime(),
            messageStats: this.messageStats,
            robotConnected: this.robotService ? true : false,
            scriptInterpreterReady: this.scriptInterpreter ? true : false
        };
        
        this.publishResponse('rodi/service/heartbeat', healthData);
    }
    
    /**
     * 서비스 상태 조회
     */
    getServiceStatus() {
        return {
            service: this.options.serviceName,
            isRunning: this.isRunning,
            startTime: this.startTime,
            uptime: this.isRunning ? Date.now() - this.startTime.getTime() : 0,
            messageStats: this.messageStats,
            robotService: this.robotService ? 'connected' : 'disconnected',
            scriptInterpreter: this.scriptInterpreter ? 'ready' : 'not ready',
            brokerConnection: this.brokerConnection ? 'connected' : 'disconnected'
        };
    }
    
    /**
     * 서비스 중지
     */
    async stop() {
        try {
            this.logger.info('RODI 제어 서비스 중지 중...');
            
            // 간격 타이머 정리
            if (this.healthCheckInterval) {
                clearInterval(this.healthCheckInterval);
            }
            
            // 최종 상태 발행
            this.publishResponse('rodi/service/shutdown', {
                service: this.options.serviceName,
                timestamp: new Date().toISOString()
            });
            
            this.isRunning = false;
            this.logger.info('✅ RODI 제어 서비스 중지 완료');
            
        } catch (error) {
            this.logger.error('제어 서비스 중지 중 오류:', error.message);
        }
    }
}

/**
 * 메인 실행 함수
 */
async function main() {
    console.log('=== RODI 제어 서비스 시작 ===\n');
    
    const controlService = new RODIControlService({
        logLevel: 'info',
        brokerHost: 'localhost',
        brokerPort: 1883
    });
    
    // 서비스 시작
    const started = await controlService.start();
    
    if (started) {
        // 15초 후 상태 출력
        setTimeout(() => {
            const status = controlService.getServiceStatus();
            console.log('\n=== 제어 서비스 상태 ===');
            console.log(`상태: ${status.isRunning ? '실행 중' : '중지됨'}`);
            console.log(`업타임: ${Math.round(status.uptime / 1000)}초`);
            console.log(`처리된 메시지: ${status.messageStats.processed}개`);
            console.log(`로봇 서비스: ${status.robotService}`);
            console.log(`스크립트 인터프리터: ${status.scriptInterpreter}`);
        }, 15000);
    }
    
    // 종료 처리
    process.on('SIGINT', async () => {
        console.log('\n제어 서비스 종료 중...');
        await controlService.stop();
        process.exit(0);
    });
}

// 직접 실행 시
if (require.main === module) {
    main().catch(console.error);
}

module.exports = RODIControlService;