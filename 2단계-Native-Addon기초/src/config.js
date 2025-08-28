// src/config.js - RODI 2단계 설정 관리 (1단계 + Native Addon 설정)
const config = {
    // 애플리케이션 설정
    appName: 'RODI Stage 2 - Native Addon Basics',
    version: '2.0.0',
    
    // 로깅 설정
    logLevel: process.env.LOG_LEVEL || 'info',
    logFile: process.env.LOG_FILE || 'app.log',
    
    // 환경 설정
    nodeEnv: process.env.NODE_ENV || 'development',
    
    // RODI 특화 설정 (2단계에서 업데이트)
    rodi: {
        coreFrameworkEnabled: false,  // 3단계에서 활성화
        nativeAddonEnabled: true,     // 2단계에서 활성화! 
        robotApiEnabled: false,       // 4단계에서 활성화
        scriptInterpreterEnabled: false, // 5단계에서 활성화
        microservicesEnabled: false, // 6단계에서 활성화
        webUIEnabled: false          // 7단계에서 활성화
    },
    
    // Native Addon 전용 설정 (2단계 새로 추가)
    nativeAddon: {
        buildPath: './src/native/build/Release/hello.node',
        fallbackToMock: true,  // 빌드 실패 시 Mock 사용
        performanceLogging: true,  // 성능 로깅 활성화
        memoryWarningThreshold: 100 * 1024 * 1024, // 100MB
        maxRetries: 3  // 로드 실패 시 재시도 횟수
    }
};

// 환경별 설정 오버라이드
if (config.nodeEnv === 'development') {
    config.logLevel = 'debug';
    config.nativeAddon.performanceLogging = true;
} else if (config.nodeEnv === 'production') {
    config.logLevel = 'warn';
    config.nativeAddon.performanceLogging = false;
}

// 설정 검증 (1단계에서 확장)
function validateConfig() {
    const requiredFields = ['appName', 'version', 'logLevel'];
    
    for (const field of requiredFields) {
        if (!config[field]) {
            throw new Error(`필수 설정 필드가 누락되었습니다: ${field}`);
        }
    }
    
    // Native Addon 설정 검증
    if (config.rodi.nativeAddonEnabled) {
        if (!config.nativeAddon.buildPath) {
            throw new Error('Native Addon이 활성화되었지만 buildPath가 설정되지 않음');
        }
    }
    
    return true;
}

// 설정 정보 출력 (2단계에서 확장)
function printConfig() {
    console.log('=== RODI 2단계 설정 정보 ===');
    console.log(`앱 이름: ${config.appName}`);
    console.log(`버전: ${config.version}`);
    console.log(`환경: ${config.nodeEnv}`);
    console.log(`로그 레벨: ${config.logLevel}`);
    console.log('--- RODI 기능 상태 ---');
    console.log(`Native Addon: ${config.rodi.nativeAddonEnabled ? '✅' : '❌'}`);
    console.log(`Core Framework: ${config.rodi.coreFrameworkEnabled ? '✅' : '❌'} (3단계)`);
    console.log(`Robot API: ${config.rodi.robotApiEnabled ? '✅' : '❌'} (4단계)`);
    console.log(`Script Interpreter: ${config.rodi.scriptInterpreterEnabled ? '✅' : '❌'} (5단계)`);
    console.log(`Microservices: ${config.rodi.microservicesEnabled ? '✅' : '❌'} (6단계)`);
    console.log(`Web UI: ${config.rodi.webUIEnabled ? '✅' : '❌'} (7단계)`);
    console.log('==========================');
}

module.exports = {
    ...config,
    validateConfig,
    printConfig
};