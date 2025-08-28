// src/config.js - RODI 설정 관리
const config = {
    // 애플리케이션 설정
    appName: 'RODI Stage 1 - Node.js Basics',
    version: '1.0.0',
    
    // 로깅 설정
    logLevel: process.env.LOG_LEVEL || 'info',
    logFile: process.env.LOG_FILE || 'app.log',
    
    // 환경 설정
    nodeEnv: process.env.NODE_ENV || 'development',
    
    // RODI 특화 설정
    rodi: {
        coreFrameworkEnabled: false,  // 3단계에서 활성화
        nativeAddonEnabled: false,    // 2단계에서 활성화
        robotApiEnabled: false,       // 4단계에서 활성화
        scriptInterpreterEnabled: false, // 5단계에서 활성화
        microservicesEnabled: false, // 6단계에서 활성화
        webUIEnabled: false          // 7단계에서 활성화
    }
};

// 환경별 설정 오버라이드
if (config.nodeEnv === 'development') {
    config.logLevel = 'debug';
} else if (config.nodeEnv === 'production') {
    config.logLevel = 'warn';
}

// 설정 검증
function validateConfig() {
    const requiredFields = ['appName', 'version', 'logLevel'];
    
    for (const field of requiredFields) {
        if (!config[field]) {
            throw new Error(`필수 설정 필드가 누락되었습니다: ${field}`);
        }
    }
    
    return true;
}

// 설정 정보 출력
function printConfig() {
    console.log('=== RODI 1단계 설정 정보 ===');
    console.log(`앱 이름: ${config.appName}`);
    console.log(`버전: ${config.version}`);
    console.log(`환경: ${config.nodeEnv}`);
    console.log(`로그 레벨: ${config.logLevel}`);
    console.log('==========================');
}

module.exports = {
    ...config,
    validateConfig,
    printConfig
};