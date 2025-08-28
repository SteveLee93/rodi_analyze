// robot-control.js - RODI 4단계 로봇 제어 예제
// Core Framework + Robot API 통합 데모

const path = require('path');

// Core Framework 로드
const coreFramework = require('../src/common/core-framework');
const { RobotService } = require('../src/robot-api');

/**
 * 로봇 제어 데모 클래스
 */
class RobotControlDemo {
    constructor() {
        this.robotService = null;
        this.logger = null;
        this.eventAggregator = null;
    }
    
    /**
     * 데모 초기화
     */
    async initialize() {
        try {
            console.log('=== RODI 4단계 Robot API 데모 시작 ===\n');
            
            // Core Framework 초기화
            console.log('1. Core Framework 초기화 중...');
            await coreFramework.initialize();
            
            this.logger = global.$logger;
            this.eventAggregator = global.eventAggregator;
            
            // 로봇 이벤트 리스너 등록
            this._registerEventListeners();
            
            // RobotService 초기화
            console.log('2. Robot Service 초기화 중...');
            this.robotService = new RobotService();
            
            const initResult = await this.robotService.initializeService({
                logger: this.logger,
                eventAggregator: this.eventAggregator
            });
            
            if (!initResult) {
                throw new Error('Robot Service 초기화 실패');
            }
            
            console.log('3. Robot Service 정보:');
            console.log(JSON.stringify(this.robotService.getServiceInfo(), null, 2));
            console.log('');
            
            return true;
        } catch (error) {
            console.error('초기화 실패:', error.message);
            return false;
        }
    }
    
    /**
     * 로봇 이벤트 리스너 등록
     */
    _registerEventListeners() {
        if (!this.eventAggregator) return;
        
        // 로봇 이벤트 구독
        this.eventAggregator.subscribe('robot:initialized', (data) => {
            console.log('🤖 [Event] 로봇 초기화됨:', data.robotInfo);
        });
        
        this.eventAggregator.subscribe('robot:move:start', (data) => {
            console.log(`🚀 [Event] 로봇 이동 시작: ${data.type} 모드`);
        });
        
        this.eventAggregator.subscribe('robot:move:complete', (data) => {
            console.log('✅ [Event] 로봇 이동 완료');
        });
        
        this.eventAggregator.subscribe('robot:move:failed', (data) => {
            console.log('❌ [Event] 로봇 이동 실패:', data.error);
        });
        
        this.eventAggregator.subscribe('robot:position:changed', (data) => {
            console.log(`📍 [Event] 로봇 위치 변경: (${data.newPosition.x}, ${data.newPosition.y}, ${data.newPosition.z})`);
        });
        
        this.eventAggregator.subscribe('robot:emergency:stop', (data) => {
            console.log('🚨 [Event] 로봇 비상 정지!');
        });
        
        this.eventAggregator.subscribe('robot:error', (data) => {
            console.log(`⚠️ [Event] 로봇 오류: ${data.operation} - ${data.error}`);
        });
    }
    
    /**
     * 기본 로봇 제어 데모 실행
     */
    async runBasicDemo() {
        try {
            console.log('=== 기본 로봇 제어 데모 ===\n');
            
            // 1. 초기 위치 확인
            console.log('1. 현재 로봇 위치 확인:');
            const initialPosition = this.robotService.getCurrentPosition();
            console.log(`   위치: (${initialPosition.x}, ${initialPosition.y}, ${initialPosition.z})`);
            console.log('');
            
            // 2. 절대 위치로 이동
            console.log('2. 절대 위치로 이동: (100, 200, 50)');
            const moveResult1 = await this.robotService.moveToPosition({x: 100, y: 200, z: 50}, 300);
            console.log(`   결과: ${moveResult1 ? '성공' : '실패'}`);
            
            // 위치 확인
            const position1 = this.robotService.getCurrentPosition();
            console.log(`   현재 위치: (${position1.x}, ${position1.y}, ${position1.z})`);
            console.log('');
            
            // 3. 상대 위치로 이동
            console.log('3. 상대 위치로 이동: (+50, -30, +20)');
            const moveResult2 = await this.robotService.moveRelative({x: 50, y: -30, z: 20}, 200);
            console.log(`   결과: ${moveResult2 ? '성공' : '실패'}`);
            
            // 위치 확인
            const position2 = this.robotService.getCurrentPosition();
            console.log(`   현재 위치: (${position2.x}, ${position2.y}, ${position2.z})`);
            console.log('');
            
            // 4. 로봇 상태 확인
            console.log('4. 로봇 상태 확인:');
            const status = this.robotService.getStatus();
            console.log(`   상태: ${status.status}`);
            console.log(`   이동 중: ${status.isMoving}`);
            console.log(`   진행률: ${status.progress}%`);
            console.log(`   비상정지: ${status.isEmergencyStopped}`);
            console.log('');
            
            // 5. 홈 위치로 복귀
            console.log('5. 홈 위치로 복귀');
            const homeResult = await this.robotService.resetToHome();
            console.log(`   결과: ${homeResult ? '성공' : '실패'}`);
            
            const finalPosition = this.robotService.getCurrentPosition();
            console.log(`   최종 위치: (${finalPosition.x}, ${finalPosition.y}, ${finalPosition.z})`);
            console.log('');
            
            return true;
        } catch (error) {
            console.error('기본 데모 실행 중 오류:', error.message);
            return false;
        }
    }
    
    /**
     * 고급 로봇 제어 데모 실행
     */
    async runAdvancedDemo() {
        try {
            console.log('=== 고급 로봇 제어 데모 ===\n');
            
            // 1. 연속 이동 시퀀스
            console.log('1. 연속 이동 시퀀스 (정사각형 그리기)');
            const squarePoints = [
                {x: 100, y: 0, z: 0},
                {x: 100, y: 100, z: 0},
                {x: 0, y: 100, z: 0},
                {x: 0, y: 0, z: 0}
            ];
            
            for (let i = 0; i < squarePoints.length; i++) {
                console.log(`   ${i + 1}/4: (${squarePoints[i].x}, ${squarePoints[i].y}, ${squarePoints[i].z})으로 이동`);
                await this.robotService.moveToPosition(squarePoints[i], 150);
                
                // 잠시 대기 (실제 환경에서는 불필요)
                await new Promise(resolve => setTimeout(resolve, 100));
            }
            console.log('   정사각형 완성!');
            console.log('');
            
            // 2. 에러 처리 테스트 (작업 공간 밖으로 이동 시도)
            console.log('2. 에러 처리 테스트 (작업 공간 밖으로 이동)');
            try {
                await this.robotService.moveToPosition({x: 5000, y: 5000, z: 5000}, 100);
                console.log('   예상외로 성공함 (Mock 모드?)');
            } catch (error) {
                console.log(`   예상대로 실패: ${error.message}`);
            }
            console.log('');
            
            // 3. 비상 정지 테스트
            console.log('3. 비상 정지 테스트');
            console.log('   이동 시작...');
            const movePromise = this.robotService.moveToPosition({x: 200, y: 200, z: 200}, 50);
            
            // 즉시 비상 정지
            setTimeout(async () => {
                console.log('   비상 정지 요청!');
                await this.robotService.emergencyStop();
            }, 50);
            
            await movePromise.catch(() => {}); // 에러 무시
            
            const emergencyStatus = this.robotService.getStatus();
            console.log(`   비상정지 상태: ${emergencyStatus.isEmergencyStopped}`);
            console.log('');
            
            // 4. 홈으로 복귀
            console.log('4. 최종 홈 복귀');
            await this.robotService.resetToHome();
            console.log('   홈 복귀 완료');
            console.log('');
            
            return true;
        } catch (error) {
            console.error('고급 데모 실행 중 오류:', error.message);
            return false;
        }
    }
    
    /**
     * 완전한 데모 실행
     */
    async run() {
        const initSuccess = await this.initialize();
        if (!initSuccess) {
            console.error('데모 초기화 실패');
            return;
        }
        
        // 잠시 대기 (이벤트 등록 완료)
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // 기본 데모 실행
        const basicSuccess = await this.runBasicDemo();
        
        if (basicSuccess) {
            // 고급 데모 실행
            await this.runAdvancedDemo();
        }
        
        console.log('=== RODI 4단계 Robot API 데모 완료 ===');
    }
}

// 데모 실행 (직접 실행 시)
if (require.main === module) {
    const demo = new RobotControlDemo();
    demo.run().catch(console.error);
}

module.exports = RobotControlDemo;