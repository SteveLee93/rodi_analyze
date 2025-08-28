// rodi-broker-svc.js - RODI 메시지 브로커 서비스
// 마이크로서비스 간 통신을 중개하는 MQTT 기반 메시지 브로커

const winston = require('winston');
const mqtt = require('mqtt');
const EventEmitter = require('eventemitter3');

/**
 * RODI 메시지 브로커 서비스
 * MQTT 기반 마이크로서비스 간 통신 중개
 */
class RODIBrokerService {
    constructor(options = {}) {
        this.options = {
            port: options.port || 1883,
            host: options.host || 'localhost',
            logLevel: options.logLevel || 'info',
            ...options
        };
        
        this.isRunning = false;
        this.connectedClients = new Map();
        this.messageHistory = [];
        
        // 이벤트 에미터
        this.eventEmitter = new EventEmitter();
        
        // 로거 설정
        this.logger = winston.createLogger({
            level: this.options.logLevel,
            format: winston.format.combine(
                winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
                winston.format.printf(info => {
                    return `[${info.timestamp}] [BROKER] ${info.level.toUpperCase()}: ${info.message}`;
                })
            ),
            transports: [
                new winston.transports.Console(),
                new winston.transports.File({ filename: 'broker-service.log' })
            ]
        });
        
        // MQTT 브로커 (내장형)
        this.broker = null;
        this.setupInternalBroker();
    }
    
    /**
     * 내장형 MQTT 브로커 설정
     */
    setupInternalBroker() {
        // 간단한 내장형 브로커 구현
        this.internalBroker = {
            topics: new Map(),
            clients: new Map(),
            messageId: 0
        };
        
        this.logger.info('내장형 MQTT 브로커 설정 완료');
    }
    
    /**
     * 브로커 서비스 시작
     */
    async start() {
        try {
            this.logger.info(`RODI 브로커 서비스 시작 중... (포트: ${this.options.port})`);
            
            // 서비스 상태 설정
            this.isRunning = true;
            this.startTime = new Date();
            
            // 토픽 초기 설정
            this.setupDefaultTopics();
            
            // 메시지 처리 시작
            this.startMessageProcessing();
            
            this.logger.info('✅ RODI 브로커 서비스 시작 완료');
            this.eventEmitter.emit('service:started', {
                service: 'rodi-broker-svc',
                port: this.options.port,
                timestamp: this.startTime
            });
            
            return true;
            
        } catch (error) {
            this.logger.error('브로커 서비스 시작 실패:', error.message);
            return false;
        }
    }
    
    /**
     * 기본 토픽 설정
     */
    setupDefaultTopics() {
        const defaultTopics = [
            'rodi/robot/command',      // 로봇 제어 명령
            'rodi/robot/status',       // 로봇 상태 정보
            'rodi/robot/position',     // 로봇 위치 정보
            'rodi/service/heartbeat',  // 서비스 헬스체크
            'rodi/system/broadcast',   // 시스템 브로드캐스트
            'rodi/data/sync'          // 데이터 동기화
        ];
        
        defaultTopics.forEach(topic => {
            this.internalBroker.topics.set(topic, new Set());
            this.logger.info(`기본 토픽 설정: ${topic}`);
        });
    }
    
    /**
     * 메시지 처리 시작
     */
    startMessageProcessing() {
        // 주기적 헬스체크
        this.healthCheckInterval = setInterval(() => {
            this.publishHealthCheck();
        }, 10000); // 10초마다
        
        this.logger.info('메시지 처리 시작');
    }
    
    /**
     * 클라이언트 연결 처리
     */
    handleClientConnection(clientId, clientInfo) {
        this.connectedClients.set(clientId, {
            id: clientId,
            connectTime: new Date(),
            ...clientInfo
        });
        
        this.logger.info(`클라이언트 연결: ${clientId}`);
        
        // 연결 환영 메시지
        this.publishMessage('rodi/system/broadcast', {
            type: 'client_connected',
            clientId: clientId,
            timestamp: new Date().toISOString()
        });
    }
    
    /**
     * 클라이언트 연결 해제
     */
    handleClientDisconnection(clientId) {
        if (this.connectedClients.has(clientId)) {
            this.connectedClients.delete(clientId);
            this.logger.info(`클라이언트 연결 해제: ${clientId}`);
            
            this.publishMessage('rodi/system/broadcast', {
                type: 'client_disconnected',
                clientId: clientId,
                timestamp: new Date().toISOString()
            });
        }
    }
    
    /**
     * 메시지 발행
     */
    publishMessage(topic, message) {
        const messageData = {
            id: ++this.internalBroker.messageId,
            topic: topic,
            payload: message,
            timestamp: new Date().toISOString(),
            sender: 'rodi-broker-svc'
        };
        
        // 토픽 구독자들에게 메시지 전달
        if (this.internalBroker.topics.has(topic)) {
            const subscribers = this.internalBroker.topics.get(topic);
            subscribers.forEach(subscriber => {
                // 실제 구현에서는 여기서 클라이언트에게 메시지 전송
                this.logger.debug(`메시지 전달: ${topic} -> ${subscriber}`);
            });
        }
        
        // 메시지 히스토리 저장
        this.messageHistory.push(messageData);
        if (this.messageHistory.length > 1000) {
            this.messageHistory.shift(); // 오래된 메시지 제거
        }
        
        // 이벤트 발행
        this.eventEmitter.emit('message:published', messageData);
        
        this.logger.info(`메시지 발행: ${topic} (ID: ${messageData.id})`);
        return messageData;
    }
    
    /**
     * 토픽 구독
     */
    subscribeToTopic(clientId, topic) {
        if (!this.internalBroker.topics.has(topic)) {
            this.internalBroker.topics.set(topic, new Set());
        }
        
        this.internalBroker.topics.get(topic).add(clientId);
        this.logger.info(`토픽 구독: ${clientId} -> ${topic}`);
        
        return true;
    }
    
    /**
     * 토픽 구독 해제
     */
    unsubscribeFromTopic(clientId, topic) {
        if (this.internalBroker.topics.has(topic)) {
            this.internalBroker.topics.get(topic).delete(clientId);
            this.logger.info(`토픽 구독 해제: ${clientId} -> ${topic}`);
        }
        
        return true;
    }
    
    /**
     * 헬스체크 발행
     */
    publishHealthCheck() {
        const healthData = {
            service: 'rodi-broker-svc',
            status: 'healthy',
            uptime: Date.now() - this.startTime.getTime(),
            connectedClients: this.connectedClients.size,
            totalMessages: this.messageHistory.length,
            topics: Array.from(this.internalBroker.topics.keys())
        };
        
        this.publishMessage('rodi/service/heartbeat', healthData);
    }
    
    /**
     * 서비스 상태 조회
     */
    getServiceStatus() {
        return {
            service: 'rodi-broker-svc',
            isRunning: this.isRunning,
            startTime: this.startTime,
            uptime: this.isRunning ? Date.now() - this.startTime.getTime() : 0,
            connectedClients: this.connectedClients.size,
            totalMessages: this.messageHistory.length,
            topics: Array.from(this.internalBroker.topics.keys()),
            port: this.options.port
        };
    }
    
    /**
     * 메시지 통계
     */
    getMessageStats() {
        const topicStats = {};
        this.messageHistory.forEach(msg => {
            topicStats[msg.topic] = (topicStats[msg.topic] || 0) + 1;
        });
        
        return {
            totalMessages: this.messageHistory.length,
            topicStats: topicStats,
            recentMessages: this.messageHistory.slice(-10)
        };
    }
    
    /**
     * 브로커 서비스 중지
     */
    async stop() {
        try {
            this.logger.info('RODI 브로커 서비스 중지 중...');
            
            // 간격 타이머 정리
            if (this.healthCheckInterval) {
                clearInterval(this.healthCheckInterval);
            }
            
            // 최종 브로드캐스트
            this.publishMessage('rodi/system/broadcast', {
                type: 'broker_shutdown',
                timestamp: new Date().toISOString()
            });
            
            this.isRunning = false;
            this.logger.info('✅ RODI 브로커 서비스 중지 완료');
            
        } catch (error) {
            this.logger.error('브로커 서비스 중지 중 오류:', error.message);
        }
    }
}

/**
 * 메인 실행 함수
 */
async function main() {
    console.log('=== RODI 브로커 서비스 시작 ===\n');
    
    const brokerService = new RODIBrokerService({
        port: 1883,
        logLevel: 'info'
    });
    
    // 서비스 시작
    const started = await brokerService.start();
    
    if (started) {
        // 데모 메시지 발행
        setTimeout(() => {
            brokerService.publishMessage('rodi/system/broadcast', {
                type: 'demo_message',
                content: '브로커 서비스 데모 메시지입니다.',
                timestamp: new Date().toISOString()
            });
        }, 2000);
        
        // 5초 후 상태 출력
        setTimeout(() => {
            const status = brokerService.getServiceStatus();
            console.log('\n=== 브로커 서비스 상태 ===');
            console.log(`상태: ${status.isRunning ? '실행 중' : '중지됨'}`);
            console.log(`업타임: ${Math.round(status.uptime / 1000)}초`);
            console.log(`메시지 수: ${status.totalMessages}개`);
            console.log(`토픽 수: ${status.topics.length}개`);
        }, 5000);
    }
    
    // 종료 처리
    process.on('SIGINT', async () => {
        console.log('\n브로커 서비스 종료 중...');
        await brokerService.stop();
        process.exit(0);
    });
}

// 직접 실행 시
if (require.main === module) {
    main().catch(console.error);
}

module.exports = RODIBrokerService;