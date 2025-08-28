// src/utils.js - RODI 3단계 유틸리티 함수들 (1-2단계 + Core Framework 관련 추가)

/**
 * 메시지 포맷터 (1단계)
 * @param {string} message - 기본 메시지
 * @param {string} status - 상태 (SUCCESS, ERROR, WARNING, INFO)
 * @returns {string} 포맷된 메시지
 */
function formatMessage(message, status = 'INFO') {
    const timestamp = new Date().toISOString();
    return `[${status}] ${message} (${timestamp})`;
}

/**
 * 현재 시간을 한국 시간으로 반환 (1단계)
 * @returns {string} 포맷된 시간 문자열
 */
function getCurrentTime() {
    return new Date().toLocaleString('ko-KR', {
        timeZone: 'Asia/Seoul',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
}

/**
 * 객체를 안전하게 JSON 문자열로 변환 (1단계)
 * @param {object} obj - 변환할 객체
 * @returns {string} JSON 문자열
 */
function safeStringify(obj) {
    try {
        return JSON.stringify(obj, null, 2);
    } catch (error) {
        return `[JSON 변환 오류: ${error.message}]`;
    }
}

/**
 * 딜레이 함수 (비동기) (1단계)
 * @param {number} ms - 밀리초
 * @returns {Promise} 딜레이 Promise
 */
function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * 안전한 파일 경로 생성 (1단계)
 * @param {...string} paths - 경로 세그먼트들
 * @returns {string} 결합된 경로
 */
function safePath(...paths) {
    const path = require('path');
    return path.join(...paths);
}

/**
 * 환경 변수 getter (기본값 포함) (1단계)
 * @param {string} key - 환경 변수 키
 * @param {string} defaultValue - 기본값
 * @returns {string} 환경 변수 값 또는 기본값
 */
function getEnv(key, defaultValue = '') {
    return process.env[key] || defaultValue;
}

/**
 * RODI 모듈 정보 출력 (1단계)
 * @param {string} moduleName - 모듈 이름
 * @param {string} status - 상태
 */
function printModuleInfo(moduleName, status = 'LOADED') {
    const message = `[RODI] ${moduleName} 모듈 ${status}`;
    if (global.$logger) {
        global.$logger.info(message);
    } else {
        console.log(message);
    }
}

/**
 * 간단한 성능 측정기 (1단계)
 */
class PerformanceTimer {
    constructor(name) {
        this.name = name;
        this.startTime = process.hrtime.bigint();
    }
    
    stop() {
        const endTime = process.hrtime.bigint();
        const duration = Number(endTime - this.startTime) / 1000000; // 나노초 → 밀리초
        const message = `[PERF] ${this.name}: ${duration.toFixed(2)}ms`;
        
        if (global.$logger) {
            global.$logger.debug(message);
        } else {
            console.log(message);
        }
        
        return duration;
    }
}

// ========== 2단계 Native Addon 관련 유틸리티 ==========

/**
 * Native Addon 로드 상태 확인 (2단계)
 * @param {object} addon - Native Addon 객체
 * @returns {object} 상태 정보
 */
function checkNativeAddonHealth(addon) {
    if (!addon) {
        return { healthy: false, reason: 'Addon이 null/undefined' };
    }
    
    try {
        const requiredFunctions = ['hello', 'add', 'getNodeVersion'];
        const missingFunctions = requiredFunctions.filter(fn => typeof addon[fn] !== 'function');
        
        if (missingFunctions.length > 0) {
            return { 
                healthy: false, 
                reason: `필수 함수 누락: ${missingFunctions.join(', ')}` 
            };
        }
        
        const helloResult = addon.hello();
        if (typeof helloResult !== 'string') {
            return { 
                healthy: false, 
                reason: 'hello() 함수가 문자열을 반환하지 않음' 
            };
        }
        
        const addResult = addon.add(1, 1);
        if (addResult !== 2) {
            return { 
                healthy: false, 
                reason: 'add() 함수 계산 오류' 
            };
        }
        
        return { 
            healthy: true, 
            reason: '모든 기능 정상',
            isNative: !helloResult.includes('Mock')
        };
        
    } catch (error) {
        return { 
            healthy: false, 
            reason: `건강 검사 중 오류: ${error.message}` 
        };
    }
}

/**
 * 메모리 사용량 모니터링 (2단계)
 * @returns {object} 메모리 정보
 */
function getMemoryUsage() {
    const usage = process.memoryUsage();
    return {
        rss: Math.round(usage.rss / 1024 / 1024 * 100) / 100,
        heapTotal: Math.round(usage.heapTotal / 1024 / 1024 * 100) / 100,
        heapUsed: Math.round(usage.heapUsed / 1024 / 1024 * 100) / 100,
        external: Math.round(usage.external / 1024 / 1024 * 100) / 100
    };
}

// ========== 3단계 Core Framework 관련 유틸리티 추가 ==========

/**
 * Core Framework 상태 확인
 * @returns {object} Core Framework 상태
 */
function checkCoreFrameworkHealth() {
    return {
        globalObjects: {
            logger: !!global.$logger,
            eventAggregator: !!global.$eventAggregator,
            serviceContainer: !!global.$serviceContainer,
            moduleManager: !!global.$moduleManager,
            tgosCodes: !!global.TGOS_CODES,
            debug: !!global.$debug,
            perf: !!global.$perf
        },
        healthy: !!(global.$eventAggregator && global.$serviceContainer)
    };
}

/**
 * 이벤트 발행 헬퍼 (글로벌 EventAggregator 사용)
 * @param {string} eventName - 이벤트 이름
 * @param {any} data - 이벤트 데이터
 * @param {object} options - 발행 옵션
 */
function publishEvent(eventName, data, options = {}) {
    if (!global.$eventAggregator) {
        console.warn('EventAggregator가 초기화되지 않음');
        return false;
    }
    
    try {
        global.$eventAggregator.publish(eventName, data, {
            source: 'utils-helper',
            ...options
        });
        return true;
    } catch (error) {
        if (global.$logger) {
            global.$logger.error(`이벤트 발행 실패: ${eventName}`, error);
        }
        return false;
    }
}

/**
 * 이벤트 구독 헬퍼 (글로벌 EventAggregator 사용)
 * @param {string} eventName - 이벤트 이름
 * @param {function} listener - 이벤트 리스너
 * @param {object} options - 구독 옵션
 */
function subscribeEvent(eventName, listener, options = {}) {
    if (!global.$eventAggregator) {
        console.warn('EventAggregator가 초기화되지 않음');
        return null;
    }
    
    try {
        return global.$eventAggregator.subscribe(eventName, listener, options);
    } catch (error) {
        if (global.$logger) {
            global.$logger.error(`이벤트 구독 실패: ${eventName}`, error);
        }
        return null;
    }
}

/**
 * 서비스 해결 헬퍼 (글로벌 ServiceContainer 사용)
 * @param {string} serviceName - 서비스 이름
 * @param {object} parameters - 추가 매개변수
 */
function resolveService(serviceName, parameters = {}) {
    if (!global.$serviceContainer) {
        throw new Error('ServiceContainer가 초기화되지 않음');
    }
    
    return global.$serviceContainer.resolve(serviceName, parameters);
}

/**
 * 에러 생성 헬퍼 (TGOS_CODES 사용)
 * @param {number} code - 에러 코드
 * @param {string} message - 에러 메시지
 * @param {object} details - 추가 정보
 */
function createTGOSError(code, message = null, details = {}) {
    if (!global.TGOS_CODES) {
        return new Error(message || 'Unknown error');
    }
    
    return global.TGOS_CODES.createError(code, message, details);
}

/**
 * 성능 측정 데코레이터 (함수 래핑)
 * @param {string} name - 측정 이름
 * @param {function} fn - 측정할 함수
 */
function withPerformanceLogging(name, fn) {
    return async function(...args) {
        if (!global.$perf) {
            return fn.apply(this, args);
        }
        
        return global.$perf.measure(name, () => fn.apply(this, args));
    };
}

/**
 * 로그 레벨 헬퍼
 */
const LogLevel = {
    ERROR: 'error',
    WARN: 'warn', 
    INFO: 'info',
    DEBUG: 'debug',
    
    // 현재 로그 레벨 확인
    isEnabled: function(level) {
        if (!global.$logger) return true;
        
        const levels = { error: 0, warn: 1, info: 2, debug: 3 };
        const currentLevel = levels[global.$logger.level] || 2;
        const checkLevel = levels[level] || 2;
        
        return checkLevel <= currentLevel;
    }
};

/**
 * 조건부 로깅 헬퍼
 * @param {string} level - 로그 레벨
 * @param {string} message - 메시지
 * @param {any} meta - 메타데이터
 */
function conditionalLog(level, message, meta = {}) {
    if (LogLevel.isEnabled(level) && global.$logger) {
        global.$logger[level](message, meta);
    } else if (!global.$logger) {
        console.log(`[${level.toUpperCase()}] ${message}`, meta);
    }
}

/**
 * 시스템 정보 수집 (2단계에서 확장)
 * @returns {object} 시스템 정보
 */
function getSystemInfo() {
    const os = require('os');
    return {
        // 기본 시스템 정보 (2단계)
        platform: os.platform(),
        arch: os.arch(),
        nodeVersion: process.version,
        v8Version: process.versions.v8,
        cpuCount: os.cpus().length,
        totalMemory: Math.round(os.totalmem() / 1024 / 1024),
        freeMemory: Math.round(os.freemem() / 1024 / 1024),
        uptime: Math.round(os.uptime()),
        processUptime: Math.round(process.uptime()),
        
        // Core Framework 정보 (3단계 추가)
        coreFramework: checkCoreFrameworkHealth(),
        rodi: {
            stage: 3,
            features: ['nodejs', 'native-addon', 'core-framework']
        }
    };
}

module.exports = {
    // 1단계 함수들
    formatMessage,
    getCurrentTime,
    safeStringify,
    delay,
    safePath,
    getEnv,
    printModuleInfo,
    PerformanceTimer,
    
    // 2단계 Native Addon 관련 함수들
    checkNativeAddonHealth,
    getMemoryUsage,
    
    // 3단계 Core Framework 관련 함수들 (새로 추가)
    checkCoreFrameworkHealth,
    publishEvent,
    subscribeEvent,
    resolveService,
    createTGOSError,
    withPerformanceLogging,
    LogLevel,
    conditionalLog,
    getSystemInfo  // 확장됨
};