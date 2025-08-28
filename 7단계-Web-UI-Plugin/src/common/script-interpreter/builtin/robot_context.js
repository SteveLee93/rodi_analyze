// robot_context.js - 로봇 전용 스크립트 실행 컨텍스트
// Robot API가 내장된 JavaScript 실행 환경

/**
 * 로봇 스크립트 전용 글로벌 컨텍스트
 * JavaScript 스크립트에서 직접 사용할 수 있는 로봇 API 제공
 */
class RobotScriptContext {
    constructor(options = {}) {
        this.options = {
            enableRobotAPI: options.enableRobotAPI !== false,
            enableUtilityFunctions: options.enableUtilityFunctions !== false,
            enableLogging: options.enableLogging !== false,
            logger: options.logger || console,
            ...options
        };
        
        // Robot API 인스턴스
        this.robotAPI = null;
        this.robotService = null;
        
        // 글로벌 컨텍스트 (스크립트에서 사용할 수 있는 객체들)
        this.globalContext = {};
        
        // 스크립트 실행 상태
        this.isInitialized = false;
        this.executionState = {
            currentScript: null,
            variables: new Map(),
            functions: new Map(),
            executionHistory: []
        };
        
        this._initializeBasicContext();
    }
    
    /**
     * 기본 컨텍스트 초기화
     */
    _initializeBasicContext() {
        // 기본 JavaScript 객체들
        this.globalContext = {
            // 로깅 함수들
            log: this.options.enableLogging ? this._createLogFunction('info') : () => {},
            info: this.options.enableLogging ? this._createLogFunction('info') : () => {},
            warn: this.options.enableLogging ? this._createLogFunction('warn') : () => {},
            error: this.options.enableLogging ? this._createLogFunction('error') : () => {},
            
            // 유틸리티 함수들
            wait: this._createWaitFunction(),
            sleep: this._createWaitFunction(), // wait 별칭
            
            // Math 객체 (제한적)
            Math: {
                abs: Math.abs,
                ceil: Math.ceil,
                floor: Math.floor,
                round: Math.round,
                min: Math.min,
                max: Math.max,
                random: Math.random,
                PI: Math.PI
            },
            
            // JSON 객체 (제한적)
            JSON: {
                parse: JSON.parse,
                stringify: JSON.stringify
            },
            
            // 현재 시간
            getCurrentTime: () => new Date().toISOString(),
            now: () => Date.now(),
            
            // 스크립트 상태 조회
            getScriptState: () => this._getScriptState()
        };
        
        // Robot API 함수들은 초기화 시에 추가
        if (this.options.enableRobotAPI) {
            this._initializeRobotAPIPlaceholders();
        }
    }
    
    /**
     * Robot API 플레이스홀더 초기화
     */
    _initializeRobotAPIPlaceholders() {
        // Robot API가 초기화되기 전까지 사용할 플레이스홀더 함수들
        this.globalContext.robot = {
            // 로봇 이동 함수들
            moveToPosition: async (...args) => {
                return this._callRobotAPI('moveToPosition', args);
            },
            moveRelative: async (...args) => {
                return this._callRobotAPI('moveRelative', args);
            },
            
            // 로봇 제어 함수들
            stop: async (...args) => {
                return this._callRobotAPI('stop', args);
            },
            emergencyStop: async (...args) => {
                return this._callRobotAPI('emergencyStop', args);
            },
            resetToHome: async (...args) => {
                return this._callRobotAPI('resetToHome', args);
            },
            
            // 로봇 상태 조회 함수들
            getCurrentPosition: (...args) => {
                return this._callRobotAPI('getCurrentPosition', args);
            },
            getStatus: (...args) => {
                return this._callRobotAPI('getStatus', args);
            },
            
            // 편의 함수들
            moveTo: async (x, y, z = 0, speed = 100) => {
                return this._callRobotAPI('moveToPosition', [{x, y, z}, speed]);
            },
            moveBy: async (x = 0, y = 0, z = 0, speed = 100) => {
                return this._callRobotAPI('moveRelative', [{x, y, z}, speed]);
            },
            home: async () => {
                return this._callRobotAPI('resetToHome', []);
            },
            position: () => {
                return this._callRobotAPI('getCurrentPosition', []);
            }
        };
    }
    
    /**
     * Robot API/Service 초기화
     * @param {Object} robotInstance - RobotAPI 또는 RobotService 인스턴스
     */
    async initialize(robotInstance) {
        try {
            this.options.logger.info('[Robot Context] 초기화 시작...');
            
            if (!robotInstance) {
                this.options.logger.warn('[Robot Context] Robot 인스턴스가 제공되지 않음, Mock 모드로 동작');
                this._initializeMockRobot();
            } else {
                // RobotService인지 RobotAPI인지 확인
                if (robotInstance.moveToPosition && typeof robotInstance.getServiceInfo === 'function') {
                    this.robotService = robotInstance;
                    this.options.logger.info('[Robot Context] RobotService 연결됨');
                } else if (robotInstance.moveToPosition && typeof robotInstance.getInfo === 'function') {
                    this.robotAPI = robotInstance;
                    this.options.logger.info('[Robot Context] RobotAPI 연결됨');
                } else {
                    this.options.logger.warn('[Robot Context] 알 수 없는 Robot 인스턴스, Mock 모드로 동작');
                    this._initializeMockRobot();
                }
            }
            
            this.isInitialized = true;
            this.options.logger.info('[Robot Context] 초기화 완료');
            
        } catch (error) {
            this.options.logger.error('[Robot Context] 초기화 실패:', error.message);
            this._initializeMockRobot();
            this.isInitialized = true;
        }
    }
    
    /**
     * Mock 로봇 초기화
     */
    _initializeMockRobot() {
        this.robotAPI = {
            // Mock 상태
            mockPosition: { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 },
            mockStatus: { status: 'IDLE', isMoving: false, progress: 100 },
            
            // Mock API 구현
            moveToPosition: async (position, speed = 100) => {
                this.robotAPI.mockPosition = { ...position, rx: position.rx || 0, ry: position.ry || 0, rz: position.rz || 0 };
                this.options.logger.info(`[Mock Robot] moveToPosition: (${position.x}, ${position.y}, ${position.z}) speed=${speed}`);
                return true;
            },
            
            moveRelative: async (offset, speed = 100) => {
                this.robotAPI.mockPosition.x += offset.x || 0;
                this.robotAPI.mockPosition.y += offset.y || 0;
                this.robotAPI.mockPosition.z += offset.z || 0;
                this.options.logger.info(`[Mock Robot] moveRelative: (${offset.x || 0}, ${offset.y || 0}, ${offset.z || 0}) speed=${speed}`);
                return true;
            },
            
            stop: async () => {
                this.options.logger.info('[Mock Robot] stop');
                return true;
            },
            
            emergencyStop: async () => {
                this.options.logger.info('[Mock Robot] emergencyStop');
                this.robotAPI.mockStatus.status = 'EMERGENCY_STOP';
                return true;
            },
            
            resetToHome: async () => {
                this.robotAPI.mockPosition = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 };
                this.robotAPI.mockStatus.status = 'IDLE';
                this.options.logger.info('[Mock Robot] resetToHome');
                return true;
            },
            
            getCurrentPosition: () => {
                return { ...this.robotAPI.mockPosition };
            },
            
            getStatus: () => {
                return { ...this.robotAPI.mockStatus };
            },
            
            getInfo: () => ({
                version: '1.0.0-mock',
                mockMode: true
            })
        };
        
        this.options.logger.info('[Robot Context] Mock Robot 초기화됨');
    }
    
    /**
     * Robot API 호출 래퍼
     * @param {string} method - 호출할 메서드
     * @param {Array} args - 메서드 인자
     */
    async _callRobotAPI(method, args = []) {
        if (!this.isInitialized) {
            throw new Error('Robot Context가 초기화되지 않았습니다');
        }
        
        const robotInstance = this.robotService || this.robotAPI;
        
        if (!robotInstance) {
            throw new Error('Robot 인스턴스가 없습니다');
        }
        
        if (typeof robotInstance[method] !== 'function') {
            throw new Error(`Robot API에서 '${method}' 메서드를 찾을 수 없습니다`);
        }
        
        try {
            // 실행 기록 저장
            const callInfo = {
                method,
                args: JSON.stringify(args),
                timestamp: new Date().toISOString()
            };
            
            this.executionState.executionHistory.push(callInfo);
            
            // Robot API 호출
            const result = await robotInstance[method](...args);
            
            callInfo.result = 'success';
            callInfo.returnValue = typeof result === 'object' ? JSON.stringify(result) : String(result);
            
            return result;
            
        } catch (error) {
            // 실행 기록에 에러 정보 추가
            this.executionState.executionHistory[this.executionState.executionHistory.length - 1].result = 'error';
            this.executionState.executionHistory[this.executionState.executionHistory.length - 1].error = error.message;
            
            throw error;
        }
    }
    
    /**
     * 로그 함수 생성
     * @param {string} level - 로그 레벨
     * @returns {Function} 로그 함수
     */
    _createLogFunction(level) {
        return (...args) => {
            const prefix = '[Script]';
            this.options.logger[level](prefix, ...args);
        };
    }
    
    /**
     * 대기 함수 생성
     * @returns {Function} 대기 함수
     */
    _createWaitFunction() {
        return (ms) => {
            if (typeof ms !== 'number' || ms < 0) {
                throw new Error('대기 시간은 양수여야 합니다');
            }
            
            if (ms > 10000) { // 10초 제한
                throw new Error('대기 시간은 10초를 초과할 수 없습니다');
            }
            
            return new Promise(resolve => setTimeout(resolve, ms));
        };
    }
    
    /**
     * 스크립트 상태 조회
     * @returns {Object} 스크립트 실행 상태
     */
    _getScriptState() {
        return {
            variables: Array.from(this.executionState.variables.entries()),
            functions: Array.from(this.executionState.functions.entries()),
            robotAPICallCount: this.executionState.executionHistory.length,
            lastRobotCall: this.executionState.executionHistory[this.executionState.executionHistory.length - 1] || null
        };
    }
    
    /**
     * 글로벌 컨텍스트 반환
     * @returns {Object} 스크립트 실행용 글로벌 컨텍스트
     */
    getGlobalContext() {
        return { ...this.globalContext };
    }
    
    /**
     * 컨텍스트 상태 반환
     * @returns {Object} 컨텍스트 상태
     */
    getStatus() {
        const robotInstance = this.robotService || this.robotAPI;
        
        return {
            isInitialized: this.isInitialized,
            hasRobotService: !!this.robotService,
            hasRobotAPI: !!this.robotAPI,
            robotInfo: robotInstance && typeof robotInstance.getInfo === 'function' ? 
                       robotInstance.getInfo() : 
                       (robotInstance && typeof robotInstance.getServiceInfo === 'function' ?
                        robotInstance.getServiceInfo() : { mockMode: true }),
            executionHistory: this.executionState.executionHistory.slice(-5), // 최근 5개
            availableAPIs: Object.keys(this.globalContext.robot || {})
        };
    }
    
    /**
     * 실행 상태 리셋
     */
    resetExecutionState() {
        this.executionState.variables.clear();
        this.executionState.functions.clear();
        this.executionState.executionHistory = [];
        this.executionState.currentScript = null;
        
        this.options.logger.info('[Robot Context] 실행 상태 리셋됨');
    }
    
    /**
     * 리소스 정리
     */
    async cleanup() {
        try {
            this.options.logger.info('[Robot Context] 리소스 정리 중...');
            
            this.resetExecutionState();
            this.robotAPI = null;
            this.robotService = null;
            this.isInitialized = false;
            
            this.options.logger.info('[Robot Context] 리소스 정리 완료');
        } catch (error) {
            this.options.logger.error('[Robot Context] 리소스 정리 실패:', error.message);
        }
    }
}

module.exports = RobotScriptContext;