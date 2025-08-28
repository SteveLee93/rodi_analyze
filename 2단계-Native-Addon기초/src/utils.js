// src/utils.js - RODI 2단계 유틸리티 함수들 (1단계 + Native Addon 관련 추가)

/**
 * 메시지 포맷터
 * @param {string} message - 기본 메시지
 * @param {string} status - 상태 (SUCCESS, ERROR, WARNING, INFO)
 * @returns {string} 포맷된 메시지
 */
function formatMessage(message, status = 'INFO') {
    const timestamp = new Date().toISOString();
    return `[${status}] ${message} (${timestamp})`;
}

/**
 * 현재 시간을 한국 시간으로 반환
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
 * 객체를 안전하게 JSON 문자열로 변환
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
 * 딜레이 함수 (비동기)
 * @param {number} ms - 밀리초
 * @returns {Promise} 딜레이 Promise
 */
function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * 안전한 파일 경로 생성
 * @param {...string} paths - 경로 세그먼트들
 * @returns {string} 결합된 경로
 */
function safePath(...paths) {
    const path = require('path');
    return path.join(...paths);
}

/**
 * 환경 변수 getter (기본값 포함)
 * @param {string} key - 환경 변수 키
 * @param {string} defaultValue - 기본값
 * @returns {string} 환경 변수 값 또는 기본값
 */
function getEnv(key, defaultValue = '') {
    return process.env[key] || defaultValue;
}

/**
 * RODI 모듈 정보 출력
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
 * 간단한 성능 측정기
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

// ========== 2단계 Native Addon 관련 유틸리티 추가 ==========

/**
 * Native Addon 로드 상태 확인
 * @param {object} addon - Native Addon 객체
 * @returns {object} 상태 정보
 */
function checkNativeAddonHealth(addon) {
    if (!addon) {
        return { healthy: false, reason: 'Addon이 null/undefined' };
    }
    
    try {
        // 기본 함수들이 존재하는지 확인
        const requiredFunctions = ['hello', 'add', 'getNodeVersion'];
        const missingFunctions = requiredFunctions.filter(fn => typeof addon[fn] !== 'function');
        
        if (missingFunctions.length > 0) {
            return { 
                healthy: false, 
                reason: `필수 함수 누락: ${missingFunctions.join(', ')}` 
            };
        }
        
        // 간단한 기능 테스트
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
 * 메모리 사용량 모니터링 (Native Addon용)
 * @returns {object} 메모리 정보
 */
function getMemoryUsage() {
    const usage = process.memoryUsage();
    return {
        rss: Math.round(usage.rss / 1024 / 1024 * 100) / 100, // MB
        heapTotal: Math.round(usage.heapTotal / 1024 / 1024 * 100) / 100,
        heapUsed: Math.round(usage.heapUsed / 1024 / 1024 * 100) / 100,
        external: Math.round(usage.external / 1024 / 1024 * 100) / 100
    };
}

/**
 * Native Addon 성능 벤치마크
 * @param {object} addon - Native Addon 객체
 * @param {number} iterations - 반복 횟수 (기본 1000)
 * @returns {object} 벤치마크 결과
 */
function benchmarkNativeAddon(addon, iterations = 1000) {
    const results = {};
    
    // add 함수 벤치마크
    const addTimer = new PerformanceTimer(`Native add() x${iterations}`);
    for (let i = 0; i < iterations; i++) {
        addon.add(i, i + 1);
    }
    results.addFunction = addTimer.stop();
    
    // hello 함수 벤치마크
    const helloTimer = new PerformanceTimer(`Native hello() x${iterations}`);
    for (let i = 0; i < iterations; i++) {
        addon.hello();
    }
    results.helloFunction = helloTimer.stop();
    
    // createPoint 함수 벤치마크 (객체 생성)
    const pointTimer = new PerformanceTimer(`Native createPoint() x${iterations}`);
    for (let i = 0; i < iterations; i++) {
        addon.createPoint(i, i * 2);
    }
    results.createPointFunction = pointTimer.stop();
    
    return {
        iterations,
        results,
        totalTime: results.addFunction + results.helloFunction + results.createPointFunction,
        averagePerCall: {
            add: results.addFunction / iterations,
            hello: results.helloFunction / iterations,
            createPoint: results.createPointFunction / iterations
        }
    };
}

/**
 * JavaScript vs Native Addon 성능 비교
 * @param {object} addon - Native Addon 객체  
 * @param {number} iterations - 반복 횟수
 * @returns {object} 비교 결과
 */
function compareJSvsNative(addon, iterations = 10000) {
    // JavaScript 버전
    const jsAddTimer = new PerformanceTimer(`JavaScript add x${iterations}`);
    for (let i = 0; i < iterations; i++) {
        const result = i + (i + 1); // 동등한 계산
    }
    const jsTime = jsAddTimer.stop();
    
    // Native Addon 버전
    const nativeAddTimer = new PerformanceTimer(`Native add x${iterations}`);
    for (let i = 0; i < iterations; i++) {
        addon.add(i, i + 1);
    }
    const nativeTime = nativeAddTimer.stop();
    
    return {
        iterations,
        javascript: jsTime,
        native: nativeTime,
        ratio: nativeTime / jsTime,
        winner: jsTime < nativeTime ? 'JavaScript' : 'Native Addon',
        performance: jsTime < nativeTime 
            ? `JavaScript가 ${(nativeTime / jsTime).toFixed(2)}배 빠름`
            : `Native Addon이 ${(jsTime / nativeTime).toFixed(2)}배 빠름`
    };
}

/**
 * 시스템 환경 정보 수집 (디버깅용)
 * @returns {object} 시스템 정보
 */
function getSystemInfo() {
    const os = require('os');
    return {
        platform: os.platform(),
        arch: os.arch(),
        nodeVersion: process.version,
        v8Version: process.versions.v8,
        cpuCount: os.cpus().length,
        totalMemory: Math.round(os.totalmem() / 1024 / 1024), // MB
        freeMemory: Math.round(os.freemem() / 1024 / 1024),
        uptime: Math.round(os.uptime()),
        processUptime: Math.round(process.uptime())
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
    benchmarkNativeAddon,
    compareJSvsNative,
    getSystemInfo
};