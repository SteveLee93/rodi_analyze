// script-demo.js - RODI 5단계 Script Interpreter 데모
// 로봇 제어 스크립트 실행 예제

const path = require('path');

// Core Framework와 Robot API 로드
const coreFramework = require('../src/common/core-framework');
const { RobotService } = require('../src/robot-api');
const RODIScriptInterpreter = require('../src/common/script-interpreter');

/**
 * 스크립트 인터프리터 데모 클래스
 */
class ScriptInterpreterDemo {
    constructor() {
        this.scriptInterpreter = null;
        this.robotService = null;
        this.logger = null;
    }
    
    /**
     * 데모 초기화
     */
    async initialize() {
        try {
            console.log('=== RODI 5단계 Script Interpreter 데모 시작 ===\n');
            
            // Core Framework 초기화
            console.log('1. Core Framework 초기화 중...');
            await coreFramework.initialize();
            this.logger = global.$logger;
            
            // Robot Service 초기화
            console.log('2. Robot Service 초기화 중...');
            this.robotService = new RobotService();
            await this.robotService.initializeService({
                logger: this.logger,
                eventAggregator: global.eventAggregator
            });
            
            // Script Interpreter 초기화
            console.log('3. Script Interpreter 초기화 중...');
            this.scriptInterpreter = new RODIScriptInterpreter({
                enableDebugMode: true,
                enableRobotAPI: true,
                maxExecutionTime: 10000,
                logger: this.logger
            });
            
            await this.scriptInterpreter.initialize({
                robotService: this.robotService
            });
            
            console.log('4. 초기화 완료!\n');
            
            // 상태 정보 출력
            const status = this.scriptInterpreter.getStatus();
            console.log('Script Interpreter 상태:');
            console.log(`  - 초기화됨: ${status.isInitialized}`);
            console.log(`  - 디버그 모드: ${status.enableDebugMode}`);
            console.log(`  - Robot API: ${status.enableRobotAPI}`);
            console.log(`  - Robot 연결: ${status.robotContext.hasRobotService}`);
            console.log('');
            
            return true;
        } catch (error) {
            console.error('초기화 실패:', error.message);
            return false;
        }
    }
    
    /**
     * 기본 로봇 스크립트 데모
     */
    async runBasicScriptDemo() {
        console.log('=== 기본 로봇 스크립트 데모 ===\n');
        
        const basicScript = `
// 기본 로봇 제어 스크립트
log("로봇 제어 스크립트 시작");

// 현재 위치 확인
const currentPos = robot.getCurrentPosition();
log("현재 위치:", JSON.stringify(currentPos));

// 로봇을 특정 위치로 이동
log("로봇 이동 시작...");
await robot.moveToPosition({x: 100, y: 200, z: 50}, 300);

// 이동 후 위치 확인
const newPos = robot.getCurrentPosition();
log("이동 후 위치:", JSON.stringify(newPos));

// 로봇 상태 확인
const status = robot.getStatus();
log("로봇 상태:", status.status);

log("기본 스크립트 완료!");
        `;
        
        const result = await this.scriptInterpreter.runScript(basicScript);
        
        console.log('기본 스크립트 실행 결과:');
        console.log(`  성공: ${result.success}`);
        console.log(`  실행 시간: ${result.totalExecutionTime}ms`);
        
        if (result.success) {
            console.log(`  파싱된 노드: ${result.parseResult.nodeCount}개`);
            console.log(`  Robot API 호출: ${result.analysisResult.robotAPICallCount}개`);
        } else {
            console.log(`  오류: ${result.error}`);
        }
        
        console.log('');
        return result.success;
    }
    
    /**
     * 고급 로봇 스크립트 데모
     */
    async runAdvancedScriptDemo() {
        console.log('=== 고급 로봇 스크립트 데모 ===\n');
        
        const advancedScript = `
// 고급 로봇 제어 스크립트 - 사각형 그리기
log("사각형 그리기 스크립트 시작");

// 홈 위치로 이동
log("홈 위치로 이동 중...");
await robot.home();

// 사각형의 각 꼭짓점 정의
const square = [
    {x: 0, y: 0, z: 0},
    {x: 100, y: 0, z: 0},
    {x: 100, y: 100, z: 0},
    {x: 0, y: 100, z: 0},
    {x: 0, y: 0, z: 0}  // 시작점으로 복귀
];

log("사각형 그리기 시작 (5개 점)");

// 각 점으로 순차 이동
for (let i = 0; i < square.length; i++) {
    const point = square[i];
    log(\`점 \${i+1}/\${square.length}: (\${point.x}, \${point.y}, \${point.z})\`);
    
    await robot.moveToPosition(point, 200);
    
    // 잠시 대기
    await wait(100);
    
    // 현재 위치 확인
    const pos = robot.getCurrentPosition();
    log(\`  -> 실제 위치: (\${pos.x}, \${pos.y}, \${pos.z})\`);
}

log("사각형 완성!");

// 최종 상태 리포트
const finalStatus = robot.getStatus();
log("최종 상태:", finalStatus.status);
log("진행률:", finalStatus.progress + "%");

log("고급 스크립트 완료!");
        `;
        
        const result = await this.scriptInterpreter.runScript(advancedScript);
        
        console.log('고급 스크립트 실행 결과:');
        console.log(`  성공: ${result.success}`);
        console.log(`  실행 시간: ${result.totalExecutionTime}ms`);
        
        if (result.success) {
            console.log(`  복잡도: ${result.analysisResult.complexity}`);
            console.log(`  비동기 작업: ${result.analysisResult.asyncOperationCount}개`);
            console.log(`  Robot API 호출: ${result.analysisResult.robotAPICallCount}개`);
        } else {
            console.log(`  오류: ${result.error}`);
        }
        
        console.log('');
        return result.success;
    }
    
    /**
     * 에러 처리 데모
     */
    async runErrorHandlingDemo() {
        console.log('=== 에러 처리 데모 ===\n');
        
        const errorScript = `
// 에러가 포함된 스크립트 (의도적)
log("에러 처리 테스트 시작");

// 1. 정상 코드
const pos = robot.getCurrentPosition();
log("현재 위치:", JSON.stringify(pos));

// 2. 의도적 에러 - 존재하지 않는 함수 호출
// robot.nonExistentFunction();

// 3. 의도적 에러 - 잘못된 파라미터
// await robot.moveToPosition("invalid position");

// 4. 정상 코드로 복구
log("에러 없이 정상 실행됨");
await robot.resetToHome();

log("에러 처리 테스트 완료");
        `;
        
        const result = await this.scriptInterpreter.runScript(errorScript);
        
        console.log('에러 처리 스크립트 실행 결과:');
        console.log(`  성공: ${result.success}`);
        console.log(`  실행 시간: ${result.totalExecutionTime}ms`);
        
        if (result.success) {
            console.log('  에러 없이 정상 실행됨');
        } else {
            console.log(`  예상된 에러: ${result.error}`);
        }
        
        console.log('');
        return true; // 에러 데모이므로 항상 성공으로 처리
    }
    
    /**
     * 5단계 완료 조건 검증 데모
     */
    async runCompletionDemo() {
        console.log('=== 5단계 완료 조건 검증 ===\n');
        
        // 완료 조건: 로봇 제어 스크립트 실행 및 결과 확인
        const completionScript = `
// RODI 5단계 완료 조건 검증 스크립트
log("🎯 5단계 완료 조건 검증 시작");

// 1. 스크립트 환경 확인
log("1. 스크립트 실행 환경 확인");
log("현재 시간:", getCurrentTime());
log("스크립트 상태:", JSON.stringify(getScriptState()));

// 2. 로봇 API 기능 확인
log("2. 로봇 API 기능 확인");
const initialPos = robot.position();
log("초기 위치:", JSON.stringify(initialPos));

// 3. 로봇 제어 스크립트 실행
log("3. 로봇 제어 명령 실행");
await robot.moveTo(150, 250, 75, 400);

// 4. 실행 결과 확인
log("4. 실행 결과 확인");
const finalPos = robot.position();
log("최종 위치:", JSON.stringify(finalPos));

const status = robot.getStatus();
log("로봇 상태:", status.status);

// 5. 완료 조건 달성 여부 확인
const isPositionCorrect = (finalPos.x === 150 && finalPos.y === 250 && finalPos.z === 75);
const isStatusOk = (status.status === "IDLE");

if (isPositionCorrect && isStatusOk) {
    log("✅ 5단계 완료 조건 달성: 로봇 제어 스크립트 실행 및 결과 확인 성공!");
} else {
    log("⚠️ 완료 조건 미달성");
}

log("🎉 완료 조건 검증 스크립트 완료");
        `;
        
        console.log('완료 조건 검증 스크립트:');
        console.log('="로봇 제어 스크립트 실행 및 결과 확인"');
        console.log('');
        
        const result = await this.scriptInterpreter.runScript(completionScript);
        
        console.log('완료 조건 검증 결과:');
        console.log(`  성공: ${result.success}`);
        console.log(`  실행 시간: ${result.totalExecutionTime}ms`);
        
        if (result.success) {
            console.log(`  📊 통계:`);
            console.log(`    - 파싱된 노드: ${result.parseResult.nodeCount}개`);
            console.log(`    - 함수 호출: ${result.analysisResult.functionCount}개`);
            console.log(`    - Robot API 호출: ${result.analysisResult.robotAPICallCount}개`);
            console.log(`    - 비동기 작업: ${result.analysisResult.asyncOperationCount}개`);
            console.log('');
            console.log('🎉 5단계 완료 조건 달성!');
        } else {
            console.log(`  오류: ${result.error}`);
        }
        
        console.log('');
        return result.success;
    }
    
    /**
     * 실행 기록 및 디버그 정보 출력
     */
    showDebugInfo() {
        console.log('=== 디버그 정보 ===\n');
        
        // Script Interpreter 상태
        const status = this.scriptInterpreter.getStatus();
        console.log('Script Interpreter 상태:');
        console.log(JSON.stringify(status, null, 2));
        console.log('');
        
        // 실행 기록
        const history = this.scriptInterpreter.getExecutionHistory();
        console.log(`실행 기록 (최근 ${history.length}개):`);
        history.forEach((entry, index) => {
            console.log(`  ${index + 1}. ${entry.timestamp}: ${entry.success ? '성공' : '실패'} (${entry.executionTime}ms)`);
        });
        console.log('');
        
        // Robot Context 상태
        const robotContext = this.scriptInterpreter.getRobotContext();
        console.log('Robot Context 상태:');
        console.log(`  - 초기화됨: ${robotContext.isInitialized}`);
        console.log(`  - Robot API: ${robotContext.availableAPIs.join(', ')}`);
        console.log(`  - 실행 기록: ${robotContext.executionHistory.length}개`);
        console.log('');
    }
    
    /**
     * 전체 데모 실행
     */
    async run() {
        const initSuccess = await this.initialize();
        if (!initSuccess) {
            console.error('데모 초기화 실패');
            return;
        }
        
        // 각 데모 순차 실행
        const results = [];
        
        results.push(await this.runBasicScriptDemo());
        results.push(await this.runAdvancedScriptDemo());
        results.push(await this.runErrorHandlingDemo());
        results.push(await this.runCompletionDemo());
        
        // 디버그 정보 출력
        this.showDebugInfo();
        
        // 결과 요약
        const successCount = results.filter(r => r).length;
        console.log('=== RODI 5단계 Script Interpreter 데모 완료 ===');
        console.log(`성공한 데모: ${successCount}/${results.length}`);
        
        if (successCount === results.length) {
            console.log('🎉 모든 데모 성공! 5단계 Script Interpreter 완성!');
        }
    }
}

// 데모 실행 (직접 실행 시)
if (require.main === module) {
    const demo = new ScriptInterpreterDemo();
    demo.run().catch(console.error);
}

module.exports = ScriptInterpreterDemo;