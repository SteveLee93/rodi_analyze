// src/common/core-framework/lib/globalObjects.js - 글로벌 객체 관리

const _ = require('lodash');

/**
 * RODI 글로벌 객체 시스템
 * 
 * 전역으로 사용되는 객체들을 중앙에서 관리
 * - $logger: Winston 로거
 * - $lodash: Lodash 유틸리티
 * - $eventAggregator: 이벤트 시스템
 * - $serviceContainer: 서비스 컨테이너
 * - TGOS_CODES: 에러 코드 상수
 */

/**
 * 글로벌 객체 초기화
 * @param {object} coreComponents - 핵심 컴포넌트들
 */
function initializeGlobalObjects(coreComponents = {}) {
    const {
        logger,
        eventAggregator,
        serviceContainer,
        moduleManager
    } = coreComponents;
    
    // 기본 글로벌 객체들
    if (logger && !global.$logger) {
        global.$logger = logger;
    }
    
    if (!global.$lodash) {
        global.$lodash = _;
    }
    
    if (eventAggregator && !global.$eventAggregator) {
        global.$eventAggregator = eventAggregator;
    }
    
    if (serviceContainer && !global.$serviceContainer) {
        global.$serviceContainer = serviceContainer;
    }
    
    if (moduleManager && !global.$moduleManager) {
        global.$moduleManager = moduleManager;
    }
    
    // RODI 시스템 코드 (TGOS_CODES)
    if (!global.TGOS_CODES) {
        global.TGOS_CODES = createTGOSCodes();
    }
    
    // 디버깅용 글로벌 함수들
    if (!global.$debug) {
        global.$debug = createDebugHelpers();
    }
    
    // 성능 측정 글로벌 함수
    if (!global.$perf) {
        global.$perf = createPerformanceHelpers();
    }
    
    console.log('[GlobalObjects] 글로벌 객체 초기화 완료');
}

/**
 * TGOS 에러 코드 시스템 생성
 */
function createTGOSCodes() {
    return {
        // 성공 코드
        SUCCESS: 0,
        
        // 일반 에러 (1000~1999)
        ERROR_GENERAL: 1000,
        ERROR_INVALID_PARAM: 1001,
        ERROR_NOT_INITIALIZED: 1002,
        ERROR_ALREADY_RUNNING: 1003,
        ERROR_NOT_CONNECTED: 1004,
        ERROR_TIMEOUT: 1005,
        ERROR_PERMISSION_DENIED: 1006,
        ERROR_NOT_FOUND: 1007,
        ERROR_ALREADY_EXISTS: 1008,
        ERROR_OUT_OF_MEMORY: 1009,
        ERROR_INVALID_STATE: 1010,
        
        // 네트워크 에러 (2000~2999)
        ERROR_NETWORK_GENERAL: 2000,
        ERROR_CONNECTION_FAILED: 2001,
        ERROR_CONNECTION_LOST: 2002,
        ERROR_REQUEST_FAILED: 2003,
        ERROR_RESPONSE_INVALID: 2004,
        ERROR_SERVER_ERROR: 2005,
        
        // 파일/DB 에러 (3000~3999)
        ERROR_FILE_GENERAL: 3000,
        ERROR_FILE_NOT_FOUND: 3001,
        ERROR_FILE_READ_FAILED: 3002,
        ERROR_FILE_WRITE_FAILED: 3003,
        ERROR_DB_CONNECTION_FAILED: 3004,
        ERROR_DB_QUERY_FAILED: 3005,
        
        // Native Addon 에러 (4000~4999)
        ERROR_NATIVE_GENERAL: 4000,
        ERROR_NATIVE_LOAD_FAILED: 4001,
        ERROR_NATIVE_FUNCTION_FAILED: 4002,
        ERROR_NATIVE_TYPE_MISMATCH: 4003,
        
        // 로봇 제어 에러 (5000~5999) - 4단계에서 사용
        ERROR_ROBOT_GENERAL: 5000,
        ERROR_ROBOT_NOT_CONNECTED: 5001,
        ERROR_ROBOT_MOVE_FAILED: 5002,
        ERROR_ROBOT_INVALID_POSITION: 5003,
        ERROR_ROBOT_EMERGENCY_STOP: 5004,
        
        // 스크립트 에러 (6000~6999) - 5단계에서 사용
        ERROR_SCRIPT_GENERAL: 6000,
        ERROR_SCRIPT_SYNTAX_ERROR: 6001,
        ERROR_SCRIPT_RUNTIME_ERROR: 6002,
        ERROR_SCRIPT_TIMEOUT: 6003,
        
        // 서비스 에러 (7000~7999) - 6단계에서 사용
        ERROR_SERVICE_GENERAL: 7000,
        ERROR_SERVICE_NOT_FOUND: 7001,
        ERROR_SERVICE_START_FAILED: 7002,
        ERROR_SERVICE_STOP_FAILED: 7003,
        
        // UI 에러 (8000~8999) - 7단계에서 사용
        ERROR_UI_GENERAL: 8000,
        ERROR_UI_RENDER_FAILED: 8001,
        ERROR_UI_EVENT_FAILED: 8002,
        
        // 에러 코드를 메시지로 변환
        getMessage: function(code) {
            const messages = {
                [this.SUCCESS]: 'Success',
                [this.ERROR_GENERAL]: 'General error',
                [this.ERROR_INVALID_PARAM]: 'Invalid parameter',
                [this.ERROR_NOT_INITIALIZED]: 'Not initialized',
                [this.ERROR_ALREADY_RUNNING]: 'Already running',
                [this.ERROR_NOT_CONNECTED]: 'Not connected',
                [this.ERROR_TIMEOUT]: 'Operation timeout',
                [this.ERROR_PERMISSION_DENIED]: 'Permission denied',
                [this.ERROR_NOT_FOUND]: 'Not found',
                [this.ERROR_ALREADY_EXISTS]: 'Already exists',
                [this.ERROR_OUT_OF_MEMORY]: 'Out of memory',
                [this.ERROR_INVALID_STATE]: 'Invalid state'
            };
            
            return messages[code] || `Unknown error code: ${code}`;
        },
        
        // 에러 객체 생성
        createError: function(code, message = null, details = {}) {
            const error = new Error(message || this.getMessage(code));
            error.code = code;
            error.details = details;
            error.timestamp = new Date();
            return error;
        },
        
        // 성공 여부 확인
        isSuccess: function(code) {
            return code === this.SUCCESS;
        },
        
        // 에러 여부 확인
        isError: function(code) {
            return code !== this.SUCCESS;
        }
    };
}

/**
 * 디버깅 헬퍼 함수들 생성
 */
function createDebugHelpers() {
    return {
        // 객체 덤프
        dump: function(obj, name = 'Object') {
            if (global.$logger) {
                global.$logger.debug(`[DUMP] ${name}:`, obj);
            } else {
                console.log(`[DUMP] ${name}:`, obj);
            }
        },
        
        // 메모리 사용량 출력
        memory: function() {
            const usage = process.memoryUsage();
            const formatBytes = (bytes) => (bytes / 1024 / 1024).toFixed(2) + ' MB';
            
            const memInfo = {
                rss: formatBytes(usage.rss),
                heapTotal: formatBytes(usage.heapTotal),
                heapUsed: formatBytes(usage.heapUsed),
                external: formatBytes(usage.external)
            };
            
            if (global.$logger) {
                global.$logger.debug('[MEMORY]', memInfo);
            } else {
                console.log('[MEMORY]', memInfo);
            }
            
            return memInfo;
        },
        
        // 스택 트레이스 출력
        trace: function(message = 'Stack Trace') {
            const stack = new Error().stack;
            if (global.$logger) {
                global.$logger.debug(`[TRACE] ${message}:\n${stack}`);
            } else {
                console.log(`[TRACE] ${message}:\n${stack}`);
            }
        },
        
        // 변수 감시
        watch: function(obj, prop, callback) {
            if (typeof obj !== 'object' || obj === null) {
                throw new Error('첫 번째 인자는 객체여야 합니다');
            }
            
            let value = obj[prop];
            
            Object.defineProperty(obj, prop, {
                get() {
                    return value;
                },
                set(newValue) {
                    const oldValue = value;
                    value = newValue;
                    
                    if (callback) {
                        callback(newValue, oldValue, prop);
                    } else if (global.$logger) {
                        global.$logger.debug(`[WATCH] ${prop}: ${oldValue} -> ${newValue}`);
                    }
                },
                configurable: true,
                enumerable: true
            });
        }
    };
}

/**
 * 성능 측정 헬퍼 함수들 생성
 */
function createPerformanceHelpers() {
    const timers = new Map();
    
    return {
        // 타이머 시작
        start: function(name) {
            timers.set(name, {
                start: process.hrtime.bigint(),
                name: name
            });
        },
        
        // 타이머 종료 및 결과 출력
        end: function(name) {
            const timer = timers.get(name);
            if (!timer) {
                throw new Error(`타이머 '${name}'을 찾을 수 없음`);
            }
            
            const end = process.hrtime.bigint();
            const duration = Number(end - timer.start) / 1000000; // 밀리초
            
            timers.delete(name);
            
            if (global.$logger) {
                global.$logger.performance(name, duration);
            } else {
                console.log(`[PERF] ${name}: ${duration.toFixed(2)}ms`);
            }
            
            return duration;
        },
        
        // 함수 실행 시간 측정
        measure: async function(name, fn) {
            this.start(name);
            try {
                const result = await fn();
                this.end(name);
                return result;
            } catch (error) {
                this.end(name);
                throw error;
            }
        },
        
        // 현재 활성 타이머 목록
        getActiveTimers: function() {
            return Array.from(timers.keys());
        }
    };
}

/**
 * 글로벌 객체 정리
 */
function cleanupGlobalObjects() {
    delete global.$logger;
    delete global.$lodash;
    delete global.$eventAggregator;
    delete global.$serviceContainer;
    delete global.$moduleManager;
    delete global.TGOS_CODES;
    delete global.$debug;
    delete global.$perf;
    
    console.log('[GlobalObjects] 글로벌 객체 정리됨');
}

/**
 * 글로벌 객체 상태 확인
 */
function getGlobalObjectsStatus() {
    return {
        $logger: !!global.$logger,
        $lodash: !!global.$lodash,
        $eventAggregator: !!global.$eventAggregator,
        $serviceContainer: !!global.$serviceContainer,
        $moduleManager: !!global.$moduleManager,
        TGOS_CODES: !!global.TGOS_CODES,
        $debug: !!global.$debug,
        $perf: !!global.$perf
    };
}

module.exports = {
    initializeGlobalObjects,
    cleanupGlobalObjects,
    getGlobalObjectsStatus,
    createTGOSCodes,
    createDebugHelpers,
    createPerformanceHelpers
};