// src/config.js - RODI 3단계 설정 관리 (1-2단계 + Core Framework 설정)
const config = {
    // 애플리케이션 설정
    appName: 'RODI Stage 3 - Core Framework',
    version: '3.0.0',
    
    // 로깅 설정
    logLevel: process.env.LOG_LEVEL || 'info',
    logFile: process.env.LOG_FILE || 'app.log',
    
    // 환경 설정
    nodeEnv: process.env.NODE_ENV || 'development',
    
    // RODI 특화 설정 (3단계에서 업데이트)
    rodi: {
        coreFrameworkEnabled: true,   // 3단계에서 활성화! 
        nativeAddonEnabled: true,     // 2단계에서 활성화 
        robotApiEnabled: false,       // 4단계에서 활성화
        scriptInterpreterEnabled: false, // 5단계에서 활성화
        microservicesEnabled: false, // 6단계에서 활성화
        webUIEnabled: false          // 7단계에서 활성화
    },
    
    // Native Addon 설정 (2단계)
    nativeAddon: {
        buildPath: './src/native/build/Release/hello.node',
        fallbackToMock: true,
        performanceLogging: true,
        memoryWarningThreshold: 100 * 1024 * 1024,
        maxRetries: 3
    },
    
    // Core Framework 설정 (3단계 새로 추가)
    coreFramework: {
        enableGlobalObjects: true,       // 글로벌 객체 활성화
        autoStart: true,                 // 자동 시작
        eventHistorySize: 1000,          // 이벤트 히스토리 크기
        serviceLifetimeDefault: 'singleton', // 기본 서비스 생명주기
        moduleLoadTimeout: 5000,         // 모듈 로드 타임아웃 (ms)
        logPerformance: true,            // 성능 로깅
        enableDebugHelpers: true,        // 디버그 헬퍼 활성화
        healthCheckInterval: 30000       // 헬스 체크 간격 (ms)
    }
};

// 환경별 설정 오버라이드
if (config.nodeEnv === 'development') {
    config.logLevel = 'debug';
    config.coreFramework.logPerformance = true;
    config.coreFramework.enableDebugHelpers = true;
} else if (config.nodeEnv === 'production') {
    config.logLevel = 'warn';
    config.coreFramework.logPerformance = false;
    config.coreFramework.enableDebugHelpers = false;
}

// 설정 검증 (1-2단계에서 확장)
function validateConfig() {
    const requiredFields = ['appName', 'version', 'logLevel'];
    
    for (const field of requiredFields) {
        if (!config[field]) {
            throw new Error(`필수 설정 필드가 누락되었습니다: ${field}`);
        }
    }
    
    // Native Addon 설정 검증 (2단계)
    if (config.rodi.nativeAddonEnabled) {
        if (!config.nativeAddon.buildPath) {
            throw new Error('Native Addon이 활성화되었지만 buildPath가 설정되지 않음');
        }
    }
    
    // Core Framework 설정 검증 (3단계)
    if (config.rodi.coreFrameworkEnabled) {
        if (config.coreFramework.eventHistorySize < 100) {
            console.warn('이벤트 히스토리 크기가 너무 작습니다 (최소 100 권장)');
        }
        if (config.coreFramework.moduleLoadTimeout < 1000) {
            console.warn('모듈 로드 타임아웃이 너무 짧습니다 (최소 1000ms 권장)');
        }
    }
    
    return true;
}

// 설정 정보 출력 (3단계에서 확장)
function printConfig() {
    console.log('=== RODI 3단계 설정 정보 ===');
    console.log(`앱 이름: ${config.appName}`);
    console.log(`버전: ${config.version}`);
    console.log(`환경: ${config.nodeEnv}`);
    console.log(`로그 레벨: ${config.logLevel}`);
    console.log('--- RODI 기능 상태 ---');
    console.log(`Core Framework: ${config.rodi.coreFrameworkEnabled ? '✅' : '❌'} (3단계)`);
    console.log(`Native Addon: ${config.rodi.nativeAddonEnabled ? '✅' : '❌'} (2단계)`);
    console.log(`Robot API: ${config.rodi.robotApiEnabled ? '✅' : '❌'} (4단계)`);
    console.log(`Script Interpreter: ${config.rodi.scriptInterpreterEnabled ? '✅' : '❌'} (5단계)`);
    console.log(`Microservices: ${config.rodi.microservicesEnabled ? '✅' : '❌'} (6단계)`);
    console.log(`Web UI: ${config.rodi.webUIEnabled ? '✅' : '❌'} (7단계)`);
    console.log('--- Core Framework 설정 ---');
    console.log(`글로벌 객체: ${config.coreFramework.enableGlobalObjects ? '✅' : '❌'}`);
    console.log(`자동 시작: ${config.coreFramework.autoStart ? '✅' : '❌'}`);
    console.log(`성능 로깅: ${config.coreFramework.logPerformance ? '✅' : '❌'}`);
    console.log(`디버그 헬퍼: ${config.coreFramework.enableDebugHelpers ? '✅' : '❌'}`);
    console.log('==========================');
}

module.exports = {
    ...config,
    validateConfig,
    printConfig
};