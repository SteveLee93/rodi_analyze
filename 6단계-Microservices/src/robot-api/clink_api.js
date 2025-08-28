// clink_api.js - RODI 4단계 Robot API JavaScript 래퍼
// C++ Native Addon을 JavaScript 개발자 친화적으로 래핑

const path = require('path');

/**
 * RODI Robot API 클래스
 * C++ Native Addon의 JavaScript 래퍼 계층
 */
class RobotAPI {
    constructor() {
        this.isInitialized = false;
        this.nativeAddon = null;
        this.mockMode = false;
        
        // Mock 데이터 (C++ 빌드 실패 시 사용)
        this.mockPosition = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 };
        this.mockStatus = {
            status: 'IDLE',
            isMoving: false,
            progress: 100,
            lastError: '',
            isEmergencyStopped: false
        };
        
        this._initializeAddon();
    }
    
    /**
     * Native Addon 초기화 (자동 Mock 모드 전환 포함)
     * @private
     */
    _initializeAddon() {
        try {
            // C++ Native Addon 로드 시도
            const robotBindingPath = path.join(__dirname, '../native/build/Release/robot.node');
            this.nativeAddon = require(robotBindingPath);
            console.log('[Robot API] C++ Native Addon 로드 성공');
            console.log(`[Robot API] Version: ${this.nativeAddon.version}, Stage: ${this.nativeAddon.stage}`);
        } catch (error) {
            console.warn('[Robot API] C++ Native Addon 로드 실패, Mock 모드로 전환');
            console.warn(`[Robot API] Error: ${error.message}`);
            this.mockMode = true;
            this._initializeMockSystem();
        }
    }
    
    /**
     * Mock 시스템 초기화
     * @private
     */
    _initializeMockSystem() {
        console.log('[Robot API] Mock 시스템 초기화 중...');
        
        // Mock Native Addon 객체 생성
        this.nativeAddon = {
            version: '4.0.0-mock',
            stage: 'RODI Stage 4 - Robot API (Mock Mode)',
            
            // Mock 함수들
            init: () => true,
            moveToPosition: (position, speed) => {
                console.log(`[Robot Mock] moveToPosition: (${position.x}, ${position.y}, ${position.z}) speed=${speed}`);
                this.mockPosition = { ...position };
                return true;
            },
            moveRelative: (offset, speed) => {
                console.log(`[Robot Mock] moveRelative: (${offset.x}, ${offset.y}, ${offset.z}) speed=${speed}`);
                this.mockPosition.x += offset.x || 0;
                this.mockPosition.y += offset.y || 0;
                this.mockPosition.z += offset.z || 0;
                this.mockPosition.rx += offset.rx || 0;
                this.mockPosition.ry += offset.ry || 0;
                this.mockPosition.rz += offset.rz || 0;
                return true;
            },
            stop: () => {
                console.log('[Robot Mock] stop');
                return true;
            },
            emergencyStop: () => {
                console.log('[Robot Mock] emergencyStop');
                this.mockStatus.status = 'EMERGENCY_STOP';
                this.mockStatus.isEmergencyStopped = true;
                return true;
            },
            getCurrentPosition: () => {
                return { ...this.mockPosition };
            },
            getStatus: () => {
                return { ...this.mockStatus };
            },
            resetToHome: () => {
                console.log('[Robot Mock] resetToHome');
                this.mockPosition = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 };
                this.mockStatus.status = 'IDLE';
                this.mockStatus.isEmergencyStopped = false;
                return true;
            }
        };
        
        console.log('[Robot API] Mock 시스템 초기화 완료');
    }
    
    /**
     * 로봇 시스템 초기화
     * @returns {boolean} 초기화 성공 여부
     */
    async init() {
        try {
            if (!this.nativeAddon) {
                throw new Error('Native Addon이 로드되지 않았습니다');
            }
            
            const result = this.nativeAddon.init();
            this.isInitialized = result;
            
            if (this.isInitialized) {
                console.log(`[Robot API] 초기화 완료 (${this.mockMode ? 'Mock' : 'Native'} 모드)`);
            }
            
            return result;
        } catch (error) {
            console.error('[Robot API] 초기화 실패:', error.message);
            return false;
        }
    }
    
    /**
     * 로봇을 절대 위치로 이동
     * @param {Object} position - 목표 위치 {x, y, z, rx?, ry?, rz?}
     * @param {number} speed - 이동 속도 (기본값: 100)
     * @returns {Promise<boolean>} 이동 성공 여부
     */
    async moveToPosition(position, speed = 100) {
        if (!this.isInitialized) {
            throw new Error('로봇이 초기화되지 않았습니다. init()을 먼저 호출하세요.');
        }
        
        // 입력 검증
        if (!position || typeof position !== 'object') {
            throw new Error('position은 객체여야 합니다');
        }
        
        if (typeof position.x !== 'number' || typeof position.y !== 'number' || typeof position.z !== 'number') {
            throw new Error('position.x, position.y, position.z는 숫자여야 합니다');
        }
        
        if (speed <= 0 || speed > 1000) {
            throw new Error('speed는 0보다 크고 1000 이하여야 합니다');
        }
        
        // 기본값 설정
        const normalizedPosition = {
            x: position.x,
            y: position.y,
            z: position.z,
            rx: position.rx || 0,
            ry: position.ry || 0,
            rz: position.rz || 0
        };
        
        try {
            const result = this.nativeAddon.moveToPosition(normalizedPosition, speed);
            
            if (result) {
                console.log(`[Robot API] moveToPosition 성공: (${normalizedPosition.x}, ${normalizedPosition.y}, ${normalizedPosition.z})`);
            }
            
            return result;
        } catch (error) {
            console.error('[Robot API] moveToPosition 실패:', error.message);
            return false;
        }
    }
    
    /**
     * 로봇을 상대 위치로 이동
     * @param {Object} offset - 이동할 오프셋 {x, y, z, rx?, ry?, rz?}
     * @param {number} speed - 이동 속도 (기본값: 100)
     * @returns {Promise<boolean>} 이동 성공 여부
     */
    async moveRelative(offset, speed = 100) {
        if (!this.isInitialized) {
            throw new Error('로봇이 초기화되지 않았습니다. init()을 먼저 호출하세요.');
        }
        
        // 입력 검증
        if (!offset || typeof offset !== 'object') {
            throw new Error('offset은 객체여야 합니다');
        }
        
        // 기본값 설정
        const normalizedOffset = {
            x: offset.x || 0,
            y: offset.y || 0,
            z: offset.z || 0,
            rx: offset.rx || 0,
            ry: offset.ry || 0,
            rz: offset.rz || 0
        };
        
        try {
            const result = this.nativeAddon.moveRelative(normalizedOffset, speed);
            
            if (result) {
                console.log(`[Robot API] moveRelative 성공: (${normalizedOffset.x}, ${normalizedOffset.y}, ${normalizedOffset.z})`);
            }
            
            return result;
        } catch (error) {
            console.error('[Robot API] moveRelative 실패:', error.message);
            return false;
        }
    }
    
    /**
     * 로봇 정지
     * @returns {Promise<boolean>} 정지 성공 여부
     */
    async stop() {
        if (!this.isInitialized) {
            throw new Error('로봇이 초기화되지 않았습니다. init()을 먼저 호출하세요.');
        }
        
        try {
            const result = this.nativeAddon.stop();
            console.log('[Robot API] stop 호출:', result ? '성공' : '실패');
            return result;
        } catch (error) {
            console.error('[Robot API] stop 실패:', error.message);
            return false;
        }
    }
    
    /**
     * 로봇 비상 정지
     * @returns {Promise<boolean>} 비상 정지 성공 여부
     */
    async emergencyStop() {
        if (!this.isInitialized) {
            throw new Error('로봇이 초기화되지 않았습니다. init()을 먼저 호출하세요.');
        }
        
        try {
            const result = this.nativeAddon.emergencyStop();
            console.log('[Robot API] emergencyStop 호출:', result ? '성공' : '실패');
            return result;
        } catch (error) {
            console.error('[Robot API] emergencyStop 실패:', error.message);
            return false;
        }
    }
    
    /**
     * 현재 로봇 위치 조회
     * @returns {Object} 현재 위치 {x, y, z, rx, ry, rz}
     */
    getCurrentPosition() {
        if (!this.isInitialized) {
            throw new Error('로봇이 초기화되지 않았습니다. init()을 먼저 호출하세요.');
        }
        
        try {
            const position = this.nativeAddon.getCurrentPosition();
            return position;
        } catch (error) {
            console.error('[Robot API] getCurrentPosition 실패:', error.message);
            return null;
        }
    }
    
    /**
     * 로봇 상태 조회
     * @returns {Object} 로봇 상태 정보
     */
    getStatus() {
        if (!this.isInitialized) {
            throw new Error('로봇이 초기화되지 않았습니다. init()을 먼저 호출하세요.');
        }
        
        try {
            const status = this.nativeAddon.getStatus();
            return status;
        } catch (error) {
            console.error('[Robot API] getStatus 실패:', error.message);
            return null;
        }
    }
    
    /**
     * 로봇을 홈 위치로 리셋
     * @returns {Promise<boolean>} 리셋 성공 여부
     */
    async resetToHome() {
        if (!this.isInitialized) {
            throw new Error('로봇이 초기화되지 않았습니다. init()을 먼저 호출하세요.');
        }
        
        try {
            const result = this.nativeAddon.resetToHome();
            
            if (result) {
                console.log('[Robot API] resetToHome 성공');
            }
            
            return result;
        } catch (error) {
            console.error('[Robot API] resetToHome 실패:', error.message);
            return false;
        }
    }
    
    /**
     * 로봇 API 정보 조회
     * @returns {Object} API 정보
     */
    getInfo() {
        return {
            version: this.nativeAddon ? this.nativeAddon.version : 'unknown',
            stage: this.nativeAddon ? this.nativeAddon.stage : 'unknown',
            mockMode: this.mockMode,
            isInitialized: this.isInitialized
        };
    }
}

module.exports = RobotAPI;