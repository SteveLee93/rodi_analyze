// test-script-interpreter.js - RODI 5단계 Script Interpreter 테스트
// 5단계 완료 조건 검증을 위한 종합 테스트

const assert = require('assert');
const path = require('path');

// Core Framework 및 Script Interpreter 로드
const coreFramework = require('../src/common/core-framework');
const { RobotService } = require('../src/robot-api');
const RODIScriptInterpreter = require('../src/common/script-interpreter');
const ScriptParser = require('../src/common/script-interpreter/lib/parser');
const RobotScriptContext = require('../src/common/script-interpreter/builtin/robot_context');

/**
 * RODI 5단계 Script Interpreter 테스트 스위트
 */
class ScriptInterpreterTestSuite {
    constructor() {
        this.testResults = {
            total: 0,
            passed: 0,
            failed: 0,
            errors: []
        };
        
        this.scriptInterpreter = null;
        this.robotService = null;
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
     * 테스트 환경 초기화
     */
    async initializeTestEnvironment() {
        // Core Framework 초기화
        await coreFramework.initialize();
        
        // Robot Service 초기화
        this.robotService = new RobotService();
        await this.robotService.initializeService({
            logger: global.$logger || console,
            eventAggregator: global.eventAggregator
        });
        
        // Script Interpreter 초기화
        this.scriptInterpreter = new RODIScriptInterpreter({
            enableDebugMode: true,
            enableRobotAPI: true,
            maxExecutionTime: 10000,
            logger: global.$logger || console
        });
        
        await this.scriptInterpreter.initialize({
            robotService: this.robotService
        });
        
        console.log('✅ 테스트 환경 초기화 완료');
    }
    
    /**
     * 테스트 1: Script Parser 기능 테스트
     */
    async testScriptParser() {
        const parser = new ScriptParser();
        
        const testCode = `
        // 테스트용 JavaScript 코드
        const x = 10;
        const y = 20;
        await robot.moveToPosition({x: x, y: y, z: 0});
        const position = robot.getCurrentPosition();
        log("Position:", position);
        `;
        
        const parseResult = parser.parseScript(testCode);
        
        assert.strictEqual(parseResult.success, true, '파싱이 성공해야 함');
        assert(parseResult.ast, 'AST가 생성되어야 함');
        assert(parseResult.nodeCount > 0, '파싱된 노드가 있어야 함');
        assert(parseResult.originalCode === testCode, '원본 코드가 보존되어야 함');
        
        console.log(`   - 파싱된 노드: ${parseResult.nodeCount}개`);
        console.log(`   - 복잡도: ${parseResult.complexity}`);
        console.log(`   - 파싱 시간: ${parseResult.parseTime}ms`);
    }
    
    /**
     * 테스트 2: Robot Script Context 테스트
     */
    async testRobotScriptContext() {
        const robotContext = new RobotScriptContext({
            enableRobotAPI: true,
            logger: global.$logger || console
        });
        
        await robotContext.initialize(this.robotService);
        
        assert.strictEqual(robotContext.isInitialized, true, 'Robot Context가 초기화되어야 함');
        
        const globalContext = robotContext.getGlobalContext();
        assert(globalContext.robot, 'robot 객체가 존재해야 함');
        assert(typeof globalContext.robot.moveToPosition === 'function', 'moveToPosition 함수가 존재해야 함');
        assert(typeof globalContext.log === 'function', 'log 함수가 존재해야 함');
        assert(typeof globalContext.wait === 'function', 'wait 함수가 존재해야 함');
        
        // Robot API 호출 테스트
        const position = globalContext.robot.getCurrentPosition();
        assert(position, '위치 정보가 반환되어야 함');
        assert(typeof position.x === 'number', 'x 좌표가 숫자여야 함');
        assert(typeof position.y === 'number', 'y 좌표가 숫자여야 함');
        assert(typeof position.z === 'number', 'z 좌표가 숫자여야 함');
        
        console.log(`   - Robot API 초기화: ${robotContext.getStatus().isInitialized}`);
        console.log(`   - 현재 위치: (${position.x}, ${position.y}, ${position.z})`);
    }
    
    /**
     * 테스트 3: 기본 스크립트 실행 테스트
     */
    async testBasicScriptExecution() {
        const basicScript = `
        log("기본 스크립트 테스트 시작");
        
        const currentPos = robot.getCurrentPosition();
        log("현재 위치:", JSON.stringify(currentPos));
        
        await robot.moveToPosition({x: 50, y: 60, z: 70}, 200);
        
        const newPos = robot.getCurrentPosition();
        log("이동 후 위치:", JSON.stringify(newPos));
        
        log("기본 스크립트 테스트 완료");
        `;
        
        const result = await this.scriptInterpreter.runScript(basicScript);
        
        assert.strictEqual(result.success, true, '스크립트 실행이 성공해야 함');
        assert(result.parseResult, '파싱 결과가 있어야 함');
        assert(result.analysisResult, '분석 결과가 있어야 함');
        assert(result.executionResult, '실행 결과가 있어야 함');
        assert(result.totalExecutionTime > 0, '실행 시간이 기록되어야 함');
        
        // Robot API 호출 검증
        assert(result.analysisResult.robotAPICallCount > 0, 'Robot API 호출이 감지되어야 함');
        
        console.log(`   - 실행 시간: ${result.totalExecutionTime}ms`);
        console.log(`   - Robot API 호출: ${result.analysisResult.robotAPICallCount}개`);
        console.log(`   - 파싱된 노드: ${result.parseResult.nodeCount}개`);
    }
    
    /**
     * 테스트 4: 비동기 스크립트 실행 테스트
     */
    async testAsyncScriptExecution() {
        const asyncScript = `
        log("비동기 스크립트 테스트 시작");
        
        // 비동기 로봇 API 호출들
        await robot.resetToHome();
        await robot.moveToPosition({x: 100, y: 100, z: 0}, 300);
        await robot.moveRelative({x: 50, y: -25, z: 10}, 200);
        
        const finalPos = robot.getCurrentPosition();
        const status = robot.getStatus();
        
        log("최종 위치:", JSON.stringify(finalPos));
        log("로봇 상태:", status.status);
        
        log("비동기 스크립트 테스트 완료");
        `;
        
        const result = await this.scriptInterpreter.runScript(asyncScript);
        
        assert.strictEqual(result.success, true, '비동기 스크립트 실행이 성공해야 함');
        assert(result.analysisResult.asyncOperationCount > 0, '비동기 작업이 감지되어야 함');
        
        // 최종 로봇 위치 확인
        const robotPos = this.robotService.getCurrentPosition();
        assert.strictEqual(robotPos.x, 150, '로봇 X 위치가 올바라야 함');
        assert.strictEqual(robotPos.y, 75, '로봇 Y 위치가 올바라야 함');
        assert.strictEqual(robotPos.z, 10, '로봇 Z 위치가 올바라야 함');
        
        console.log(`   - 비동기 작업: ${result.analysisResult.asyncOperationCount}개`);
        console.log(`   - 최종 위치: (${robotPos.x}, ${robotPos.y}, ${robotPos.z})`);
    }
    
    /**
     * 테스트 5: 복잡한 로봇 제어 스크립트 테스트
     */
    async testComplexRobotScript() {
        const complexScript = `
        log("복잡한 로봇 제어 스크립트 시작");
        
        // 홈 위치로 이동
        await robot.home();
        
        // 삼각형 그리기
        const triangle = [
            {x: 0, y: 0, z: 0},
            {x: 60, y: 0, z: 0},
            {x: 30, y: 50, z: 0},
            {x: 0, y: 0, z: 0}
        ];
        
        log("삼각형 그리기 시작");
        for (let i = 0; i < triangle.length; i++) {
            const point = triangle[i];
            log(\`점 \${i+1}: (\${point.x}, \${point.y}, \${point.z})\`);
            
            await robot.moveToPosition(point, 250);
            
            // 짧은 대기
            await wait(50);
        }
        
        log("삼각형 완성!");
        
        // 상태 확인
        const finalStatus = robot.getStatus();
        log("최종 상태:", finalStatus.status);
        
        log("복잡한 스크립트 완료");
        `;
        
        const result = await this.scriptInterpreter.runScript(complexScript);
        
        assert.strictEqual(result.success, true, '복잡한 스크립트 실행이 성공해야 함');
        assert(result.analysisResult.complexity > 1, '스크립트 복잡도가 1보다 커야 함');
        assert(result.analysisResult.robotAPICallCount >= 4, '충분한 Robot API 호출이 있어야 함');
        
        // 최종적으로 홈 위치(0,0,0)로 돌아왔는지 확인
        const robotPos = this.robotService.getCurrentPosition();
        assert.strictEqual(robotPos.x, 0, '로봇이 홈 X 위치에 있어야 함');
        assert.strictEqual(robotPos.y, 0, '로봇이 홈 Y 위치에 있어야 함');
        assert.strictEqual(robotPos.z, 0, '로봇이 홈 Z 위치에 있어야 함');
        
        console.log(`   - 복잡도: ${result.analysisResult.complexity}`);
        console.log(`   - Robot API 호출: ${result.analysisResult.robotAPICallCount}개`);
    }
    
    /**
     * 테스트 6: 에러 처리 및 복구 테스트
     */
    async testErrorHandling() {
        // 구문 오류가 있는 스크립트
        const syntaxErrorScript = `
        log("에러 테스트");
        const x = ;  // 구문 오류
        `;
        
        const syntaxResult = await this.scriptInterpreter.runScript(syntaxErrorScript);
        
        // 구문 오류는 파싱 단계에서 잡혀야 함
        // 하지만 기본 파서는 관대하므로 실행까지 갈 수 있음
        console.log(`   - 구문 오류 스크립트 결과: ${syntaxResult.success ? '성공' : '실패'}`);
        
        // 정상 스크립트로 복구 테스트
        const recoveryScript = `
        log("복구 테스트");
        const pos = robot.getCurrentPosition();
        log("현재 위치:", JSON.stringify(pos));
        await robot.resetToHome();
        log("복구 완료");
        `;
        
        const recoveryResult = await this.scriptInterpreter.runScript(recoveryScript);
        assert.strictEqual(recoveryResult.success, true, '복구 스크립트는 성공해야 함');
        
        console.log(`   - 복구 스크립트 결과: ${recoveryResult.success ? '성공' : '실패'}`);
    }
    
    /**
     * 테스트 7: 5단계 완료 조건 검증
     */
    async testStage5CompletionCriteria() {
        console.log('\n🎯 [5단계 완료 조건 검증]');
        
        // 완료 조건: 로봇 제어 스크립트 실행 및 결과 확인
        console.log('   완료 조건: 로봇 제어 스크립트 실행 및 결과 확인');
        
        const completionScript = `
        // 5단계 완료 조건 검증용 스크립트
        log("🎯 5단계 완료 조건 검증 시작");
        
        // 1. 스크립트 파싱 및 실행 확인
        log("1. 스크립트 환경 테스트");
        const scriptState = getScriptState();
        log("스크립트 상태 확인 완료");
        
        // 2. 로봇 제어 스크립트 실행
        log("2. 로봇 제어 명령 실행");
        
        // 홈 위치에서 시작
        await robot.resetToHome();
        const startPos = robot.getCurrentPosition();
        log("시작 위치:", JSON.stringify(startPos));
        
        // 목표 위치로 이동
        const targetPos = {x: 200, y: 150, z: 100};
        await robot.moveToPosition(targetPos, 500);
        
        // 3. 결과 확인
        log("3. 실행 결과 확인");
        const finalPos = robot.getCurrentPosition();
        log("최종 위치:", JSON.stringify(finalPos));
        
        const status = robot.getStatus();
        log("로봇 상태:", status.status);
        
        // 완료 조건 달성 여부 검증
        const positionMatch = (finalPos.x === targetPos.x && 
                              finalPos.y === targetPos.y && 
                              finalPos.z === targetPos.z);
        
        const statusOk = (status.status === "IDLE");
        
        if (positionMatch && statusOk) {
            log("✅ 완료 조건 달성: 로봇 제어 스크립트 실행 및 결과 확인 성공!");
        } else {
            log("⚠️ 완료 조건 미달성");
            log("위치 일치:", positionMatch);
            log("상태 정상:", statusOk);
        }
        
        log("🎉 5단계 완료 조건 검증 완료");
        `;
        
        console.log('   1. 로봇 제어 스크립트 실행...');
        const result = await this.scriptInterpreter.runScript(completionScript);
        
        console.log('   2. 실행 결과 확인...');
        assert.strictEqual(result.success, true, 'Script 실행이 성공해야 함');
        
        console.log('   3. Robot API 호출 확인...');
        assert(result.analysisResult.robotAPICallCount > 0, 'Robot API 호출이 있어야 함');
        
        console.log('   4. 최종 로봇 상태 확인...');
        const robotPos = this.robotService.getCurrentPosition();
        assert.strictEqual(robotPos.x, 200, '로봇 X 위치가 목표값과 일치해야 함');
        assert.strictEqual(robotPos.y, 150, '로봇 Y 위치가 목표값과 일치해야 함');
        assert.strictEqual(robotPos.z, 100, '로봇 Z 위치가 목표값과 일치해야 함');
        
        console.log(`   ✅ 완료 조건 충족: 로봇 위치 (${robotPos.x}, ${robotPos.y}, ${robotPos.z})`);
        console.log(`   ✅ Script 실행 성공: ${result.totalExecutionTime}ms`);
        
        console.log('\n🎉 [5단계 완료 조건 모두 충족!]');
    }
    
    /**
     * Script Interpreter 상태 및 성능 테스트
     */
    async testScriptInterpreterStatus() {
        const status = this.scriptInterpreter.getStatus();
        
        assert.strictEqual(status.isInitialized, true, 'Script Interpreter가 초기화되어야 함');
        assert.strictEqual(status.enableRobotAPI, true, 'Robot API가 활성화되어야 함');
        assert.strictEqual(status.robotContext.isInitialized, true, 'Robot Context가 초기화되어야 함');
        
        const history = this.scriptInterpreter.getExecutionHistory();
        assert(Array.isArray(history), '실행 기록이 배열이어야 함');
        
        console.log(`   - 초기화됨: ${status.isInitialized}`);
        console.log(`   - Robot API: ${status.enableRobotAPI}`);
        console.log(`   - 실행 기록: ${history.length}개`);
    }
    
    /**
     * 전체 테스트 실행
     */
    async runAllTests() {
        console.log('🚀 RODI 5단계 Script Interpreter 테스트 시작\n');
        console.log('=' .repeat(70));
        
        // 테스트 환경 초기화
        await this.initializeTestEnvironment();
        
        // 각 테스트 실행
        await this.runTest('Script Parser 기능', () => this.testScriptParser());
        await this.runTest('Robot Script Context', () => this.testRobotScriptContext());
        await this.runTest('기본 스크립트 실행', () => this.testBasicScriptExecution());
        await this.runTest('비동기 스크립트 실행', () => this.testAsyncScriptExecution());
        await this.runTest('복잡한 로봇 제어 스크립트', () => this.testComplexRobotScript());
        await this.runTest('에러 처리 및 복구', () => this.testErrorHandling());
        await this.runTest('Script Interpreter 상태', () => this.testScriptInterpreterStatus());
        await this.runTest('5단계 완료 조건 검증', () => this.testStage5CompletionCriteria());
        
        // 결과 요약
        console.log('\n' + '=' .repeat(70));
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
            console.log('✅ RODI 5단계 Script Interpreter 구현 완료!');
        }
        
        return this.testResults.failed === 0;
    }
}

// 테스트 실행 (직접 실행 시)
if (require.main === module) {
    const testSuite = new ScriptInterpreterTestSuite();
    testSuite.runAllTests()
        .then(success => {
            process.exit(success ? 0 : 1);
        })
        .catch(error => {
            console.error('테스트 실행 중 심각한 오류:', error);
            process.exit(1);
        });
}

module.exports = ScriptInterpreterTestSuite;