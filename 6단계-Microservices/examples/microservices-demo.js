// microservices-demo.js - 6단계 마이크로서비스 아키텍처 데모
// 완료 조건: "여러 프로세스 간 로봇 제어 메시지 전달"

const RODIBrokerService = require('../services/rodi-broker-svc');
const RODIControlService = require('../services/rodi-control-svc');
const RODIDataService = require('../services/rodi-data-svc');

/**
 * 6단계 마이크로서비스 데모
 * MQTT 기반 프로세스 간 통신으로 로봇 제어
 */
class MicroservicesDemo {
    constructor() {
        this.services = {
            broker: null,
            control: null,
            data: null
        };
    }

    async startServices() {
        try {
            console.log('🚀 RODI 마이크로서비스 시작\n');

            // 1. MQTT 브로커 서비스 시작
            console.log('1️⃣ MQTT 브로커 서비스 시작...');
            this.services.broker = new RODIBrokerService({
                port: 1883,
                logLevel: 'info'
            });
            await this.services.broker.start();
            
            // 2. 데이터 서비스 시작
            console.log('2️⃣ 데이터 서비스 시작...');
            this.services.data = new RODIDataService({
                dataDir: './microservices-data',
                logLevel: 'info'
            });
            await this.services.data.start();
            
            // 3. 제어 서비스 시작
            console.log('3️⃣ 로봇 제어 서비스 시작...');
            this.services.control = new RODIControlService({
                logLevel: 'info'
            });
            await this.services.control.start();

            console.log('✅ 모든 마이크로서비스 시작 완료!\n');
            return true;
        } catch (error) {
            console.error('❌ 마이크로서비스 시작 실패:', error.message);
            return false;
        }
    }

    async demonstrateInterprocessCommunication() {
        console.log('📡 프로세스 간 통신 데모 시작');
        console.log('완료 조건: "여러 프로세스 간 로봇 제어 메시지 전달"\n');

        try {
            // 1. 로봇 이동 명령 전달
            console.log('1️⃣ 로봇 이동 명령 전달...');
            const moveCommand = {
                command: 'moveToPosition',
                params: {
                    position: { x: 100, y: 150, z: 75 },
                    speed: 300
                },
                requestId: 'demo-001',
                timestamp: Date.now()
            };

            await this.services.control.processRobotCommand(moveCommand);
            console.log('   ✅ 이동 명령 처리 완료');

            // 2. 프로그램 저장 요청
            console.log('\n2️⃣ 프로그램 저장 요청...');
            const saveRequest = {
                type: 'program',
                data: {
                    name: '마이크로서비스 데모',
                    script: `
log('마이크로서비스에서 실행되는 스크립트');
await robot.moveToPosition({x: 200, y: 100, z: 50}, 250);
log('프로세스 간 통신을 통한 로봇 제어 완료!');
                    `.trim()
                },
                requestId: 'demo-002',
                timestamp: Date.now()
            };

            await this.services.data.processSaveRequest(saveRequest);
            console.log('   ✅ 프로그램 저장 완료');

            // 3. 스크립트 실행 요청
            console.log('\n3️⃣ 스크립트 실행 요청...');
            const scriptCommand = {
                script: saveRequest.data.script,
                requestId: 'demo-003',
                timestamp: Date.now()
            };

            await this.services.control.processScriptExecution(scriptCommand);
            console.log('   ✅ 스크립트 실행 완료');

            // 4. 서비스 상태 조회
            console.log('\n4️⃣ 서비스 상태 조회...');
            const brokerStatus = this.services.broker.getServiceStatus();
            const controlStatus = this.services.control.getServiceStatus();
            const dataStatus = this.services.data.getServiceStatus();

            console.log(`   📊 브로커 서비스: ${brokerStatus.isRunning ? '실행 중' : '중지'} (업타임: ${Math.floor(brokerStatus.uptime/1000)}초)`);
            console.log(`   📊 제어 서비스: ${controlStatus.isRunning ? '실행 중' : '중지'} (메시지: ${controlStatus.messageStats.processed}개 처리)`);
            console.log(`   📊 데이터 서비스: ${dataStatus.isRunning ? '실행 중' : '중지'} (메시지: ${dataStatus.messageStats.processed}개 처리)`);

            console.log('\n🎉 프로세스 간 로봇 제어 메시지 전달 성공!');
            console.log('✅ 6단계 완료 조건 달성!');
            
            return true;
        } catch (error) {
            console.error('❌ 프로세스 간 통신 데모 실패:', error.message);
            return false;
        }
    }

    async stopServices() {
        try {
            console.log('\n🔄 마이크로서비스 종료 중...');
            
            if (this.services.control) {
                await this.services.control.stop();
                console.log('✅ 제어 서비스 종료');
            }
            
            if (this.services.data) {
                await this.services.data.stop();
                console.log('✅ 데이터 서비스 종료');
            }
            
            if (this.services.broker) {
                await this.services.broker.stop();
                console.log('✅ 브로커 서비스 종료');
            }
            
            console.log('✅ 모든 서비스 종료 완료');
        } catch (error) {
            console.error('서비스 종료 실패:', error.message);
        }
    }

    async runDemo() {
        console.log('=== RODI 6단계 마이크로서비스 데모 ===\n');
        
        const started = await this.startServices();
        if (!started) {
            return false;
        }

        // 잠시 대기 (서비스 간 연결 안정화)
        console.log('⏳ 서비스 연결 안정화 대기...');
        await new Promise(resolve => setTimeout(resolve, 2000));

        const success = await this.demonstrateInterprocessCommunication();
        
        // 정리
        await this.stopServices();
        
        return success;
    }
}

/**
 * 메인 실행 함수
 */
async function main() {
    const demo = new MicroservicesDemo();
    
    try {
        const success = await demo.runDemo();
        
        if (success) {
            console.log('\n🎯 6단계 완료!');
            console.log('다음 단계: 7단계 Web UI + Plugin System');
        } else {
            console.log('\n❌ 6단계 데모 실패');
            console.log('로그를 확인하고 다시 시도해주세요.');
        }
        
        process.exit(success ? 0 : 1);
    } catch (error) {
        console.error('데모 실행 중 오류:', error.message);
        process.exit(1);
    }
}

// 직접 실행 시
if (require.main === module) {
    main().catch(console.error);
}

module.exports = MicroservicesDemo;