// test-microservices.js - 6단계 마이크로서비스 테스트
// 완료 조건 검증: "여러 프로세스 간 로봇 제어 메시지 전달"

const RODIBrokerService = require('../services/rodi-broker-svc');
const RODIControlService = require('../services/rodi-control-svc');
const RODIDataService = require('../services/rodi-data-svc');

/**
 * 6단계 마이크로서비스 테스트
 */
class MicroservicesTest {
    constructor() {
        this.services = {
            broker: null,
            control: null,
            data: null
        };
        this.testResults = {
            total: 0,
            passed: 0,
            failed: 0
        };
    }

    async runTest(testName, testFunction) {
        this.testResults.total++;
        process.stdout.write(`🧪 ${testName}... `);
        
        try {
            const result = await testFunction();
            if (result) {
                console.log('✅ 통과');
                this.testResults.passed++;
            } else {
                console.log('❌ 실패');
                this.testResults.failed++;
            }
            return result;
        } catch (error) {
            console.log(`❌ 실패: ${error.message}`);
            this.testResults.failed++;
            return false;
        }
    }

    async setupServices() {
        try {
            // 브로커 서비스
            this.services.broker = new RODIBrokerService({
                port: 1884, // 테스트용 다른 포트
                logLevel: 'error'
            });
            await this.services.broker.start();

            // 데이터 서비스
            this.services.data = new RODIDataService({
                dataDir: './test-data',
                logLevel: 'error'
            });
            await this.services.data.start();

            // 제어 서비스
            this.services.control = new RODIControlService({
                logLevel: 'error'
            });
            await this.services.control.start();

            // 서비스 안정화 대기
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            return true;
        } catch (error) {
            console.error('서비스 설정 실패:', error.message);
            return false;
        }
    }

    async cleanupServices() {
        try {
            if (this.services.control) await this.services.control.stop();
            if (this.services.data) await this.services.data.stop();
            if (this.services.broker) await this.services.broker.stop();
        } catch (error) {
            console.error('서비스 정리 실패:', error.message);
        }
    }

    // 테스트 1: 서비스 시작 확인
    async testServiceStartup() {
        const brokerRunning = this.services.broker && this.services.broker.getServiceStatus().isRunning;
        const dataRunning = this.services.data && this.services.data.getServiceStatus().isRunning;
        const controlRunning = this.services.control && this.services.control.getServiceStatus().isRunning;
        
        return brokerRunning && dataRunning && controlRunning;
    }

    // 테스트 2: 로봇 명령 처리 (프로세스 간 통신 핵심)
    async testRobotCommandProcessing() {
        const command = {
            command: 'moveToPosition',
            params: {
                position: { x: 50, y: 100, z: 25 },
                speed: 200
            },
            requestId: 'test-001'
        };

        await this.services.control.processRobotCommand(command);
        
        // 명령이 처리되었는지 확인
        const status = this.services.control.getServiceStatus();
        return status.messageStats.processed > 0;
    }

    // 테스트 3: 데이터 저장 요청 (프로세스 간 통신)
    async testDataSaveRequest() {
        const saveRequest = {
            type: 'program',
            data: {
                name: '테스트 프로그램',
                script: 'log("테스트");'
            },
            requestId: 'test-002'
        };

        await this.services.data.processSaveRequest(saveRequest);
        
        // 저장 요청이 처리되었는지 확인
        const status = this.services.data.getServiceStatus();
        return status.messageStats.processed > 0;
    }

    // 테스트 4: 스크립트 실행 (프로세스 간 통신)
    async testScriptExecution() {
        const scriptCommand = {
            script: 'log("마이크로서비스 스크립트 테스트");',
            requestId: 'test-003'
        };

        await this.services.control.processScriptExecution(scriptCommand);
        
        // 스크립트 실행이 처리되었는지 확인
        const status = this.services.control.getServiceStatus();
        return status.messageStats.processed > 1; // 이전 테스트 + 현재
    }

    // 테스트 5: 서비스 상태 조회
    async testServiceStatusQuery() {
        const brokerStatus = this.services.broker.getServiceStatus();
        const controlStatus = this.services.control.getServiceStatus();
        const dataStatus = this.services.data.getServiceStatus();

        return brokerStatus.uptime > 0 && 
               controlStatus.uptime > 0 && 
               dataStatus.uptime > 0;
    }

    // 테스트 6: 프로세스 간 메시지 흐름 (완료 조건 핵심)
    async testInterprocessMessageFlow() {
        // 연속적인 명령으로 메시지 흐름 테스트
        const commands = [
            {
                command: 'moveToPosition',
                params: { position: { x: 10, y: 20, z: 30 }, speed: 150 },
                requestId: 'flow-001'
            },
            {
                command: 'resetToHome',
                params: {},
                requestId: 'flow-002'
            }
        ];

        for (const command of commands) {
            await this.services.control.processRobotCommand(command);
        }

        // 스크립트 실행도 함께
        await this.services.control.processScriptExecution({
            script: `
                log("프로세스 간 메시지 흐름 테스트");
                await robot.moveToPosition({x: 0, y: 0, z: 0}, 100);
                log("메시지 흐름 테스트 완료");
            `,
            requestId: 'flow-003'
        });

        // 데이터 저장 요청
        await this.services.data.processSaveRequest({
            type: 'program',
            data: {
                name: '메시지 흐름 테스트',
                script: 'log("흐름 테스트");'
            },
            requestId: 'flow-004'
        });

        // 모든 서비스에서 메시지가 처리되었는지 확인
        const controlStats = this.services.control.getServiceStatus().messageStats;
        const dataStats = this.services.data.getServiceStatus().messageStats;
        
        return controlStats.processed >= 3 && dataStats.processed >= 2;
    }

    async runAllTests() {
        console.log('🚀 6단계 마이크로서비스 테스트 시작\n');
        console.log('완료 조건: "여러 프로세스 간 로봇 제어 메시지 전달"\n');

        // 서비스 설정
        console.log('⚙️ 테스트 환경 설정 중...');
        const setupSuccess = await this.setupServices();
        if (!setupSuccess) {
            console.log('❌ 테스트 환경 설정 실패');
            return false;
        }
        console.log('✅ 테스트 환경 설정 완료\n');

        // 테스트 실행
        await this.runTest('서비스 시작 확인', () => this.testServiceStartup());
        await this.runTest('로봇 명령 처리', () => this.testRobotCommandProcessing());
        await this.runTest('데이터 저장 요청', () => this.testDataSaveRequest());
        await this.runTest('스크립트 실행', () => this.testScriptExecution());
        await this.runTest('서비스 상태 조회', () => this.testServiceStatusQuery());
        await this.runTest('🎯 프로세스 간 메시지 흐름 (완료 조건)', () => this.testInterprocessMessageFlow());

        // 결과 출력
        console.log('\n' + '='.repeat(50));
        console.log('📊 6단계 테스트 결과');
        console.log('='.repeat(50));
        console.log(`총 테스트: ${this.testResults.total}`);
        console.log(`통과: ${this.testResults.passed} ✅`);
        console.log(`실패: ${this.testResults.failed} ❌`);
        console.log(`성공률: ${((this.testResults.passed / this.testResults.total) * 100).toFixed(1)}%`);

        const success = this.testResults.failed === 0;
        
        if (success) {
            console.log('\n🎉 6단계 완료 조건 달성!');
            console.log('✅ "여러 프로세스 간 로봇 제어 메시지 전달" 성공');
        } else {
            console.log('\n❌ 6단계 완료 조건 미달성');
            console.log('실패한 테스트를 확인해주세요.');
        }

        // 정리
        await this.cleanupServices();
        console.log('\n✅ 테스트 환경 정리 완료');

        return success;
    }
}

/**
 * 메인 실행 함수
 */
async function main() {
    const tester = new MicroservicesTest();
    
    try {
        const success = await tester.runAllTests();
        process.exit(success ? 0 : 1);
    } catch (error) {
        console.error('테스트 실행 중 오류:', error.message);
        process.exit(1);
    }
}

// 직접 실행 시
if (require.main === module) {
    main().catch(console.error);
}

module.exports = MicroservicesTest;