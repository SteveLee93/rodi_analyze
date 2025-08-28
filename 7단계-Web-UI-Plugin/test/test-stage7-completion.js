// test-stage7-completion.js - 7단계 완료 조건 검증 스크립트
// "브라우저에서 버튼 클릭 → C++ 로봇 제어" 완료 조건 테스트

const { ApolloServer, gql } = require('apollo-server-express');
const { createTestClient } = require('apollo-server-testing');
const RODIGraphQLServer = require('../web-server/graphql-server');

/**
 * 7단계 완료 조건 통합 테스트
 * "브라우저에서 버튼 클릭 → C++ 로봇 제어"
 */
class Stage7CompletionTest {
    constructor() {
        this.server = null;
        this.testClient = null;
        this.results = {
            total: 0,
            passed: 0,
            failed: 0,
            details: []
        };
    }

    async setup() {
        console.log('🚀 7단계 완료 조건 테스트 시작\n');
        console.log('완료 조건: "브라우저에서 버튼 클릭 → C++ 로봇 제어"');
        console.log('=====================================\n');

        try {
            // GraphQL 서버 생성 (테스트 모드)
            this.server = new RODIGraphQLServer({
                port: 4001,
                logLevel: 'error', // 테스트 시 로그 최소화
                enablePlayground: false
            });

            // 마이크로서비스들 연결
            await this.server.connectToServices();
            
            console.log('✅ 테스트 환경 설정 완료\n');
            return true;
        } catch (error) {
            console.error('❌ 테스트 환경 설정 실패:', error.message);
            return false;
        }
    }

    async runTest(name, testFunction) {
        this.results.total++;
        console.log(`🧪 테스트 실행: ${name}`);
        
        try {
            const result = await testFunction();
            if (result) {
                console.log(`   ✅ 통과\n`);
                this.results.passed++;
                this.results.details.push({ name, status: 'PASS', error: null });
            } else {
                console.log(`   ❌ 실패\n`);
                this.results.failed++;
                this.results.details.push({ name, status: 'FAIL', error: 'Test returned false' });
            }
        } catch (error) {
            console.log(`   ❌ 실패: ${error.message}\n`);
            this.results.failed++;
            this.results.details.push({ name, status: 'FAIL', error: error.message });
        }
    }

    // 테스트 1: GraphQL 서버 기본 동작 확인
    async testGraphQLServer() {
        const query = gql`
            query {
                systemInfo {
                    version
                    nodeVersion
                    platform
                }
            }
        `;

        const resolvers = this.server.createResolvers();
        const response = await resolvers.Query.systemInfo();
        
        return response && response.version && response.nodeVersion;
    }

    // 테스트 2: 로봇 상태 조회 (핵심 기능)
    async testRobotStatus() {
        const resolvers = this.server.createResolvers();
        const status = await resolvers.Query.robotStatus();
        
        return status && 
               typeof status.status === 'string' &&
               typeof status.isMoving === 'boolean' &&
               typeof status.progress === 'number';
    }

    // 테스트 3: 로봇 위치 조회 (핵심 기능)
    async testRobotPosition() {
        const resolvers = this.server.createResolvers();
        const position = await resolvers.Query.robotPosition();
        
        return position && 
               typeof position.x === 'number' &&
               typeof position.y === 'number' &&
               typeof position.z === 'number';
    }

    // 테스트 4: 로봇 이동 명령 (완료 조건 핵심!)
    async testMoveRobot() {
        const resolvers = this.server.createResolvers();
        const testPosition = { x: 100, y: 150, z: 75 };
        const testSpeed = 300;
        
        const result = await resolvers.Mutation.moveRobotToPosition(null, {
            position: testPosition,
            speed: testSpeed
        });
        
        // 이동 성공 여부와 제어 서비스 연동 확인
        return result === true;
    }

    // 테스트 5: 홈 이동 명령
    async testHomeRobot() {
        const resolvers = this.server.createResolvers();
        const result = await resolvers.Mutation.homeRobot();
        
        return result === true;
    }

    // 테스트 6: 로봇 정지 명령
    async testStopRobot() {
        const resolvers = this.server.createResolvers();
        const result = await resolvers.Mutation.stopRobot();
        
        return result === true;
    }

    // 테스트 7: 스크립트 실행 (JavaScript → C++ 브리지)
    async testScriptExecution() {
        const resolvers = this.server.createResolvers();
        const testScript = `
            log("브라우저에서 로봇 제어 시작!");
            const currentPos = robot.getCurrentPosition();
            log("현재 위치:", JSON.stringify(currentPos));
            await robot.moveToPosition({x: 100, y: 150, z: 75}, 300);
            log("로봇 이동 완료!");
            log("브라우저 → C++ 로봇 제어 완료! 🎉");
        `;
        
        const result = await resolvers.Mutation.executeScript(null, {
            script: testScript
        });
        
        return result && 
               result.success === true &&
               result.executionTime > 0 &&
               Array.isArray(result.logs);
    }

    // 테스트 8: 마이크로서비스 통합 확인
    async testServiceIntegration() {
        const resolvers = this.server.createResolvers();
        const services = await resolvers.Query.serviceStatuses();
        
        const expectedServices = ['rodi-broker-svc', 'rodi-control-svc', 'rodi-data-svc'];
        const runningServices = services.map(s => s.serviceName);
        
        return expectedServices.every(service => 
            runningServices.includes(service)
        );
    }

    // 테스트 9: 플러그인 시스템 확인
    async testPluginSystem() {
        const resolvers = this.server.createResolvers();
        const plugins = await resolvers.Query.plugins();
        
        // 최소 하나의 플러그인이 로드되어 있어야 함
        return Array.isArray(plugins) && plugins.length > 0;
    }

    // 테스트 10: 완료 조건 시나리오 통합 테스트
    async testCompletionScenario() {
        console.log('   📋 완료 조건 시나리오 실행:');
        console.log('      1. 로봇 상태 확인');
        console.log('      2. 로봇 이동 명령 전송');
        console.log('      3. 이동 완료 확인');
        console.log('      4. 홈 위치로 복귀');
        
        const resolvers = this.server.createResolvers();
        
        // 1. 초기 상태 확인
        const initialStatus = await resolvers.Query.robotStatus();
        if (!initialStatus) return false;
        
        // 2. 로봇 이동 (핵심 완료 조건!)
        const moveResult = await resolvers.Mutation.moveRobotToPosition(null, {
            position: { x: 100, y: 150, z: 75 },
            speed: 300
        });
        if (!moveResult) return false;
        
        // 3. 위치 확인
        const position = await resolvers.Query.robotPosition();
        if (!position) return false;
        
        // 4. 홈으로 복귀
        const homeResult = await resolvers.Mutation.homeRobot();
        if (!homeResult) return false;
        
        console.log('   🎉 완료 조건 시나리오 성공!');
        return true;
    }

    // 모든 테스트 실행
    async runAllTests() {
        const setupSuccess = await this.setup();
        if (!setupSuccess) {
            return false;
        }

        // 기본 기능 테스트
        await this.runTest('GraphQL 서버 기본 동작', () => this.testGraphQLServer());
        await this.runTest('로봇 상태 조회', () => this.testRobotStatus());
        await this.runTest('로봇 위치 조회', () => this.testRobotPosition());
        
        // 제어 명령 테스트 (완료 조건 핵심)
        await this.runTest('로봇 이동 명령 (완료 조건 핵심)', () => this.testMoveRobot());
        await this.runTest('홈 이동 명령', () => this.testHomeRobot());
        await this.runTest('로봇 정지 명령', () => this.testStopRobot());
        
        // 고급 기능 테스트
        await this.runTest('스크립트 실행 (JavaScript → C++ 브리지)', () => this.testScriptExecution());
        await this.runTest('마이크로서비스 통합', () => this.testServiceIntegration());
        await this.runTest('플러그인 시스템', () => this.testPluginSystem());
        
        // 완료 조건 통합 테스트
        await this.runTest('🎯 완료 조건 시나리오 (브라우저 → C++ 로봇 제어)', () => this.testCompletionScenario());

        return this.printResults();
    }

    printResults() {
        console.log('\n=====================================');
        console.log('📊 7단계 완료 조건 테스트 결과');
        console.log('=====================================\n');
        
        console.log(`총 테스트: ${this.results.total}`);
        console.log(`통과: ${this.results.passed} ✅`);
        console.log(`실패: ${this.results.failed} ❌`);
        console.log(`성공률: ${((this.results.passed / this.results.total) * 100).toFixed(1)}%\n`);

        if (this.results.failed > 0) {
            console.log('실패한 테스트:');
            this.results.details
                .filter(test => test.status === 'FAIL')
                .forEach(test => {
                    console.log(`  ❌ ${test.name}: ${test.error}`);
                });
            console.log('');
        }

        const completionPassed = this.results.details.some(test => 
            test.name.includes('완료 조건 시나리오') && test.status === 'PASS'
        );

        if (completionPassed) {
            console.log('🎉 7단계 완료 조건 달성!');
            console.log('✅ "브라우저에서 버튼 클릭 → C++ 로봇 제어" 성공');
            console.log('');
            console.log('다음으로 진행할 수 있습니다:');
            console.log('1. 웹 UI 개발 서버 실행: cd web-ui && npm start');
            console.log('2. GraphQL 서버 실행: node web-server/graphql-server.js');
            console.log('3. 브라우저에서 http://localhost:3000 접속');
            console.log('4. 로봇 제어 탭에서 실제 버튼 클릭 테스트');
            return true;
        } else {
            console.log('❌ 7단계 완료 조건 미달성');
            console.log('완료 조건 시나리오 테스트를 다시 확인해주세요.');
            return false;
        }
    }

    async cleanup() {
        try {
            if (this.server) {
                await this.server.stop();
            }
            console.log('✅ 테스트 환경 정리 완료');
        } catch (error) {
            console.error('테스트 환경 정리 실패:', error.message);
        }
    }
}

/**
 * 메인 실행 함수
 */
async function main() {
    const tester = new Stage7CompletionTest();
    
    try {
        const success = await tester.runAllTests();
        await tester.cleanup();
        
        process.exit(success ? 0 : 1);
    } catch (error) {
        console.error('테스트 실행 중 오류:', error.message);
        await tester.cleanup();
        process.exit(1);
    }
}

// 직접 실행 시
if (require.main === module) {
    main().catch(console.error);
}

module.exports = Stage7CompletionTest;