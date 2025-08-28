// src/common/core-framework/modules/serviceContainer.js - 의존성 주입 컨테이너

/**
 * ServiceContainer - RODI 의존성 주입 시스템
 * 
 * 특징:
 * - 싱글톤과 Transient 인스턴스 지원
 * - 팩토리 함수 지원
 * - 순환 의존성 감지
 * - 생명주기 관리
 * - 자동 해제 (dispose) 패턴 지원
 */
class ServiceContainer {
    constructor() {
        this.services = new Map();
        this.instances = new Map();
        this.resolutionStack = [];
        
        console.log('[ServiceContainer] 초기화됨');
    }
    
    /**
     * 서비스 등록
     * @param {string} name - 서비스 이름
     * @param {any} implementation - 구현체 (클래스, 인스턴스, 팩토리 함수)
     * @param {object} options - 등록 옵션
     */
    register(name, implementation, options = {}) {
        const {
            lifetime = 'singleton',    // 'singleton', 'transient', 'scoped'
            factory = false,           // 팩토리 함수 여부
            dependencies = [],         // 의존성 목록
            tags = []                 // 서비스 태그
        } = options;
        
        if (this.services.has(name)) {
            if (global.$logger) {
                global.$logger.warn(`서비스 '${name}' 재등록됨`);
            }
        }
        
        const serviceDescriptor = {
            name,
            implementation,
            lifetime,
            factory,
            dependencies,
            tags,
            registeredAt: new Date()
        };
        
        this.services.set(name, serviceDescriptor);
        
        if (global.$logger) {
            global.$logger.debug(`[REGISTER] 서비스 등록: ${name} (${lifetime})`);
        }
        
        return this;
    }
    
    /**
     * 싱글톤 서비스 등록 (편의 메서드)
     */
    registerSingleton(name, implementation, options = {}) {
        return this.register(name, implementation, { ...options, lifetime: 'singleton' });
    }
    
    /**
     * Transient 서비스 등록 (편의 메서드)
     */
    registerTransient(name, implementation, options = {}) {
        return this.register(name, implementation, { ...options, lifetime: 'transient' });
    }
    
    /**
     * 팩토리 함수 등록 (편의 메서드)
     */
    registerFactory(name, factory, options = {}) {
        return this.register(name, factory, { ...options, factory: true });
    }
    
    /**
     * 서비스 해결 (Resolve)
     * @param {string} name - 서비스 이름
     * @param {object} parameters - 추가 매개변수
     */
    resolve(name, parameters = {}) {
        // 순환 의존성 검사
        if (this.resolutionStack.includes(name)) {
            const cycle = this.resolutionStack.concat(name).join(' -> ');
            throw new Error(`순환 의존성 감지: ${cycle}`);
        }
        
        const serviceDescriptor = this.services.get(name);
        if (!serviceDescriptor) {
            throw new Error(`서비스 '${name}'을 찾을 수 없음`);
        }
        
        try {
            this.resolutionStack.push(name);
            
            // 싱글톤 인스턴스가 이미 있으면 반환
            if (serviceDescriptor.lifetime === 'singleton' && this.instances.has(name)) {
                return this.instances.get(name);
            }
            
            let instance;
            
            if (serviceDescriptor.factory) {
                // 팩토리 함수 실행
                instance = this._createFromFactory(serviceDescriptor, parameters);
            } else if (typeof serviceDescriptor.implementation === 'function') {
                // 클래스 생성자 실행
                instance = this._createFromConstructor(serviceDescriptor, parameters);
            } else {
                // 이미 생성된 인스턴스
                instance = serviceDescriptor.implementation;
            }
            
            // 싱글톤인 경우 인스턴스 저장
            if (serviceDescriptor.lifetime === 'singleton') {
                this.instances.set(name, instance);
            }
            
            if (global.$logger) {
                global.$logger.debug(`[RESOLVE] 서비스 해결: ${name}`);
            }
            
            return instance;
            
        } finally {
            this.resolutionStack.pop();
        }
    }
    
    /**
     * 팩토리 함수에서 인스턴스 생성
     */
    _createFromFactory(serviceDescriptor, parameters) {
        const { implementation: factory, dependencies } = serviceDescriptor;
        
        // 의존성 해결
        const resolvedDependencies = dependencies.map(dep => this.resolve(dep));
        
        // 팩토리 함수 실행
        return factory(this, ...resolvedDependencies, parameters);
    }
    
    /**
     * 생성자에서 인스턴스 생성
     */
    _createFromConstructor(serviceDescriptor, parameters) {
        const { implementation: Constructor, dependencies } = serviceDescriptor;
        
        // 의존성 해결
        const resolvedDependencies = dependencies.map(dep => this.resolve(dep));
        
        // 생성자 실행
        return new Constructor(...resolvedDependencies, parameters);
    }
    
    /**
     * 서비스 등록 확인
     */
    isRegistered(name) {
        return this.services.has(name);
    }
    
    /**
     * 서비스 해제
     */
    unregister(name) {
        if (!this.services.has(name)) {
            return false;
        }
        
        // 인스턴스가 있으면 dispose 시도
        if (this.instances.has(name)) {
            const instance = this.instances.get(name);
            
            // dispose 메서드가 있으면 호출
            if (instance && typeof instance.dispose === 'function') {
                try {
                    instance.dispose();
                    if (global.$logger) {
                        global.$logger.debug(`[DISPOSE] 서비스 해제: ${name}`);
                    }
                } catch (error) {
                    if (global.$logger) {
                        global.$logger.error(`서비스 해제 실패: ${name}`, error);
                    }
                }
            }
            
            this.instances.delete(name);
        }
        
        this.services.delete(name);
        
        if (global.$logger) {
            global.$logger.debug(`[UNREGISTER] 서비스 등록 해제: ${name}`);
        }
        
        return true;
    }
    
    /**
     * 모든 서비스 해제
     */
    clear() {
        // 모든 인스턴스 dispose
        for (const [name, instance] of this.instances) {
            if (instance && typeof instance.dispose === 'function') {
                try {
                    instance.dispose();
                } catch (error) {
                    if (global.$logger) {
                        global.$logger.error(`서비스 해제 실패: ${name}`, error);
                    }
                }
            }
        }
        
        this.services.clear();
        this.instances.clear();
        
        if (global.$logger) {
            global.$logger.debug('[CLEAR] 모든 서비스 해제됨');
        }
    }
    
    /**
     * 등록된 서비스 목록 반환
     */
    getRegisteredServices() {
        return Array.from(this.services.keys());
    }
    
    /**
     * 서비스 정보 반환
     */
    getServiceInfo(name) {
        const descriptor = this.services.get(name);
        if (!descriptor) {
            return null;
        }
        
        return {
            name: descriptor.name,
            lifetime: descriptor.lifetime,
            factory: descriptor.factory,
            dependencies: descriptor.dependencies,
            tags: descriptor.tags,
            registeredAt: descriptor.registeredAt,
            hasInstance: this.instances.has(name)
        };
    }
    
    /**
     * 태그로 서비스 찾기
     */
    getServicesByTag(tag) {
        const result = [];
        
        for (const [name, descriptor] of this.services) {
            if (descriptor.tags.includes(tag)) {
                result.push(name);
            }
        }
        
        return result;
    }
    
    /**
     * 의존성 그래프 생성
     */
    getDependencyGraph() {
        const graph = {};
        
        for (const [name, descriptor] of this.services) {
            graph[name] = descriptor.dependencies;
        }
        
        return graph;
    }
    
    /**
     * 서비스 컨테이너 통계
     */
    getStatistics() {
        return {
            totalServices: this.services.size,
            activeInstances: this.instances.size,
            singletonServices: Array.from(this.services.values()).filter(s => s.lifetime === 'singleton').length,
            transientServices: Array.from(this.services.values()).filter(s => s.lifetime === 'transient').length,
            factoryServices: Array.from(this.services.values()).filter(s => s.factory).length
        };
    }
    
    /**
     * 헬스 체크
     */
    healthCheck() {
        const stats = this.getStatistics();
        
        return {
            healthy: true,
            ...stats,
            memoryUsage: {
                services: this.services.size,
                instances: this.instances.size
            }
        };
    }
    
    /**
     * 서비스 생명주기 이벤트 발행
     */
    _publishLifecycleEvent(eventName, serviceName, data = {}) {
        if (global.$eventAggregator) {
            global.$eventAggregator.publish(`service.${eventName}`, {
                serviceName,
                timestamp: new Date(),
                ...data
            });
        }
    }
}

module.exports = ServiceContainer;