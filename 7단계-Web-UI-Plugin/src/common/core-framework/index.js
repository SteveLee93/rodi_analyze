// src/common/core-framework/index.js - RODI Core Framework 메인 진입점

const winston = require('winston');
const _ = require('lodash');
const EventEmitter = require('eventemitter3');

// Core Framework 모듈들
const EventAggregator = require('./modules/eventAggregator');
const ServiceContainer = require('./modules/serviceContainer');
const ModuleManager = require('./modules/moduleManager');
const { createLogger } = require('./lib/logger');
const { initializeGlobalObjects } = require('./lib/globalObjects');

/**
 * RODI Core Framework
 * 전체 애플리케이션의 중앙 집중식 관리자
 */
class CoreFramework {
    constructor(options = {}) {
        this.options = {
            logLevel: 'info',
            enableGlobalObjects: true,
            autoStart: false,
            ...options
        };
        
        this.isInitialized = false;
        this.isStarted = false;
        
        // 핵심 컴포넌트들
        this.logger = null;
        this.eventAggregator = null;
        this.serviceContainer = null;
        this.moduleManager = null;
        
        // 상태 관리
        this.startTime = null;
        this.modules = new Map();
        
        console.log('[CoreFramework] 생성자 호출');
    }
    
    /**
     * Core Framework 초기화
     */
    async initialize() {
        if (this.isInitialized) {
            console.log('[CoreFramework] 이미 초기화됨');
            return;
        }
        
        try {
            console.log('[CoreFramework] 초기화 시작...');
            
            // 1. 로거 초기화
            this.logger = createLogger(this.options.logLevel);
            this.logger.info('Core Framework 로거 초기화 완료');
            
            // 2. 이벤트 시스템 초기화
            this.eventAggregator = new EventAggregator();
            this.logger.info('EventAggregator 초기화 완료');
            
            // 3. 서비스 컨테이너 초기화
            this.serviceContainer = new ServiceContainer();
            this.logger.info('ServiceContainer 초기화 완료');
            
            // 4. 모듈 매니저 초기화
            this.moduleManager = new ModuleManager(this.eventAggregator, this.logger);
            this.logger.info('ModuleManager 초기화 완료');
            
            // 5. 기본 서비스들 등록
            this._registerCoreServices();
            
            // 6. 글로벌 객체 설정
            if (this.options.enableGlobalObjects) {
                this._initializeGlobalObjects();
                this.logger.info('글로벌 객체 초기화 완료');
            }
            
            // 7. 시스템 이벤트 리스너 등록
            this._registerSystemEventListeners();
            
            this.isInitialized = true;
            this.logger.info('🎉 RODI Core Framework 초기화 완료');
            
            // 초기화 완료 이벤트 발행
            this.eventAggregator.publish('core.initialized', {
                timestamp: new Date(),
                version: '3.0.0'
            });
            
        } catch (error) {
            console.error('[CoreFramework] 초기화 실패:', error);
            throw error;
        }
    }
    
    /**
     * Core Framework 시작
     */
    async start() {
        if (!this.isInitialized) {
            await this.initialize();
        }
        
        if (this.isStarted) {
            this.logger.warn('Core Framework가 이미 시작됨');
            return;
        }
        
        try {
            this.logger.info('Core Framework 시작 중...');
            this.startTime = new Date();
            
            // 시스템 시작 이벤트 발행
            this.eventAggregator.publish('system.startup', {
                startTime: this.startTime,
                version: '3.0.0'
            });
            
            this.isStarted = true;
            this.logger.info('✅ RODI Core Framework 시작 완료');
            
        } catch (error) {
            this.logger.error('Core Framework 시작 실패:', error);
            throw error;
        }
    }
    
    /**
     * Core Framework 정지
     */
    async stop() {
        if (!this.isStarted) {
            return;
        }
        
        try {
            this.logger.info('Core Framework 정지 중...');
            
            // 시스템 종료 이벤트 발행
            this.eventAggregator.publish('system.shutdown', {
                startTime: this.startTime,
                endTime: new Date(),
                uptime: Date.now() - this.startTime.getTime()
            });
            
            // 모듈들 정지
            await this.moduleManager.stopAllModules();
            
            // 이벤트 리스너 정리
            this.eventAggregator.removeAllListeners();
            
            this.isStarted = false;
            this.logger.info('✅ Core Framework 정지 완료');
            
        } catch (error) {
            this.logger.error('Core Framework 정지 실패:', error);
            throw error;
        }
    }
    
    /**
     * 핵심 서비스들을 서비스 컨테이너에 등록
     */
    _registerCoreServices() {
        this.serviceContainer.register('logger', this.logger);
        this.serviceContainer.register('eventAggregator', this.eventAggregator);
        this.serviceContainer.register('serviceContainer', this.serviceContainer);
        this.serviceContainer.register('moduleManager', this.moduleManager);
        
        this.logger.debug('핵심 서비스들 등록 완료');
    }
    
    /**
     * 글로벌 객체 초기화
     */
    _initializeGlobalObjects() {
        global.$logger = this.logger;
        global.$lodash = _;
        global.$eventAggregator = this.eventAggregator;
        global.$serviceContainer = this.serviceContainer;
        global.$moduleManager = this.moduleManager;
        
        // RODI 전용 글로벌 객체
        global.TGOS_CODES = {
            SUCCESS: 0,
            ERROR_GENERAL: 1000,
            ERROR_INVALID_PARAM: 1001,
            ERROR_NOT_INITIALIZED: 1002,
            ERROR_ALREADY_RUNNING: 1003,
            ERROR_NOT_CONNECTED: 1004
        };
        
        this.logger.debug('글로벌 객체 설정 완료');
    }
    
    /**
     * 시스템 이벤트 리스너 등록
     */
    _registerSystemEventListeners() {
        // 시스템 시작 이벤트
        this.eventAggregator.subscribe('system.startup', (data) => {
            this.logger.info(`시스템 시작됨: ${data.startTime}`);
        });
        
        // 시스템 종료 이벤트
        this.eventAggregator.subscribe('system.shutdown', (data) => {
            const uptimeSeconds = Math.round(data.uptime / 1000);
            this.logger.info(`시스템 종료됨 (가동시간: ${uptimeSeconds}초)`);
        });
        
        // 에러 이벤트
        this.eventAggregator.subscribe('system.error', (error) => {
            this.logger.error('시스템 오류 발생:', error);
        });
        
        // 모듈 생명주기 이벤트
        this.eventAggregator.subscribe('module.loaded', (data) => {
            this.logger.info(`모듈 로드됨: ${data.name}`);
        });
        
        this.eventAggregator.subscribe('module.started', (data) => {
            this.logger.info(`모듈 시작됨: ${data.name}`);
        });
        
        this.eventAggregator.subscribe('module.stopped', (data) => {
            this.logger.info(`모듈 정지됨: ${data.name}`);
        });
        
        this.logger.debug('시스템 이벤트 리스너 등록 완료');
    }
    
    /**
     * 모듈 등록
     */
    registerModule(name, module) {
        if (this.modules.has(name)) {
            throw new Error(`모듈 '${name}'이 이미 등록됨`);
        }
        
        this.modules.set(name, module);
        this.moduleManager.addModule(name, module);
        
        this.logger.info(`모듈 등록됨: ${name}`);
        
        // 모듈 등록 이벤트 발행
        this.eventAggregator.publish('module.registered', {
            name: name,
            timestamp: new Date()
        });
    }
    
    /**
     * 모듈 해제
     */
    unregisterModule(name) {
        if (!this.modules.has(name)) {
            throw new Error(`모듈 '${name}'을 찾을 수 없음`);
        }
        
        this.moduleManager.removeModule(name);
        this.modules.delete(name);
        
        this.logger.info(`모듈 해제됨: ${name}`);
        
        // 모듈 해제 이벤트 발행
        this.eventAggregator.publish('module.unregistered', {
            name: name,
            timestamp: new Date()
        });
    }
    
    /**
     * 상태 정보 반환
     */
    getStatus() {
        return {
            isInitialized: this.isInitialized,
            isStarted: this.isStarted,
            startTime: this.startTime,
            uptime: this.startTime ? Date.now() - this.startTime.getTime() : 0,
            moduleCount: this.modules.size,
            modules: Array.from(this.modules.keys()),
            version: '3.0.0'
        };
    }
    
    /**
     * 헬스 체크
     */
    healthCheck() {
        const status = this.getStatus();
        const health = {
            healthy: true,
            timestamp: new Date(),
            ...status,
            checks: {
                logger: !!this.logger,
                eventAggregator: !!this.eventAggregator,
                serviceContainer: !!this.serviceContainer,
                moduleManager: !!this.moduleManager
            }
        };
        
        // 각 컴포넌트 상태 확인
        health.healthy = Object.values(health.checks).every(check => check === true);
        
        return health;
    }
}

// 싱글톤 인스턴스
let coreFrameworkInstance = null;

/**
 * Core Framework 싱글톤 인스턴스 반환
 */
function getCoreFramework(options = {}) {
    if (!coreFrameworkInstance) {
        coreFrameworkInstance = new CoreFramework(options);
    }
    return coreFrameworkInstance;
}

/**
 * Core Framework 초기화 및 시작 (편의 함수)
 */
async function initializeCoreFramework(options = {}) {
    const framework = getCoreFramework(options);
    await framework.initialize();
    
    if (options.autoStart !== false) {
        await framework.start();
    }
    
    return framework;
}

module.exports = {
    CoreFramework,
    getCoreFramework,
    initializeCoreFramework
};