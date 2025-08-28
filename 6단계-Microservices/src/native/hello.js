// src/native/hello.js - JavaScript 래퍼 (Native Addon 로드) (3단계에서도 동일)
const path = require('path');

let nativeAddon;

try {
    // Native Addon 로드 시도
    const addonPath = path.join(__dirname, 'build', 'Release', 'hello.node');
    nativeAddon = require(addonPath);
    console.log('[JS Wrapper] ✅ Native Addon 로드 성공');
} catch (error) {
    console.log('[JS Wrapper] ⚠️ Native Addon 로드 실패, Mock 사용');
    console.log('[JS Wrapper] 오류:', error.message);
    
    // Native Addon 로드 실패 시 Mock 객체 사용 (비상 계획)
    nativeAddon = {
        hello: () => "Hello from JavaScript Mock! (Native Addon 로드 실패)",
        getNodeVersion: () => `Mock Node.js version: ${process.version}`,
        add: (a, b) => {
            if (typeof a !== 'number' || typeof b !== 'number') {
                throw new TypeError('인자는 숫자여야 합니다');
            }
            return a + b;
        },
        createPoint: (x = 0, y = 0) => ({
            x: x,
            y: y,
            type: "Point",
            created_at: Date.now() / 1000,
            mock: true
        }),
        processArray: (arr) => {
            if (!Array.isArray(arr)) {
                throw new TypeError('배열 인자가 필요합니다');
            }
            const numbers = arr.filter(x => typeof x === 'number');
            if (numbers.length === 0) return null;
            
            const sum = numbers.reduce((a, b) => a + b, 0);
            return {
                count: numbers.length,
                sum: sum,
                average: sum / numbers.length,
                min: Math.min(...numbers),
                max: Math.max(...numbers),
                mock: true
            };
        },
        version: "3.0.0-mock",
        stage: "RODI Stage 2-3 - Mock Mode"
    };
}

/**
 * Native Addon이 정상적으로 로드되었는지 확인
 * @returns {boolean} 로드 성공 여부
 */
function isNativeAddonLoaded() {
    return !nativeAddon.version?.includes('mock');
}

/**
 * Native Addon 상태 정보 반환
 * @returns {object} 상태 정보
 */
function getAddonStatus() {
    return {
        loaded: isNativeAddonLoaded(),
        version: nativeAddon.version,
        stage: nativeAddon.stage,
        functions: Object.keys(nativeAddon).filter(key => typeof nativeAddon[key] === 'function')
    };
}

/**
 * 안전한 함수 호출 래퍼
 * @param {string} functionName 호출할 함수명
 * @param {...any} args 함수 인자들
 * @returns {any} 함수 실행 결과
 */
function safeCall(functionName, ...args) {
    try {
        if (typeof nativeAddon[functionName] !== 'function') {
            throw new Error(`함수 '${functionName}'이 존재하지 않습니다`);
        }
        
        const result = nativeAddon[functionName](...args);
        console.log(`[JS Wrapper] ${functionName}() 호출 성공`);
        return result;
        
    } catch (error) {
        console.error(`[JS Wrapper] ${functionName}() 호출 실패:`, error.message);
        throw error;
    }
}

// 모든 Native Addon 함수들을 래핑하여 export
module.exports = {
    // Native Addon 함수들
    hello: (...args) => safeCall('hello', ...args),
    getNodeVersion: (...args) => safeCall('getNodeVersion', ...args),
    add: (...args) => safeCall('add', ...args),
    createPoint: (...args) => safeCall('createPoint', ...args),
    processArray: (...args) => safeCall('processArray', ...args),
    
    // 메타 정보
    version: nativeAddon.version,
    stage: nativeAddon.stage,
    
    // 유틸리티 함수들
    isNativeAddonLoaded,
    getAddonStatus,
    
    // 원본 addon 객체 (고급 사용자용)
    _raw: nativeAddon
};