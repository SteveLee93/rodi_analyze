// src/common/core-framework/modules/moduleManager.js - 모듈 생명주기 관리

/**
 * ModuleManager - RODI 모듈 생명주기 관리자
 * 
 * 특징:
 * - 모듈의 초기화, 시작, 정지, 해제 관리
 * - 모듈 간 의존성 관리
 * - 모듈 상태 추적
 * - 자동 오류 복구
 * - 모듈 메타데이터 관리
 */
class ModuleManager {
    constructor(eventAggregator, logger) {
        this.eventAggregator = eventAggregator;
        this.logger = logger;
        
        this.modules = new Map();
        this.moduleStates = new Map();
        this.startOrder = [];
        
        // 모듈 상태 enum
        this.ModuleState = {
            REGISTERED: 'registered',
            INITIALIZING: 'initializing', 
            INITIALIZED: 'initialized',
            STARTING: 'starting',
            STARTED: 'started',
            STOPPING: 'stopping',
            STOPPED: 'stopped',
            ERROR: 'error'
        };
        
        this.logger.debug('[ModuleManager] 초기화됨');
    }
    
    /**
     * 모듈 추가
     * @param {string} name - 모듈 이름
     * @param {object} module - 모듈 객체
     * @param {object} metadata - 모듈 메타데이터
     */
    addModule(name, module, metadata = {}) {
        if (this.modules.has(name)) {
            throw new Error(`모듈 '${name}'이 이미 등록됨`);
        }
        
        const moduleDescriptor = {
            name,
            module,
            metadata: {
                version: '1.0.0',
                description: '',
                dependencies: [],
                tags: [],
                ...metadata
            },
            addedAt: new Date()
        };
        
        this.modules.set(name, moduleDescriptor);
        this.moduleStates.set(name, this.ModuleState.REGISTERED);
        
        this.logger.info(`[MODULE] 모듈 추가됨: ${name}`);
        
        // 이벤트 발행
        this.eventAggregator.publish('module.registered', {
            name,
            metadata: moduleDescriptor.metadata
        });
        
        return this;
    }
    
    /**
     * 모듈 제거
     * @param {string} name - 모듈 이름
     */
    removeModule(name) {
        if (!this.modules.has(name)) {
            return false;
        }
        
        const currentState = this.moduleStates.get(name);
        
        // 실행 중인 모듈은 먼저 정지
        if (currentState === this.ModuleState.STARTED) {
            this.stopModule(name);
        }
        
        this.modules.delete(name);
        this.moduleStates.delete(name);
        
        // 시작 순서에서 제거
        const index = this.startOrder.indexOf(name);
        if (index !== -1) {
            this.startOrder.splice(index, 1);
        }
        
        this.logger.info(`[MODULE] 모듈 제거됨: ${name}`);
        
        // 이벤트 발행
        this.eventAggregator.publish('module.unregistered', { name });
        
        return true;
    }
    
    /**
     * 모듈 초기화
     * @param {string} name - 모듈 이름
     */
    async initializeModule(name) {
        const moduleDescriptor = this.modules.get(name);
        if (!moduleDescriptor) {
            throw new Error(`모듈 '${name}'을 찾을 수 없음`);
        }
        
        const currentState = this.moduleStates.get(name);
        if (currentState !== this.ModuleState.REGISTERED) {
            this.logger.warn(`모듈 '${name}'은 이미 초기화됨 (상태: ${currentState})`);
            return;
        }
        
        try {
            this.moduleStates.set(name, this.ModuleState.INITIALIZING);
            
            this.logger.info(`[MODULE] 모듈 초기화 중: ${name}`);
            
            // 의존성 확인 및 초기화
            await this._initializeDependencies(name);
            
            // 모듈에 initialize 메서드가 있으면 호출
            const { module } = moduleDescriptor;
            if (typeof module.initialize === 'function') {
                await module.initialize();
            }
            
            this.moduleStates.set(name, this.ModuleState.INITIALIZED);
            
            this.logger.info(`[MODULE] 모듈 초기화 완료: ${name}`);
            
            // 이벤트 발행
            this.eventAggregator.publish('module.initialized', { name });
            
        } catch (error) {
            this.moduleStates.set(name, this.ModuleState.ERROR);
            this.logger.error(`모듈 초기화 실패: ${name}`, error);
            
            // 에러 이벤트 발행
            this.eventAggregator.publish('module.error', {
                name,
                phase: 'initialize',
                error: error.message
            });
            
            throw error;
        }
    }
    
    /**
     * 모듈 시작
     * @param {string} name - 모듈 이름
     */
    async startModule(name) {
        const moduleDescriptor = this.modules.get(name);
        if (!moduleDescriptor) {
            throw new Error(`모듈 '${name}'을 찾을 수 없음`);
        }
        
        const currentState = this.moduleStates.get(name);
        
        // 등록 상태면 먼저 초기화
        if (currentState === this.ModuleState.REGISTERED) {
            await this.initializeModule(name);
        }
        
        // 이미 시작됨
        if (currentState === this.ModuleState.STARTED) {
            this.logger.warn(`모듈 '${name}'은 이미 시작됨`);
            return;
        }
        
        // 초기화되지 않음
        if (this.moduleStates.get(name) !== this.ModuleState.INITIALIZED) {
            throw new Error(`모듈 '${name}'이 초기화되지 않음`);
        }
        
        try {
            this.moduleStates.set(name, this.ModuleState.STARTING);
            
            this.logger.info(`[MODULE] 모듈 시작 중: ${name}`);
            
            // 의존성 모듈들 먼저 시작
            await this._startDependencies(name);
            
            // 모듈에 start 메서드가 있으면 호출
            const { module } = moduleDescriptor;
            if (typeof module.start === 'function') {
                await module.start();
            }
            
            this.moduleStates.set(name, this.ModuleState.STARTED);
            
            // 시작 순서에 추가
            if (!this.startOrder.includes(name)) {
                this.startOrder.push(name);
            }
            
            this.logger.info(`[MODULE] 모듈 시작 완료: ${name}`);
            
            // 이벤트 발행
            this.eventAggregator.publish('module.started', { name });
            
        } catch (error) {
            this.moduleStates.set(name, this.ModuleState.ERROR);
            this.logger.error(`모듈 시작 실패: ${name}`, error);
            
            // 에러 이벤트 발행
            this.eventAggregator.publish('module.error', {
                name,
                phase: 'start',
                error: error.message
            });
            
            throw error;
        }
    }
    
    /**
     * 모듈 정지
     * @param {string} name - 모듈 이름
     */
    async stopModule(name) {
        const moduleDescriptor = this.modules.get(name);
        if (!moduleDescriptor) {
            throw new Error(`모듈 '${name}'을 찾을 수 없음`);
        }
        
        const currentState = this.moduleStates.get(name);
        if (currentState !== this.ModuleState.STARTED) {
            this.logger.warn(`모듈 '${name}'이 시작 상태가 아님 (상태: ${currentState})`);
            return;
        }
        
        try {
            this.moduleStates.set(name, this.ModuleState.STOPPING);
            
            this.logger.info(`[MODULE] 모듈 정지 중: ${name}`);
            
            // 모듈에 stop 메서드가 있으면 호출
            const { module } = moduleDescriptor;
            if (typeof module.stop === 'function') {
                await module.stop();
            }
            
            this.moduleStates.set(name, this.ModuleState.STOPPED);
            
            // 시작 순서에서 제거
            const index = this.startOrder.indexOf(name);
            if (index !== -1) {
                this.startOrder.splice(index, 1);
            }
            
            this.logger.info(`[MODULE] 모듈 정지 완료: ${name}`);
            
            // 이벤트 발행
            this.eventAggregator.publish('module.stopped', { name });
            
        } catch (error) {
            this.moduleStates.set(name, this.ModuleState.ERROR);
            this.logger.error(`모듈 정지 실패: ${name}`, error);
            
            // 에러 이벤트 발행
            this.eventAggregator.publish('module.error', {
                name,
                phase: 'stop',
                error: error.message
            });
            
            throw error;
        }
    }
    
    /**
     * 모든 모듈 시작
     */
    async startAllModules() {
        const moduleNames = Array.from(this.modules.keys());
        
        this.logger.info(`[MODULE] 모든 모듈 시작 중 (${moduleNames.length}개)`);
        
        for (const name of moduleNames) {
            try {
                await this.startModule(name);
            } catch (error) {
                this.logger.error(`모듈 시작 실패 (계속 진행): ${name}`, error);
            }
        }
        
        this.logger.info(`[MODULE] 모든 모듈 시작 완료`);
    }
    
    /**
     * 모든 모듈 정지 (역순)
     */
    async stopAllModules() {
        const stopOrder = [...this.startOrder].reverse();
        
        this.logger.info(`[MODULE] 모든 모듈 정지 중 (${stopOrder.length}개)`);
        
        for (const name of stopOrder) {
            try {
                await this.stopModule(name);
            } catch (error) {
                this.logger.error(`모듈 정지 실패 (계속 진행): ${name}`, error);
            }
        }
        
        this.logger.info(`[MODULE] 모든 모듈 정지 완료`);
    }
    
    /**
     * 모듈 상태 조회
     */
    getModuleState(name) {
        return this.moduleStates.get(name);
    }
    
    /**
     * 모듈 정보 조회
     */
    getModuleInfo(name) {
        const moduleDescriptor = this.modules.get(name);
        if (!moduleDescriptor) {
            return null;
        }
        
        return {
            name: moduleDescriptor.name,
            state: this.moduleStates.get(name),
            metadata: moduleDescriptor.metadata,
            addedAt: moduleDescriptor.addedAt
        };
    }
    
    /**
     * 모든 모듈 정보 조회
     */
    getAllModules() {
        const result = [];
        
        for (const name of this.modules.keys()) {
            result.push(this.getModuleInfo(name));
        }
        
        return result;
    }
    
    /**
     * 의존성 초기화
     */
    async _initializeDependencies(moduleName) {
        const moduleDescriptor = this.modules.get(moduleName);
        const dependencies = moduleDescriptor.metadata.dependencies || [];
        
        for (const dependency of dependencies) {
            if (!this.modules.has(dependency)) {
                throw new Error(`의존성 모듈 '${dependency}'를 찾을 수 없음 (${moduleName})`);
            }
            
            const depState = this.moduleStates.get(dependency);
            if (depState === this.ModuleState.REGISTERED) {
                await this.initializeModule(dependency);
            }
        }
    }
    
    /**
     * 의존성 시작
     */
    async _startDependencies(moduleName) {
        const moduleDescriptor = this.modules.get(moduleName);
        const dependencies = moduleDescriptor.metadata.dependencies || [];
        
        for (const dependency of dependencies) {
            const depState = this.moduleStates.get(dependency);
            if (depState !== this.ModuleState.STARTED) {
                await this.startModule(dependency);
            }
        }
    }
    
    /**
     * 통계 정보
     */
    getStatistics() {
        const states = {};
        for (const state of this.moduleStates.values()) {
            states[state] = (states[state] || 0) + 1;
        }
        
        return {
            totalModules: this.modules.size,
            startedModules: this.startOrder.length,
            states
        };
    }
    
    /**
     * 헬스 체크
     */
    healthCheck() {
        const stats = this.getStatistics();
        const errorCount = stats.states.error || 0;
        
        return {
            healthy: errorCount === 0,
            ...stats,
            startOrder: this.startOrder
        };
    }
}

module.exports = ModuleManager;