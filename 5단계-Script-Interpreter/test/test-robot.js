// test-robot.js - RODI 4단계 Robot API 테스트
// 4단계 완료 조건 검증을 위한 종합 테스트

const assert = require('assert');
const path = require('path');

// Core Framework 및 Robot API 로드
const coreFramework = require('../src/common/core-framework');
const { RobotAPI, RobotService } = require('../src/robot-api');

/**
 * RODI 4단계 Robot API 테스트 스위트
 */
class RobotAPITestSuite {
    constructor() {
        this.testResults = {
            total: 0,
            passed: 0,
            failed: 0,
            errors: []
        };
    }
    
    /**
     * 테스트 실행 및 결과 기록
     */
    async runTest(testName, testFunction) {
        this.testResults.total++;
        console.log(`\n🧪 [테스트] ${testName}`);
        
        try {
            await testFunction();
            this.testResults.passed++;
            console.log(`✅ [성공] ${testName}`);
            return true;
        } catch (error) {
            this.testResults.failed++;
            this.testResults.errors.push({
                test: testName,
                error: error.message,
                stack: error.stack
            });
            console.log(`❌ [실패] ${testName}: ${error.message}`);
            return false;
        }
    }
    
    /**
     * 테스트 1: Robot API 기본 초기화
     */
    async testRobotAPIInitialization() {
        const robotAPI = new RobotAPI();
        
        // 초기화 전 상태 확인
        assert.strictEqual(robotAPI.isInitialized, false, 'Robot API는 초기화 전 상태여야 함');
        
        // 초기화 실행
        const initResult = await robotAPI.init();
        assert.strictEqual(initResult, true, 'Robot API 초기화는 성공해야 함');
        assert.strictEqual(robotAPI.isInitialized, true, 'Robot API는 초기화 후 상태여야 함');
        
        // API 정보 확인
        const info = robotAPI.getInfo();
        assert(info.version, 'API 버전 정보가 존재해야 함');
        assert(info.stage, 'API 단계 정보가 존재해야 함');
        
        console.log(`   - API Version: ${info.version}`);
        console.log(`   - API Stage: ${info.stage}`);
        console.log(`   - Mock Mode: ${info.mockMode}`);
    }
    
    /**
     * 테스트 2: 로봇 위치 이동 및 조회
     */
    async testRobotMovement() {
        const robotAPI = new RobotAPI();
        await robotAPI.init();
        
        // 초기 위치 확인 (홈 위치: 0, 0, 0)
        let position = robotAPI.getCurrentPosition();
        assert.strictEqual(position.x, 0, '초기 X 위치는 0이어야 함');
        assert.strictEqual(position.y, 0, '초기 Y 위치는 0이어야 함');
        assert.strictEqual(position.z, 0, '초기 Z 위치는 0이어야 함');
        
        // 절대 위치 이동 테스트
        const targetPosition = { x: 100, y: 200, z: 50 };
        const moveResult = await robotAPI.moveToPosition(targetPosition, 500);
        assert.strictEqual(moveResult, true, '절대 위치 이동은 성공해야 함');
        
        // 이동 후 위치 확인
        position = robotAPI.getCurrentPosition();
        assert.strictEqual(position.x, 100, 'X 위치가 목표값과 일치해야 함');
        assert.strictEqual(position.y, 200, 'Y 위치가 목표값과 일치해야 함');
        assert.strictEqual(position.z, 50, 'Z 위치가 목표값과 일치해야 함');
        
        console.log(`   - 이동 성공: (${position.x}, ${position.y}, ${position.z})`);
        
        // 상대 위치 이동 테스트
        const offset = { x: 50, y: -30, z: 20 };
        const relativeResult = await robotAPI.moveRelative(offset, 300);
        assert.strictEqual(relativeResult, true, '상대 위치 이동은 성공해야 함');
        
        // 상대 이동 후 위치 확인
        position = robotAPI.getCurrentPosition();
        assert.strictEqual(position.x, 150, 'X 위치가 계산값과 일치해야 함');
        assert.strictEqual(position.y, 170, 'Y 위치가 계산값과 일치해야 함');
        assert.strictEqual(position.z, 70, 'Z 위치가 계산값과 일치해야 함');
        
        console.log(`   - 상대 이동 성공: (${position.x}, ${position.y}, ${position.z})`);
    }
    
    /**
     * 테스트 3: 로봇 상태 및 제어
     */
    async testRobotStatusAndControl() {
        const robotAPI = new RobotAPI();
        await robotAPI.init();
        
        // 초기 상태 확인
        let status = robotAPI.getStatus();
        assert(status, '로봇 상태 정보가 존재해야 함');
        assert(typeof status.status === 'string', '상태는 문자열이어야 함');
        assert(typeof status.isMoving === 'boolean', 'isMoving은 불린값이어야 함');
        assert(typeof status.progress === 'number', 'progress는 숫자여야 함');
        
        console.log(`   - 초기 상태: ${status.status}`);
        console.log(`   - 이동 중: ${status.isMoving}`);
        console.log(`   - 진행률: ${status.progress}%`);
        
        // 정지 테스트
        const stopResult = await robotAPI.stop();
        assert.strictEqual(typeof stopResult, 'boolean', 'stop 결과는 불린값이어야 함');
        
        // 비상 정지 테스트
        const emergencyResult = await robotAPI.emergencyStop();
        assert.strictEqual(emergencyResult, true, '비상 정지는 성공해야 함');
        
        status = robotAPI.getStatus();
        // Mock 모드에서는 비상정지 상태가 반영됨
        if (robotAPI.mockMode) {
            assert.strictEqual(status.isEmergencyStopped, true, '비상정지 상태가 반영되어야 함');
        }
        
        console.log(`   - 비상정지 후 상태: ${status.status}`);
    }
    
    /**
     * 테스트 4: 홈 위치 리셋
     */
    async testHomeReset() {
        const robotAPI = new RobotAPI();
        await robotAPI.init();
        
        // 임의 위치로 이동
        await robotAPI.moveToPosition({ x: 300, y: 400, z: 100 });
        
        let position = robotAPI.getCurrentPosition();
        assert.notStrictEqual(position.x, 0, '홈이 아닌 위치에 있어야 함');
        
        // 홈으로 리셋
        const resetResult = await robotAPI.resetToHome();
        assert.strictEqual(resetResult, true, '홈 리셋은 성공해야 함');
        
        // 홈 위치 확인
        position = robotAPI.getCurrentPosition();
        assert.strictEqual(position.x, 0, 'X 위치가 홈(0)이어야 함');
        assert.strictEqual(position.y, 0, 'Y 위치가 홈(0)이어야 함');
        assert.strictEqual(position.z, 0, 'Z 위치가 홈(0)이어야 함');
        
        console.log(`   - 홈 리셋 성공: (${position.x}, ${position.y}, ${position.z})`);
    }
    
    /**
     * 테스트 5: Core Framework 통합 (RobotService)
     */
    async testCoreFrameworkIntegration() {
        // Core Framework 초기화
        await coreFramework.initialize();
        
        const robotService = new RobotService();
        
        // 서비스 초기화
        const initResult = await robotService.initializeService({
            logger: global.$logger,
            eventAggregator: global.eventAggregator
        });
        
        assert.strictEqual(initResult, true, 'RobotService 초기화는 성공해야 함');
        assert.strictEqual(robotService.isServiceInitialized, true, 'RobotService는 초기화 상태여야 함');
        
        // 서비스 정보 확인
        const serviceInfo = robotService.getServiceInfo();
        assert.strictEqual(serviceInfo.serviceName, 'RobotService', '서비스 이름이 올바라야 함');
        assert.strictEqual(serviceInfo.isInitialized, true, '서비스가 초기화되어야 함');
        assert(serviceInfo.robotAPI, 'Robot API 정보가 존재해야 함');
        assert(serviceInfo.supportedEvents, '지원 이벤트 정보가 존재해야 함');
        
        console.log(`   - 서비스 이름: ${serviceInfo.serviceName}`);
        console.log(`   - 지원 이벤트 수: ${serviceInfo.supportedEvents.length}`);
        
        // Core Framework 통합 이동 테스트
        const moveResult = await robotService.moveToPosition({ x: 50, y: 60, z: 70 }, 200);
        assert.strictEqual(moveResult, true, 'RobotService 이동은 성공해야 함');
        
        const position = robotService.getCurrentPosition();
        assert.strictEqual(position.x, 50, 'RobotService X 위치가 올바라야 함');
        assert.strictEqual(position.y, 60, 'RobotService Y 위치가 올바라야 함');
        assert.strictEqual(position.z, 70, 'RobotService Z 위치가 올바라야 함');
        
        console.log(`   - RobotService 이동 성공: (${position.x}, ${position.y}, ${position.z})`);
    }
    
    /**
     * 테스트 6: 4단계 완료 조건 검증
     */
    async testStage4CompletionCriteria() {
        console.log('\n🎯 [4단계 완료 조건 검증]');
        
        const robotAPI = new RobotAPI();
        await robotAPI.init();
        
        // 완료 조건: 가상 로봇 이동 API 호출 및 응답 확인
        console.log('   완료 조건: 가상 로봇 이동 API 호출 및 응답 확인');
        
        // 1. API 호출
        console.log('   1. Robot API 호출 테스트...');
        const moveResult = await robotAPI.moveToPosition({x: 100, y: 200, z: 50}, 300);
        assert.strictEqual(moveResult, true, 'Robot API 호출이 성공해야 함');
        
        // 2. 응답 확인
        console.log('   2. Robot API 응답 확인...');
        const position = robotAPI.getCurrentPosition();
        assert(position, '위치 응답이 존재해야 함');
        assert.strictEqual(position.x, 100, '응답 X 좌표가 올바라야 함');
        assert.strictEqual(position.y, 200, '응답 Y 좌표가 올바라야 함');
        assert.strictEqual(position.z, 50, '응답 Z 좌표가 올바라야 함');
        
        console.log(`   ✅ 완료 조건 충족: 로봇 위치 (${position.x}, ${position.y}, ${position.z})`);
        
        // 3. 추가 검증: Core Framework 통합
        console.log('   3. Core Framework 통합 검증...');
        await coreFramework.initialize();
        
        const robotService = new RobotService();
        await robotService.initializeService();
        
        const serviceMove = await robotService.moveToPosition({x: 150, y: 250, z: 100});
        assert.strictEqual(serviceMove, true, 'RobotService 통합이 성공해야 함');
        
        const servicePosition = robotService.getCurrentPosition();
        assert.strictEqual(servicePosition.x, 150, 'Service 응답 X 좌표가 올바라야 함');
        assert.strictEqual(servicePosition.y, 250, 'Service 응답 Y 좌표가 올바라야 함');
        assert.strictEqual(servicePosition.z, 100, 'Service 응답 Z 좌표가 올바라야 함');
        
        console.log(`   ✅ Core Framework 통합: 로봇 위치 (${servicePosition.x}, ${servicePosition.y}, ${servicePosition.z})`);
        
        console.log('\n🎉 [4단계 완료 조건 모두 충족!]');
    }
    
    /**
     * 에러 처리 테스트
     */
    async testErrorHandling() {
        const robotAPI = new RobotAPI();
        await robotAPI.init();
        
        // 잘못된 매개변수 테스트
        try {
            await robotAPI.moveToPosition(null);
            assert.fail('null 매개변수에 대해 에러가 발생해야 함');
        } catch (error) {
            assert(error.message.includes('객체'), '적절한 에러 메시지가 나와야 함');
            console.log(`   - 매개변수 검증: ${error.message}`);
        }
        
        // 잘못된 속도 테스트
        try {
            await robotAPI.moveToPosition({x: 0, y: 0, z: 0}, -100);
            assert.fail('음수 속도에 대해 에러가 발생해야 함');
        } catch (error) {
            assert(error.message.includes('speed'), '속도 에러 메시지가 나와야 함');
            console.log(`   - 속도 검증: ${error.message}`);
        }
    }
    
    /**
     * 전체 테스트 실행
     */
    async runAllTests() {
        console.log('🚀 RODI 4단계 Robot API 테스트 시작\n');
        console.log('=' .repeat(60));
        
        // 각 테스트 실행
        await this.runTest('Robot API 기본 초기화', () => this.testRobotAPIInitialization());
        await this.runTest('로봇 위치 이동 및 조회', () => this.testRobotMovement());
        await this.runTest('로봇 상태 및 제어', () => this.testRobotStatusAndControl());
        await this.runTest('홈 위치 리셋', () => this.testHomeReset());
        await this.runTest('Core Framework 통합', () => this.testCoreFrameworkIntegration());
        await this.runTest('에러 처리', () => this.testErrorHandling());
        await this.runTest('4단계 완료 조건 검증', () => this.testStage4CompletionCriteria());
        
        // 결과 요약
        console.log('\n' + '=' .repeat(60));
        console.log('📊 테스트 결과 요약:');
        console.log(`   전체 테스트: ${this.testResults.total}`);
        console.log(`   성공: ${this.testResults.passed} ✅`);
        console.log(`   실패: ${this.testResults.failed} ❌`);
        console.log(`   성공률: ${Math.round((this.testResults.passed / this.testResults.total) * 100)}%`);
        
        if (this.testResults.failed > 0) {
            console.log('\n❌ 실패한 테스트:');
            this.testResults.errors.forEach(error => {
                console.log(`   - ${error.test}: ${error.error}`);
            });
        } else {
            console.log('\n🎉 모든 테스트 통과!');
            console.log('✅ RODI 4단계 Robot API 구현 완료!');
        }
        
        return this.testResults.failed === 0;
    }
}

// 테스트 실행 (직접 실행 시)
if (require.main === module) {
    const testSuite = new RobotAPITestSuite();
    testSuite.runAllTests()
        .then(success => {
            process.exit(success ? 0 : 1);
        })
        .catch(error => {
            console.error('테스트 실행 중 심각한 오류:', error);
            process.exit(1);
        });
}

module.exports = RobotAPITestSuite;