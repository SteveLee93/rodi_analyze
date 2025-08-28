// src/common/core-framework/lib/logger.js - 통합 로깅 시스템

const winston = require('winston');
const path = require('path');

/**
 * RODI 통합 로깅 시스템
 * 
 * 특징:
 * - 다양한 Transport 지원 (Console, File, HTTP)
 * - 로그 레벨별 분리
 * - 구조화된 로깅
 * - 성능 최적화
 * - 로그 회전 및 압축
 */

/**
 * 로거 생성 함수
 * @param {string} level - 로그 레벨 (error, warn, info, debug)
 * @param {object} options - 로거 옵션
 */
function createLogger(level = 'info', options = {}) {
    const {
        enableConsole = true,
        enableFile = true,
        logDir = './logs',
        maxSize = '20m',
        maxFiles = 5,
        datePattern = 'YYYY-MM-DD',
        format = 'detailed'  // 'simple', 'json', 'detailed'
    } = options;
    
    const transports = [];
    
    // 포맷터 정의
    const formats = {
        simple: winston.format.combine(
            winston.format.timestamp({ format: 'HH:mm:ss' }),
            winston.format.printf(info => `${info.timestamp} ${info.level}: ${info.message}`)
        ),
        
        json: winston.format.combine(
            winston.format.timestamp(),
            winston.format.json()
        ),
        
        detailed: winston.format.combine(
            winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
            winston.format.errors({ stack: true }),
            winston.format.printf(info => {
                let msg = `[${info.timestamp}] ${info.level.toUpperCase().padEnd(5)}: ${info.message}`;
                
                // 추가 메타데이터가 있으면 포함
                if (Object.keys(info).length > 3) { // timestamp, level, message 제외
                    const meta = {};
                    for (const key in info) {
                        if (!['timestamp', 'level', 'message', 'stack'].includes(key)) {
                            meta[key] = info[key];
                        }
                    }
                    if (Object.keys(meta).length > 0) {
                        msg += ` ${JSON.stringify(meta)}`;
                    }
                }
                
                // 스택 트레이스가 있으면 포함
                if (info.stack) {
                    msg += `\n${info.stack}`;
                }
                
                return msg;
            })
        )
    };
    
    // Console Transport
    if (enableConsole) {
        transports.push(new winston.transports.Console({
            level: level,
            format: winston.format.combine(
                winston.format.colorize(),
                formats[format]
            )
        }));
    }
    
    // File Transport
    if (enableFile) {
        // 일반 로그 파일
        transports.push(new winston.transports.File({
            filename: path.join(logDir, 'app.log'),
            level: level,
            format: formats.json,
            maxsize: maxSize,
            maxFiles: maxFiles
        }));
        
        // 에러 전용 파일
        transports.push(new winston.transports.File({
            filename: path.join(logDir, 'error.log'),
            level: 'error',
            format: formats.json,
            maxsize: maxSize,
            maxFiles: maxFiles
        }));
        
        // 디버그 전용 파일 (개발 환경)
        if (level === 'debug') {
            transports.push(new winston.transports.File({
                filename: path.join(logDir, 'debug.log'),
                level: 'debug',
                format: formats.json,
                maxsize: maxSize,
                maxFiles: maxFiles
            }));
        }
    }
    
    // Winston 로거 생성
    const logger = winston.createLogger({
        level: level,
        transports: transports,
        exitOnError: false,
        
        // 기본 메타데이터
        defaultMeta: {
            service: 'RODI-Core',
            version: '3.0.0',
            stage: 'core-framework'
        }
    });
    
    // 성능 로깅 확장
    logger.performance = function(name, duration, metadata = {}) {
        this.info(`[PERF] ${name}: ${duration.toFixed(2)}ms`, {
            type: 'performance',
            operation: name,
            duration: duration,
            ...metadata
        });
    };
    
    // 구조화된 로깅 확장
    logger.structured = function(level, message, data = {}) {
        this[level](message, {
            type: 'structured',
            ...data
        });
    };
    
    // 에러 로깅 확장
    logger.errorWithContext = function(message, error, context = {}) {
        this.error(message, {
            error: {
                name: error.name,
                message: error.message,
                stack: error.stack
            },
            context: context
        });
    };
    
    // 통계 수집을 위한 카운터
    logger.stats = {
        errors: 0,
        warnings: 0,
        info: 0,
        debug: 0
    };
    
    // 통계 업데이트 래퍼
    const originalLog = logger.log;
    logger.log = function(level, message, meta = {}) {
        // 통계 업데이트
        if (logger.stats.hasOwnProperty(level)) {
            logger.stats[level]++;
        }
        
        // 원본 로그 함수 호출
        return originalLog.call(this, level, message, meta);
    };
    
    // 로거 정보 출력
    logger.info('RODI Logger 초기화됨', {
        level: level,
        transports: transports.length,
        enableConsole: enableConsole,
        enableFile: enableFile
    });
    
    return logger;
}

/**
 * 기본 로거 인스턴스 (싱글톤)
 */
let defaultLogger = null;

function getDefaultLogger() {
    if (!defaultLogger) {
        defaultLogger = createLogger();
    }
    return defaultLogger;
}

/**
 * 모듈별 로거 생성
 * @param {string} moduleName - 모듈 이름
 * @param {object} options - 로거 옵션
 */
function createModuleLogger(moduleName, options = {}) {
    const logger = createLogger(options.level || 'info', options);
    
    // 모듈 이름을 기본 메타데이터에 추가
    logger.defaultMeta = {
        ...logger.defaultMeta,
        module: moduleName
    };
    
    return logger;
}

/**
 * 로깅 미들웨어 (Express용)
 */
function createLoggingMiddleware(logger) {
    return (req, res, next) => {
        const start = Date.now();
        
        res.on('finish', () => {
            const duration = Date.now() - start;
            const level = res.statusCode >= 400 ? 'warn' : 'info';
            
            logger[level](`${req.method} ${req.url}`, {
                type: 'http',
                method: req.method,
                url: req.url,
                status: res.statusCode,
                duration: duration,
                userAgent: req.get('User-Agent'),
                ip: req.ip
            });
        });
        
        next();
    };
}

/**
 * 로그 레벨 동적 변경
 */
function changeLogLevel(logger, newLevel) {
    logger.transports.forEach(transport => {
        transport.level = newLevel;
    });
    
    logger.info(`로그 레벨 변경됨: ${newLevel}`);
}

/**
 * 로거 상태 정보
 */
function getLoggerStatus(logger) {
    return {
        level: logger.level,
        transports: logger.transports.map(t => ({
            name: t.name,
            level: t.level,
            filename: t.filename
        })),
        stats: logger.stats
    };
}

module.exports = {
    createLogger,
    getDefaultLogger,
    createModuleLogger,
    createLoggingMiddleware,
    changeLogLevel,
    getLoggerStatus
};