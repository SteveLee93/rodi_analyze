// src/utils.js - RODI 유틸리티 함수들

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

module.exports = {
    formatMessage,
    getCurrentTime,
    safeStringify,
    delay,
    safePath,
    getEnv,
    printModuleInfo,
    PerformanceTimer
};