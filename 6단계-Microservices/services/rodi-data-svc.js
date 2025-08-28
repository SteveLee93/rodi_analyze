// rodi-data-svc.js - RODI 데이터 관리 서비스
// 프로그램, 변수, 설정 등의 데이터 영속화를 담당하는 마이크로서비스

const winston = require('winston');
const EventEmitter = require('eventemitter3');
const fs = require('fs').promises;
const path = require('path');

/**
 * RODI 데이터 관리 서비스
 * 데이터 영속화와 동기화를 담당
 */
class RODIDataService {
    constructor(options = {}) {
        this.options = {
            serviceName: 'rodi-data-svc',
            logLevel: options.logLevel || 'info',
            dataDir: options.dataDir || './data',
            brokerHost: options.brokerHost || 'localhost',
            brokerPort: options.brokerPort || 1883,
            ...options
        };
        
        this.isRunning = false;
        this.eventEmitter = new EventEmitter();
        
        // 데이터 저장소
        this.dataStore = {
            programs: new Map(),     // 로봇 프로그램
            variables: new Map(),    // 글로벌 변수
            settings: new Map(),     // 시스템 설정
            history: [],            // 실행 기록
            projects: new Map()     // 프로젝트 데이터
        };
        
        // 메시지 통계
        this.messageStats = {
            received: 0,
            processed: 0,
            errors: 0,
            synced: 0
        };
        
        // 로거 설정
        this.logger = winston.createLogger({
            level: this.options.logLevel,
            format: winston.format.combine(
                winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
                winston.format.printf(info => {
                    return `[${info.timestamp}] [DATA] ${info.level.toUpperCase()}: ${info.message}`;
                })
            ),
            transports: [
                new winston.transports.Console(),
                new winston.transports.File({ filename: 'data-service.log' })
            ]
        });
    }
    
    /**
     * 서비스 시작
     */
    async start() {
        try {
            this.logger.info('RODI 데이터 서비스 시작 중...');
            this.startTime = new Date();
            
            // 데이터 디렉토리 확인 및 생성
            await this.ensureDataDirectory();
            
            // 기존 데이터 로드
            await this.loadExistingData();
            
            // 브로커 연결 시뮬레이션
            await this.connectToBroker();
            
            // 메시지 처리 시작
            this.startMessageProcessing();
            
            // 자동 저장 시작
            this.startAutoSave();
            
            this.isRunning = true;
            this.logger.info('✅ RODI 데이터 서비스 시작 완료');
            
            return true;
            
        } catch (error) {
            this.logger.error('데이터 서비스 시작 실패:', error.message);
            return false;
        }
    }
    
    /**
     * 데이터 디렉토리 확인
     */
    async ensureDataDirectory() {
        try {
            await fs.access(this.options.dataDir);
        } catch {
            await fs.mkdir(this.options.dataDir, { recursive: true });
            this.logger.info(`데이터 디렉토리 생성: ${this.options.dataDir}`);
        }
        
        // 하위 디렉토리들 생성
        const subDirs = ['programs', 'variables', 'settings', 'history', 'projects'];
        for (const dir of subDirs) {
            const fullPath = path.join(this.options.dataDir, dir);
            try {
                await fs.access(fullPath);
            } catch {
                await fs.mkdir(fullPath, { recursive: true });
            }
        }
    }
    
    /**
     * 기존 데이터 로드
     */
    async loadExistingData() {
        this.logger.info('기존 데이터 로드 중...');
        
        try {
            // 프로그램 데이터 로드
            await this.loadPrograms();
            
            // 변수 데이터 로드
            await this.loadVariables();
            
            // 설정 데이터 로드
            await this.loadSettings();
            
            // 실행 기록 로드
            await this.loadHistory();
            
            this.logger.info('기존 데이터 로드 완료');
            
        } catch (error) {
            this.logger.warn('기존 데이터 로드 실패, 새로 시작:', error.message);
            await this.initializeDefaultData();
        }
    }
    
    /**
     * 프로그램 데이터 로드
     */
    async loadPrograms() {
        const programsDir = path.join(this.options.dataDir, 'programs');
        try {
            const files = await fs.readdir(programsDir);
            let loadedCount = 0;
            
            for (const file of files) {
                if (file.endsWith('.json')) {
                    const filePath = path.join(programsDir, file);
                    const data = await fs.readFile(filePath, 'utf8');
                    const program = JSON.parse(data);
                    this.dataStore.programs.set(program.id, program);
                    loadedCount++;
                }
            }
            
            this.logger.info(`프로그램 ${loadedCount}개 로드됨`);
        } catch (error) {
            this.logger.warn('프로그램 로드 실패:', error.message);
        }
    }
    
    /**
     * 변수 데이터 로드
     */
    async loadVariables() {
        const variablesFile = path.join(this.options.dataDir, 'variables', 'global.json');
        try {
            const data = await fs.readFile(variablesFile, 'utf8');
            const variables = JSON.parse(data);
            
            Object.entries(variables).forEach(([key, value]) => {
                this.dataStore.variables.set(key, value);
            });
            
            this.logger.info(`변수 ${this.dataStore.variables.size}개 로드됨`);
        } catch (error) {
            this.logger.warn('변수 로드 실패:', error.message);
        }
    }
    
    /**
     * 설정 데이터 로드
     */
    async loadSettings() {
        const settingsFile = path.join(this.options.dataDir, 'settings', 'system.json');
        try {
            const data = await fs.readFile(settingsFile, 'utf8');
            const settings = JSON.parse(data);
            
            Object.entries(settings).forEach(([key, value]) => {
                this.dataStore.settings.set(key, value);
            });
            
            this.logger.info(`설정 ${this.dataStore.settings.size}개 로드됨`);
        } catch (error) {
            this.logger.warn('설정 로드 실패:', error.message);
        }
    }
    
    /**
     * 실행 기록 로드
     */
    async loadHistory() {
        const historyFile = path.join(this.options.dataDir, 'history', 'execution.json');
        try {
            const data = await fs.readFile(historyFile, 'utf8');
            this.dataStore.history = JSON.parse(data);
            
            this.logger.info(`실행 기록 ${this.dataStore.history.length}개 로드됨`);
        } catch (error) {
            this.logger.warn('실행 기록 로드 실패:', error.message);
            this.dataStore.history = [];
        }
    }
    
    /**
     * 기본 데이터 초기화
     */
    async initializeDefaultData() {
        this.logger.info('기본 데이터 초기화 중...');
        
        // 기본 프로그램
        const defaultProgram = {
            id: 'demo-program-001',
            name: '데모 프로그램',
            script: `
// 기본 데모 프로그램
log("데모 프로그램 실행");
await robot.moveToPosition({x: 0, y: 0, z: 0}, 200);
log("홈 위치로 이동 완료");
            `,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        this.dataStore.programs.set(defaultProgram.id, defaultProgram);
        
        // 기본 변수들
        this.dataStore.variables.set('system.version', '6.0.0');
        this.dataStore.variables.set('robot.defaultSpeed', 300);
        this.dataStore.variables.set('system.autoSave', true);
        
        // 기본 설정들
        this.dataStore.settings.set('ui.theme', 'light');
        this.dataStore.settings.set('robot.safeMode', true);
        this.dataStore.settings.set('script.maxExecutionTime', 30000);
        
        await this.saveAllData();
        this.logger.info('기본 데이터 초기화 완료');
    }
    
    /**
     * 브로커 연결 시뮬레이션
     */
    async connectToBroker() {
        this.logger.info(`브로커 연결 중... (${this.options.brokerHost}:${this.options.brokerPort})`);
        
        this.brokerConnection = {
            connected: true,
            topics: [
                'rodi/data/save',
                'rodi/data/load',
                'rodi/data/sync',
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
        
        // 데모 데이터 처리 시뮬레이션
        this.startDemoDataProcessing();
        
        this.logger.info('메시지 처리 시작');
    }
    
    /**
     * 데모 데이터 처리 시뮬레이션
     */
    startDemoDataProcessing() {
        // 3초 후 데모 프로그램 저장
        setTimeout(() => {
            this.processSaveRequest({
                type: 'program',
                data: {
                    id: 'microservice-demo-001',
                    name: '마이크로서비스 데모 프로그램',
                    script: `
// 마이크로서비스 통신 데모
log("마이크로서비스 데모 시작");

// 변수 읽기
const speed = getVariable("robot.defaultSpeed") || 300;
log("로봇 속도:", speed);

// 로봇 제어
await robot.moveToPosition({x: 100, y: 100, z: 50}, speed);
await wait(1000);
await robot.home();

log("마이크로서비스 데모 완료");
                    `,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                },
                requestId: 'save-demo-001'
            });
        }, 3000);
        
        // 7초 후 실행 기록 추가
        setTimeout(() => {
            this.addExecutionHistory({
                programId: 'microservice-demo-001',
                executionTime: 2500,
                success: true,
                timestamp: new Date().toISOString()
            });
        }, 7000);
    }
    
    /**
     * 자동 저장 시작
     */
    startAutoSave() {
        this.autoSaveInterval = setInterval(() => {
            this.saveAllData();
        }, 60000); // 1분마다 자동 저장
        
        this.logger.info('자동 저장 시작 (1분 간격)');
    }
    
    /**
     * 저장 요청 처리
     */
    async processSaveRequest(message) {
        try {
            this.messageStats.received++;
            this.logger.info(`저장 요청 수신: ${message.type} (ID: ${message.requestId})`);
            
            let result;
            
            switch (message.type) {
                case 'program':
                    result = await this.saveProgram(message.data);
                    break;
                    
                case 'variable':
                    result = await this.saveVariable(message.data.name, message.data.value);
                    break;
                    
                case 'setting':
                    result = await this.saveSetting(message.data.name, message.data.value);
                    break;
                    
                case 'project':
                    result = await this.saveProject(message.data);
                    break;
                    
                default:
                    throw new Error(`지원되지 않는 저장 타입: ${message.type}`);
            }
            
            // 응답 메시지 발행
            const response = {
                requestId: message.requestId,
                type: message.type,
                success: true,
                result: result,
                timestamp: new Date().toISOString(),
                service: this.options.serviceName
            };
            
            this.publishResponse('rodi/data/save/response', response);
            this.messageStats.processed++;
            
            this.logger.info(`저장 완료: ${message.type} (ID: ${message.requestId})`);
            
        } catch (error) {
            this.messageStats.errors++;
            this.logger.error(`저장 실패: ${error.message}`);
            
            const errorResponse = {
                requestId: message.requestId,
                type: message.type,
                success: false,
                error: error.message,
                timestamp: new Date().toISOString(),
                service: this.options.serviceName
            };
            
            this.publishResponse('rodi/data/save/error', errorResponse);
        }
    }
    
    /**
     * 프로그램 저장
     */
    async saveProgram(program) {
        this.dataStore.programs.set(program.id, program);
        
        const filePath = path.join(this.options.dataDir, 'programs', `${program.id}.json`);
        await fs.writeFile(filePath, JSON.stringify(program, null, 2));
        
        return { saved: true, id: program.id };
    }
    
    /**
     * 변수 저장
     */
    async saveVariable(name, value) {
        this.dataStore.variables.set(name, value);
        return { saved: true, name: name, value: value };
    }
    
    /**
     * 설정 저장
     */
    async saveSetting(name, value) {
        this.dataStore.settings.set(name, value);
        return { saved: true, name: name, value: value };
    }
    
    /**
     * 프로젝트 저장
     */
    async saveProject(project) {
        this.dataStore.projects.set(project.id, project);
        
        const filePath = path.join(this.options.dataDir, 'projects', `${project.id}.json`);
        await fs.writeFile(filePath, JSON.stringify(project, null, 2));
        
        return { saved: true, id: project.id };
    }
    
    /**
     * 실행 기록 추가
     */
    addExecutionHistory(record) {
        this.dataStore.history.push(record);
        
        // 기록 개수 제한 (최대 1000개)
        if (this.dataStore.history.length > 1000) {
            this.dataStore.history = this.dataStore.history.slice(-1000);
        }
        
        this.logger.info(`실행 기록 추가: ${record.programId}`);
    }
    
    /**
     * 모든 데이터 저장
     */
    async saveAllData() {
        try {
            // 변수 저장
            const variablesData = Object.fromEntries(this.dataStore.variables);
            await fs.writeFile(
                path.join(this.options.dataDir, 'variables', 'global.json'),
                JSON.stringify(variablesData, null, 2)
            );
            
            // 설정 저장
            const settingsData = Object.fromEntries(this.dataStore.settings);
            await fs.writeFile(
                path.join(this.options.dataDir, 'settings', 'system.json'),
                JSON.stringify(settingsData, null, 2)
            );
            
            // 실행 기록 저장
            await fs.writeFile(
                path.join(this.options.dataDir, 'history', 'execution.json'),
                JSON.stringify(this.dataStore.history, null, 2)
            );
            
            this.messageStats.synced++;
            this.logger.debug('모든 데이터 저장 완료');
            
        } catch (error) {
            this.logger.error('데이터 저장 실패:', error.message);
        }
    }
    
    /**
     * 응답 메시지 발행 (시뮬레이션)
     */
    publishResponse(topic, message) {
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
            dataStats: {
                programs: this.dataStore.programs.size,
                variables: this.dataStore.variables.size,
                settings: this.dataStore.settings.size,
                history: this.dataStore.history.length,
                projects: this.dataStore.projects.size
            }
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
            dataStats: {
                programs: this.dataStore.programs.size,
                variables: this.dataStore.variables.size,
                settings: this.dataStore.settings.size,
                history: this.dataStore.history.length,
                projects: this.dataStore.projects.size
            },
            dataDirectory: this.options.dataDir
        };
    }
    
    /**
     * 서비스 중지
     */
    async stop() {
        try {
            this.logger.info('RODI 데이터 서비스 중지 중...');
            
            // 간격 타이머 정리
            if (this.healthCheckInterval) {
                clearInterval(this.healthCheckInterval);
            }
            
            if (this.autoSaveInterval) {
                clearInterval(this.autoSaveInterval);
            }
            
            // 최종 데이터 저장
            await this.saveAllData();
            
            // 최종 상태 발행
            this.publishResponse('rodi/service/shutdown', {
                service: this.options.serviceName,
                timestamp: new Date().toISOString()
            });
            
            this.isRunning = false;
            this.logger.info('✅ RODI 데이터 서비스 중지 완료');
            
        } catch (error) {
            this.logger.error('데이터 서비스 중지 중 오류:', error.message);
        }
    }
}

/**
 * 메인 실행 함수
 */
async function main() {
    console.log('=== RODI 데이터 서비스 시작 ===\n');
    
    const dataService = new RODIDataService({
        logLevel: 'info',
        dataDir: './data',
        brokerHost: 'localhost',
        brokerPort: 1883
    });
    
    // 서비스 시작
    const started = await dataService.start();
    
    if (started) {
        // 10초 후 상태 출력
        setTimeout(() => {
            const status = dataService.getServiceStatus();
            console.log('\n=== 데이터 서비스 상태 ===');
            console.log(`상태: ${status.isRunning ? '실행 중' : '중지됨'}`);
            console.log(`업타임: ${Math.round(status.uptime / 1000)}초`);
            console.log(`처리된 메시지: ${status.messageStats.processed}개`);
            console.log(`저장된 프로그램: ${status.dataStats.programs}개`);
            console.log(`저장된 변수: ${status.dataStats.variables}개`);
            console.log(`실행 기록: ${status.dataStats.history}개`);
        }, 10000);
    }
    
    // 종료 처리
    process.on('SIGINT', async () => {
        console.log('\n데이터 서비스 종료 중...');
        await dataService.stop();
        process.exit(0);
    });
}

// 직접 실행 시
if (require.main === module) {
    main().catch(console.error);
}

module.exports = RODIDataService;