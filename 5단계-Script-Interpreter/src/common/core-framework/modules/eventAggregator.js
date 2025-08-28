// src/common/core-framework/modules/eventAggregator.js - 이벤트 기반 통신 시스템

const EventEmitter = require('eventemitter3');

/**
 * EventAggregator - RODI 이벤트 기반 통신의 핵심
 * 
 * 특징:
 * - 느슨한 결합: 발행자와 구독자가 서로를 직접 알 필요 없음
 * - 다대다 통신: 하나의 이벤트에 여러 리스너 등록 가능
 * - 비동기 지원: Promise 기반 비동기 이벤트 처리
 * - 네임스페이스: 계층적 이벤트 이름 지원 (예: 'user.login', 'robot.move')
 */
class EventAggregator {
    constructor() {
        this.emitter = new EventEmitter();
        this.eventHistory = [];
        this.maxHistorySize = 1000;
        this.statistics = {
            totalEvents: 0,
            totalListeners: 0,
            eventCounts: new Map()
        };
        
        console.log('[EventAggregator] 초기화됨');
    }
    
    /**
     * 이벤트 발행 (Publish)
     * @param {string} eventName - 이벤트 이름 (예: 'user.login', 'system.startup')
     * @param {any} data - 이벤트 데이터
     * @param {object} options - 발행 옵션
     */
    publish(eventName, data = null, options = {}) {
        try {
            const eventData = {
                name: eventName,
                data: data,
                timestamp: new Date(),
                source: options.source || 'unknown',
                id: this._generateEventId()
            };
            
            // 통계 업데이트
            this.statistics.totalEvents++;
            const currentCount = this.statistics.eventCounts.get(eventName) || 0;
            this.statistics.eventCounts.set(eventName, currentCount + 1);
            
            // 히스토리에 추가
            this._addToHistory(eventData);
            
            // 로깅
            if (global.$logger) {
                global.$logger.debug(`[EVENT] ${eventName} 이벤트 발행`, eventData);
            } else {
                console.log(`[EVENT] ${eventName} 이벤트 발행:`, JSON.stringify(data));
            }
            
            // EventEmitter를 통해 이벤트 발행
            const result = this.emitter.emit(eventName, eventData);
            
            // 리스너가 없는 경우 경고
            if (!result) {
                if (global.$logger) {
                    global.$logger.warn(`이벤트 '${eventName}'에 대한 리스너가 없음`);
                }
            }
            
            return eventData;
            
        } catch (error) {
            if (global.$logger) {
                global.$logger.error(`이벤트 발행 실패: ${eventName}`, error);
            }
            throw error;
        }
    }
    
    /**
     * 이벤트 구독 (Subscribe)
     * @param {string} eventName - 구독할 이벤트 이름
     * @param {function} listener - 이벤트 핸들러 함수
     * @param {object} options - 구독 옵션
     */
    subscribe(eventName, listener, options = {}) {
        try {
            // 옵션 처리
            const {
                once = false,           // 한 번만 실행
                priority = 0,           // 우선순위 (높을수록 먼저 실행)
                context = null,         // this 컨텍스트
                filter = null           // 이벤트 필터 함수
            } = options;
            
            // 래퍼 함수 생성
            const wrappedListener = (eventData) => {
                try {
                    // 필터 적용
                    if (filter && !filter(eventData)) {
                        return;
                    }
                    
                    // 로깅
                    if (global.$logger) {
                        global.$logger.debug(`[LISTENER] ${eventName} 이벤트 수신`, {
                            listener: listener.name || 'anonymous',
                            data: eventData.data
                        });
                    }
                    
                    // 리스너 실행
                    if (context) {
                        return listener.call(context, eventData.data, eventData);
                    } else {
                        return listener(eventData.data, eventData);
                    }
                    
                } catch (error) {
                    if (global.$logger) {
                        global.$logger.error(`이벤트 리스너 실행 오류: ${eventName}`, error);
                    }
                    
                    // 에러 이벤트 발행
                    this.publish('system.error', {
                        type: 'listener_error',
                        eventName: eventName,
                        error: error.message,
                        stack: error.stack
                    });
                }
            };
            
            // 원본 리스너 정보 저장 (해제용)
            wrappedListener._originalListener = listener;
            wrappedListener._eventName = eventName;
            
            // 이벤트 리스너 등록
            if (once) {
                this.emitter.once(eventName, wrappedListener);
            } else {
                this.emitter.on(eventName, wrappedListener);
            }
            
            // 통계 업데이트
            this.statistics.totalListeners++;
            
            if (global.$logger) {
                global.$logger.debug(`[SUBSCRIBE] ${eventName} 이벤트 구독 등록`);
            }
            
            // 구독 해제 함수 반환
            return () => this.unsubscribe(eventName, listener);
            
        } catch (error) {
            if (global.$logger) {
                global.$logger.error(`이벤트 구독 실패: ${eventName}`, error);
            }
            throw error;
        }
    }
    
    /**
     * 이벤트 구독 해제 (Unsubscribe)
     * @param {string} eventName - 이벤트 이름
     * @param {function} listener - 해제할 리스너 함수
     */
    unsubscribe(eventName, listener) {
        try {
            // 모든 리스너에서 원본 리스너와 일치하는 것 찾기
            const listeners = this.emitter.listeners(eventName);
            
            for (const wrappedListener of listeners) {
                if (wrappedListener._originalListener === listener) {
                    this.emitter.removeListener(eventName, wrappedListener);
                    this.statistics.totalListeners--;
                    
                    if (global.$logger) {
                        global.$logger.debug(`[UNSUBSCRIBE] ${eventName} 이벤트 구독 해제`);
                    }
                    
                    return true;
                }
            }
            
            return false;
            
        } catch (error) {
            if (global.$logger) {
                global.$logger.error(`이벤트 구독 해제 실패: ${eventName}`, error);
            }
            throw error;
        }
    }
    
    /**
     * 특정 이벤트의 모든 리스너 제거
     */
    removeAllListeners(eventName) {
        if (eventName) {
            const count = this.emitter.listenerCount(eventName);
            this.emitter.removeAllListeners(eventName);
            this.statistics.totalListeners -= count;
            
            if (global.$logger) {
                global.$logger.debug(`[REMOVE_ALL] ${eventName} 이벤트의 모든 리스너 제거 (${count}개)`);
            }
        } else {
            // 모든 이벤트의 모든 리스너 제거
            this.emitter.removeAllListeners();
            this.statistics.totalListeners = 0;
            
            if (global.$logger) {
                global.$logger.debug('[REMOVE_ALL] 모든 이벤트 리스너 제거');
            }
        }
    }
    
    /**
     * 비동기 이벤트 발행 (모든 리스너 완료 대기)
     * @param {string} eventName - 이벤트 이름
     * @param {any} data - 이벤트 데이터
     */
    async publishAsync(eventName, data = null, options = {}) {
        const listeners = this.emitter.listeners(eventName);
        
        if (listeners.length === 0) {
            if (global.$logger) {
                global.$logger.warn(`비동기 이벤트 '${eventName}'에 대한 리스너가 없음`);
            }
            return [];
        }
        
        const eventData = {
            name: eventName,
            data: data,
            timestamp: new Date(),
            source: options.source || 'unknown',
            id: this._generateEventId()
        };
        
        // 통계 업데이트
        this.statistics.totalEvents++;
        const currentCount = this.statistics.eventCounts.get(eventName) || 0;
        this.statistics.eventCounts.set(eventName, currentCount + 1);
        
        // 히스토리에 추가
        this._addToHistory(eventData);
        
        if (global.$logger) {
            global.$logger.debug(`[EVENT_ASYNC] ${eventName} 비동기 이벤트 발행`);
        }
        
        // 모든 리스너를 비동기로 실행
        const promises = listeners.map(listener => {
            return new Promise(async (resolve) => {
                try {
                    const result = await listener(eventData);
                    resolve({ success: true, result });
                } catch (error) {
                    if (global.$logger) {
                        global.$logger.error(`비동기 리스너 실행 오류: ${eventName}`, error);
                    }
                    resolve({ success: false, error: error.message });
                }
            });
        });
        
        return Promise.all(promises);
    }
    
    /**
     * 이벤트 통계 정보 반환
     */
    getStatistics() {
        return {
            ...this.statistics,
            eventCounts: Object.fromEntries(this.statistics.eventCounts),
            historySize: this.eventHistory.length,
            activeEvents: this.emitter.eventNames().length
        };
    }
    
    /**
     * 특정 이벤트의 리스너 수 반환
     */
    getListenerCount(eventName) {
        return this.emitter.listenerCount(eventName);
    }
    
    /**
     * 등록된 모든 이벤트 이름 반환
     */
    getEventNames() {
        return this.emitter.eventNames();
    }
    
    /**
     * 이벤트 히스토리 반환
     */
    getEventHistory(eventName = null, limit = 100) {
        let history = this.eventHistory;
        
        if (eventName) {
            history = history.filter(event => event.name === eventName);
        }
        
        return history.slice(-limit);
    }
    
    /**
     * 이벤트 히스토리 정리
     */
    clearHistory() {
        this.eventHistory = [];
        
        if (global.$logger) {
            global.$logger.debug('[HISTORY] 이벤트 히스토리 정리됨');
        }
    }
    
    /**
     * 이벤트 ID 생성
     */
    _generateEventId() {
        return `event_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
    
    /**
     * 이벤트를 히스토리에 추가
     */
    _addToHistory(eventData) {
        this.eventHistory.push(eventData);
        
        // 히스토리 크기 제한
        if (this.eventHistory.length > this.maxHistorySize) {
            this.eventHistory = this.eventHistory.slice(-this.maxHistorySize);
        }
    }
    
    /**
     * 헬스 체크
     */
    healthCheck() {
        return {
            healthy: true,
            listenerCount: this.statistics.totalListeners,
            eventCount: this.statistics.totalEvents,
            activeEvents: this.emitter.eventNames().length,
            memoryUsage: this.eventHistory.length
        };
    }
}

module.exports = EventAggregator;