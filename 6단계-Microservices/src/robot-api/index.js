// index.js - RODI 4단계 Robot API 모듈 엔트리 포인트
// Core Framework와 통합된 Robot API 서비스

const RobotAPI = require('./clink_api');
const path = require('path');

/**
 * Core Framework 통합 RobotService
 * EventAggregator, ServiceContainer, Logger와 통합
 */
class RobotService {
    constructor() {
        this.robotAPI = new RobotAPI();
        this.logger = null;
        this.eventAggregator = null;
        this.isServiceInitialized = false;
        this.serviceName = 'RobotService';
        
        // 이벤트 타입 정의
        this.EVENTS = {
            ROBOT_INITIALIZED: 'robot:initialized',
            ROBOT_MOVE_START: 'robot:move:start',
            ROBOT_MOVE_COMPLETE: 'robot:move:complete',
            ROBOT_MOVE_FAILED: 'robot:move:failed',
            ROBOT_STOPPED: 'robot:stopped',
            ROBOT_EMERGENCY_STOP: 'robot:emergency:stop',
            ROBOT_ERROR: 'robot:error',
            ROBOT_POSITION_CHANGED: 'robot:position:changed'
        };
    }
    
    /**
     * Core Framework 서비스 초기화
     * @param {Object} dependencies - Core Framework 의존성들
     */
    async initializeService(dependencies = {}) {
        try {
            // Core Framework 의존성 주입
            this.logger = dependencies.logger || global.$logger || console;
            this.eventAggregator = dependencies.eventAggregator || global.eventAggregator;
            
            this.logger.info('[RobotService] 서비스 초기화 중...');
            
            // Robot API 초기화
            const robotInitResult = await this.robotAPI.init();
            
            if (!robotInitResult) {
                throw new Error('Robot API 초기화 실패');
            }
            
            this.isServiceInitialized = true;
            
            // 초기화 이벤트 발행
            if (this.eventAggregator) {
                this.eventAggregator.publish(this.EVENTS.ROBOT_INITIALIZED, {
                    serviceName: this.serviceName,
                    robotInfo: this.robotAPI.getInfo(),
                    timestamp: new Date().toISOString()
                });
            }
            
            this.logger.info('[RobotService] 서비스 초기화 완료');
            this.logger.info(`[RobotService] Robot API Info: ${JSON.stringify(this.robotAPI.getInfo())}`);
            
            return true;
        } catch (error) {
            this.logger.error('[RobotService] 서비스 초기화 실패:', error);
            return false;
        }
    }
    
    /**
     * 로봇을 절대 위치로 이동 (Core Framework 통합)
     * @param {Object} position - 목표 위치
     * @param {number} speed - 이동 속도
     * @returns {Promise<boolean>} 이동 성공 여부
     */
    async moveToPosition(position, speed = 100) {
        if (!this.isServiceInitialized) {
            throw new Error('RobotService가 초기화되지 않았습니다');
        }
        
        try {
            // 이동 시작 이벤트 발행
            if (this.eventAggregator) {
                this.eventAggregator.publish(this.EVENTS.ROBOT_MOVE_START, {
                    type: 'absolute',
                    position,
                    speed,
                    timestamp: new Date().toISOString()
                });
            }
            
            this.logger.info(`[RobotService] moveToPosition 시작: (${position.x}, ${position.y}, ${position.z}) speed=${speed}`);
            
            const result = await this.robotAPI.moveToPosition(position, speed);
            
            if (result) {
                // 이동 완료 이벤트 발행
                if (this.eventAggregator) {
                    this.eventAggregator.publish(this.EVENTS.ROBOT_MOVE_COMPLETE, {
                        type: 'absolute',
                        position,
                        currentPosition: this.robotAPI.getCurrentPosition(),
                        timestamp: new Date().toISOString()
                    });
                    
                    this.eventAggregator.publish(this.EVENTS.ROBOT_POSITION_CHANGED, {
                        newPosition: this.robotAPI.getCurrentPosition(),
                        timestamp: new Date().toISOString()
                    });
                }
                
                this.logger.info('[RobotService] moveToPosition 성공');
            } else {
                // 이동 실패 이벤트 발행
                if (this.eventAggregator) {
                    this.eventAggregator.publish(this.EVENTS.ROBOT_MOVE_FAILED, {
                        type: 'absolute',
                        position,
                        error: '이동 실패',
                        timestamp: new Date().toISOString()
                    });
                }
                
                this.logger.warn('[RobotService] moveToPosition 실패');
            }
            
            return result;
        } catch (error) {
            this.logger.error('[RobotService] moveToPosition 오류:', error);
            
            if (this.eventAggregator) {
                this.eventAggregator.publish(this.EVENTS.ROBOT_ERROR, {
                    operation: 'moveToPosition',
                    error: error.message,
                    timestamp: new Date().toISOString()
                });
            }
            
            throw error;
        }
    }
    
    /**
     * 로봇을 상대 위치로 이동 (Core Framework 통합)
     * @param {Object} offset - 이동할 오프셋
     * @param {number} speed - 이동 속도
     * @returns {Promise<boolean>} 이동 성공 여부
     */
    async moveRelative(offset, speed = 100) {
        if (!this.isServiceInitialized) {
            throw new Error('RobotService가 초기화되지 않았습니다');
        }
        
        try {
            const currentPosition = this.robotAPI.getCurrentPosition();
            
            // 이동 시작 이벤트 발행
            if (this.eventAggregator) {
                this.eventAggregator.publish(this.EVENTS.ROBOT_MOVE_START, {
                    type: 'relative',
                    offset,
                    currentPosition,
                    speed,
                    timestamp: new Date().toISOString()
                });
            }
            
            this.logger.info(`[RobotService] moveRelative 시작: (${offset.x || 0}, ${offset.y || 0}, ${offset.z || 0}) speed=${speed}`);
            
            const result = await this.robotAPI.moveRelative(offset, speed);
            
            if (result) {
                // 이동 완료 이벤트 발행
                if (this.eventAggregator) {
                    this.eventAggregator.publish(this.EVENTS.ROBOT_MOVE_COMPLETE, {
                        type: 'relative',
                        offset,
                        newPosition: this.robotAPI.getCurrentPosition(),
                        timestamp: new Date().toISOString()
                    });
                    
                    this.eventAggregator.publish(this.EVENTS.ROBOT_POSITION_CHANGED, {
                        newPosition: this.robotAPI.getCurrentPosition(),
                        timestamp: new Date().toISOString()
                    });
                }
                
                this.logger.info('[RobotService] moveRelative 성공');
            } else {
                if (this.eventAggregator) {
                    this.eventAggregator.publish(this.EVENTS.ROBOT_MOVE_FAILED, {
                        type: 'relative',
                        offset,
                        error: '이동 실패',
                        timestamp: new Date().toISOString()
                    });
                }
                
                this.logger.warn('[RobotService] moveRelative 실패');
            }
            
            return result;
        } catch (error) {
            this.logger.error('[RobotService] moveRelative 오류:', error);
            
            if (this.eventAggregator) {
                this.eventAggregator.publish(this.EVENTS.ROBOT_ERROR, {
                    operation: 'moveRelative',
                    error: error.message,
                    timestamp: new Date().toISOString()
                });
            }
            
            throw error;
        }
    }
    
    /**
     * 로봇 정지
     * @returns {Promise<boolean>} 정지 성공 여부
     */
    async stop() {
        if (!this.isServiceInitialized) {
            throw new Error('RobotService가 초기화되지 않았습니다');
        }
        
        try {
            this.logger.info('[RobotService] 로봇 정지 요청');
            
            const result = await this.robotAPI.stop();
            
            if (result) {
                if (this.eventAggregator) {
                    this.eventAggregator.publish(this.EVENTS.ROBOT_STOPPED, {
                        type: 'normal',
                        position: this.robotAPI.getCurrentPosition(),
                        timestamp: new Date().toISOString()
                    });
                }
                
                this.logger.info('[RobotService] 로봇 정지 완료');
            }
            
            return result;
        } catch (error) {
            this.logger.error('[RobotService] 로봇 정지 오류:', error);
            throw error;
        }
    }
    
    /**
     * 로봇 비상 정지
     * @returns {Promise<boolean>} 비상 정지 성공 여부
     */
    async emergencyStop() {
        if (!this.isServiceInitialized) {
            throw new Error('RobotService가 초기화되지 않았습니다');
        }
        
        try {
            this.logger.warn('[RobotService] 로봇 비상 정지 요청');
            
            const result = await this.robotAPI.emergencyStop();
            
            if (result) {
                if (this.eventAggregator) {
                    this.eventAggregator.publish(this.EVENTS.ROBOT_EMERGENCY_STOP, {
                        position: this.robotAPI.getCurrentPosition(),
                        timestamp: new Date().toISOString()
                    });
                }
                
                this.logger.warn('[RobotService] 로봇 비상 정지 완료');
            }
            
            return result;
        } catch (error) {
            this.logger.error('[RobotService] 로봇 비상 정지 오류:', error);
            throw error;
        }
    }
    
    /**
     * 현재 로봇 위치 조회
     * @returns {Object} 현재 위치
     */
    getCurrentPosition() {
        if (!this.isServiceInitialized) {
            throw new Error('RobotService가 초기화되지 않았습니다');
        }
        
        return this.robotAPI.getCurrentPosition();
    }
    
    /**
     * 로봇 상태 조회
     * @returns {Object} 로봇 상태 정보
     */
    getStatus() {
        if (!this.isServiceInitialized) {
            throw new Error('RobotService가 초기화되지 않았습니다');
        }
        
        return this.robotAPI.getStatus();
    }
    
    /**
     * 로봇을 홈 위치로 리셋
     * @returns {Promise<boolean>} 리셋 성공 여부
     */
    async resetToHome() {
        if (!this.isServiceInitialized) {
            throw new Error('RobotService가 초기화되지 않았습니다');
        }
        
        try {
            this.logger.info('[RobotService] 홈 위치로 리셋 요청');
            
            const result = await this.robotAPI.resetToHome();
            
            if (result) {
                if (this.eventAggregator) {
                    this.eventAggregator.publish(this.EVENTS.ROBOT_POSITION_CHANGED, {
                        newPosition: this.robotAPI.getCurrentPosition(),
                        type: 'home_reset',
                        timestamp: new Date().toISOString()
                    });
                }
                
                this.logger.info('[RobotService] 홈 위치로 리셋 완료');
            }
            
            return result;
        } catch (error) {
            this.logger.error('[RobotService] 홈 위치로 리셋 오류:', error);
            throw error;
        }
    }
    
    /**
     * 서비스 정보 조회
     * @returns {Object} 서비스 정보
     */
    getServiceInfo() {
        return {
            serviceName: this.serviceName,
            isInitialized: this.isServiceInitialized,
            robotAPI: this.robotAPI.getInfo(),
            supportedEvents: Object.values(this.EVENTS)
        };
    }
}

// 모듈 내보내기
module.exports = {
    RobotAPI,
    RobotService
};