// graphql-server.js - RODI GraphQL API 서버
// 웹 UI와 마이크로서비스 간 GraphQL 통신 중개

const express = require('express');
const { ApolloServer } = require('apollo-server-express');
const { gql } = require('apollo-server-express');
const cors = require('cors');
const winston = require('winston');

// 마이크로서비스들 로드
const RODIBrokerService = require('../services/rodi-broker-svc');
const RODIControlService = require('../services/rodi-control-svc');
const RODIDataService = require('../services/rodi-data-svc');
const PluginManager = require('./plugin-manager');

/**
 * GraphQL 스키마 정의
 */
const typeDefs = gql`
  # 로봇 위치 타입
  type Position {
    x: Float!
    y: Float!
    z: Float!
  }
  
  # 로봇 상태 타입
  type RobotStatus {
    status: String!
    progress: Float!
    position: Position!
    isMoving: Boolean!
  }
  
  # 스크립트 실행 결과 타입
  type ScriptExecutionResult {
    success: Boolean!
    executionTime: Int!
    error: String
    logs: [String!]!
  }
  
  # 프로그램 타입
  type Program {
    id: String!
    name: String!
    script: String!
    createdAt: String!
    updatedAt: String!
  }
  
  # 마이크로서비스 상태 타입
  type ServiceStatus {
    serviceName: String!
    isRunning: Boolean!
    uptime: Int!
    messageStats: MessageStats!
  }
  
  type MessageStats {
    received: Int!
    processed: Int!
    errors: Int!
  }
  
  # 플러그인 타입
  type Plugin {
    id: String!
    name: String!
    version: String!
    description: String!
    enabled: Boolean!
  }
  
  # 입력 타입들
  input PositionInput {
    x: Float!
    y: Float!
    z: Float!
  }
  
  input ProgramInput {
    name: String!
    script: String!
  }
  
  # 쿼리 타입
  type Query {
    # 로봇 관련 쿼리
    robotStatus: RobotStatus!
    robotPosition: Position!
    
    # 프로그램 관련 쿼리
    programs: [Program!]!
    program(id: String!): Program
    
    # 서비스 상태 쿼리
    serviceStatuses: [ServiceStatus!]!
    
    # 플러그인 쿼리
    plugins: [Plugin!]!
    
    # 시스템 정보
    systemInfo: SystemInfo!
  }
  
  type SystemInfo {
    version: String!
    uptime: Int!
    nodeVersion: String!
    platform: String!
  }
  
  # 뮤테이션 타입
  type Mutation {
    # 로봇 제어 명령
    moveRobotToPosition(position: PositionInput!, speed: Int): Boolean!
    homeRobot: Boolean!
    stopRobot: Boolean!
    
    # 스크립트 실행
    executeScript(script: String!): ScriptExecutionResult!
    
    # 프로그램 관리
    saveProgram(program: ProgramInput!): Program!
    deleteProgram(id: String!): Boolean!
    
    # 플러그인 관리
    enablePlugin(id: String!): Boolean!
    disablePlugin(id: String!): Boolean!
  }
  
  # 구독 타입 (실시간 업데이트)
  type Subscription {
    robotPositionChanged: Position!
    robotStatusChanged: RobotStatus!
    scriptExecutionCompleted: ScriptExecutionResult!
  }
`;

/**
 * GraphQL 서버 클래스
 */
class RODIGraphQLServer {
    constructor(options = {}) {
        this.options = {
            port: options.port || 4000,
            logLevel: options.logLevel || 'info',
            enablePlayground: options.enablePlayground !== false,
            ...options
        };
        
        this.app = null;
        this.server = null;
        this.httpServer = null;
        
        // 마이크로서비스 참조
        this.services = {
            broker: null,
            control: null,
            data: null,
            plugins: null
        };
        
        // 로거 설정
        this.logger = winston.createLogger({
            level: this.options.logLevel,
            format: winston.format.combine(
                winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
                winston.format.printf(info => {
                    return `[${info.timestamp}] [GraphQL] ${info.level.toUpperCase()}: ${info.message}`;
                })
            ),
            transports: [
                new winston.transports.Console(),
                new winston.transports.File({ filename: 'graphql-server.log' })
            ]
        });
        
        // 구독용 이벤트 에미터
        this.pubsub = new (require('eventemitter3'))();
    }
    
    /**
     * GraphQL 리졸버 정의
     */
    createResolvers() {
        return {
            Query: {
                // 로봇 상태 조회
                robotStatus: async () => {
                    if (!this.services.control) {
                        throw new Error('제어 서비스가 연결되지 않았습니다.');
                    }
                    
                    try {
                        // Mock 로봇 상태 반환 (실제로는 제어 서비스에서 조회)
                        return {
                            status: 'IDLE',
                            progress: 0,
                            position: { x: 0, y: 0, z: 0 },
                            isMoving: false
                        };
                    } catch (error) {
                        this.logger.error('로봇 상태 조회 실패:', error.message);
                        throw error;
                    }
                },
                
                robotPosition: async () => {
                    // Mock 위치 반환
                    return { x: 0, y: 0, z: 0 };
                },
                
                // 프로그램 목록 조회
                programs: async () => {
                    if (!this.services.data) {
                        return [];
                    }
                    
                    try {
                        // Mock 프로그램 목록 반환
                        return [
                            {
                                id: 'demo-001',
                                name: '데모 프로그램',
                                script: 'log("Hello from GraphQL!");',
                                createdAt: new Date().toISOString(),
                                updatedAt: new Date().toISOString()
                            }
                        ];
                    } catch (error) {
                        this.logger.error('프로그램 목록 조회 실패:', error.message);
                        return [];
                    }
                },
                
                program: async (_, { id }) => {
                    // Mock 개별 프로그램 반환
                    return {
                        id: id,
                        name: `프로그램 ${id}`,
                        script: `log("Program ${id} executed");`,
                        createdAt: new Date().toISOString(),
                        updatedAt: new Date().toISOString()
                    };
                },
                
                // 서비스 상태 조회
                serviceStatuses: async () => {
                    const statuses = [];
                    
                    if (this.services.broker) {
                        const status = this.services.broker.getServiceStatus();
                        statuses.push({
                            serviceName: 'rodi-broker-svc',
                            isRunning: status.isRunning,
                            uptime: status.uptime,
                            messageStats: {
                                received: 0,
                                processed: 0,
                                errors: 0
                            }
                        });
                    }
                    
                    if (this.services.control) {
                        const status = this.services.control.getServiceStatus();
                        statuses.push({
                            serviceName: 'rodi-control-svc',
                            isRunning: status.isRunning,
                            uptime: status.uptime,
                            messageStats: status.messageStats
                        });
                    }
                    
                    if (this.services.data) {
                        const status = this.services.data.getServiceStatus();
                        statuses.push({
                            serviceName: 'rodi-data-svc',
                            isRunning: status.isRunning,
                            uptime: status.uptime,
                            messageStats: status.messageStats
                        });
                    }
                    
                    return statuses;
                },
                
                // 플러그인 목록
                plugins: async () => {
                    try {
                        if (this.services.plugins) {
                            return this.services.plugins.getPlugins();
                        } else {
                            // Mock 플러그인 목록
                            return [
                                {
                                    id: 'demo-plugin',
                                    name: '데모 플러그인',
                                    version: '1.0.0',
                                    description: 'GraphQL 데모용 플러그인',
                                    enabled: true
                                }
                            ];
                        }
                    } catch (error) {
                        this.logger.error('플러그인 목록 조회 실패:', error.message);
                        throw error;
                    }
                },
                
                // 시스템 정보
                systemInfo: async () => {
                    return {
                        version: '7.0.0',
                        uptime: process.uptime() * 1000,
                        nodeVersion: process.version,
                        platform: process.platform
                    };
                }
            },
            
            Mutation: {
                // 로봇 이동 명령
                moveRobotToPosition: async (_, { position, speed = 300 }) => {
                    if (!this.services.control) {
                        throw new Error('제어 서비스가 연결되지 않았습니다.');
                    }
                    
                    try {
                        this.logger.info(`로봇 이동 명령: (${position.x}, ${position.y}, ${position.z}), 속도: ${speed}`);
                        
                        // 제어 서비스에 명령 전달
                        const command = {
                            command: 'moveToPosition',
                            params: { position, speed },
                            requestId: `graphql-${Date.now()}`
                        };
                        
                        await this.services.control.processRobotCommand(command);
                        
                        // 구독자들에게 위치 변경 알림
                        this.pubsub.emit('robotPositionChanged', position);
                        
                        return true;
                    } catch (error) {
                        this.logger.error('로봇 이동 실패:', error.message);
                        throw error;
                    }
                },
                
                // 홈 위치로 이동
                homeRobot: async () => {
                    if (!this.services.control) {
                        throw new Error('제어 서비스가 연결되지 않았습니다.');
                    }
                    
                    try {
                        this.logger.info('로봇 홈 이동 명령');
                        
                        const command = {
                            command: 'resetToHome',
                            params: {},
                            requestId: `graphql-home-${Date.now()}`
                        };
                        
                        await this.services.control.processRobotCommand(command);
                        
                        // 홈 위치로 알림
                        this.pubsub.emit('robotPositionChanged', { x: 0, y: 0, z: 0 });
                        
                        return true;
                    } catch (error) {
                        this.logger.error('로봇 홈 이동 실패:', error.message);
                        throw error;
                    }
                },
                
                // 로봇 정지
                stopRobot: async () => {
                    this.logger.info('로봇 정지 명령');
                    // 정지 로직 구현
                    return true;
                },
                
                // 스크립트 실행
                executeScript: async (_, { script }) => {
                    if (!this.services.control) {
                        throw new Error('제어 서비스가 연결되지 않았습니다.');
                    }
                    
                    try {
                        this.logger.info('스크립트 실행 요청');
                        
                        const command = {
                            script: script,
                            requestId: `graphql-script-${Date.now()}`
                        };
                        
                        await this.services.control.processScriptExecution(command);
                        
                        const result = {
                            success: true,
                            executionTime: 1500, // Mock 실행 시간
                            error: null,
                            logs: ['스크립트 실행 시작', '스크립트 완료']
                        };
                        
                        // 구독자들에게 실행 완료 알림
                        this.pubsub.emit('scriptExecutionCompleted', result);
                        
                        return result;
                    } catch (error) {
                        this.logger.error('스크립트 실행 실패:', error.message);
                        
                        const errorResult = {
                            success: false,
                            executionTime: 0,
                            error: error.message,
                            logs: ['스크립트 실행 시작', `오류: ${error.message}`]
                        };
                        
                        this.pubsub.emit('scriptExecutionCompleted', errorResult);
                        
                        return errorResult;
                    }
                },
                
                // 프로그램 저장
                saveProgram: async (_, { program }) => {
                    try {
                        this.logger.info(`프로그램 저장: ${program.name}`);
                        
                        const savedProgram = {
                            id: `program-${Date.now()}`,
                            name: program.name,
                            script: program.script,
                            createdAt: new Date().toISOString(),
                            updatedAt: new Date().toISOString()
                        };
                        
                        if (this.services.data) {
                            await this.services.data.processSaveRequest({
                                type: 'program',
                                data: savedProgram,
                                requestId: `graphql-save-${Date.now()}`
                            });
                        }
                        
                        return savedProgram;
                    } catch (error) {
                        this.logger.error('프로그램 저장 실패:', error.message);
                        throw error;
                    }
                },
                
                // 프로그램 삭제
                deleteProgram: async (_, { id }) => {
                    this.logger.info(`프로그램 삭제: ${id}`);
                    // 삭제 로직 구현
                    return true;
                },
                
                // 플러그인 활성화
                enablePlugin: async (_, { id }) => {
                    try {
                        this.logger.info(`플러그인 활성화: ${id}`);
                        
                        if (this.services.plugins) {
                            await this.services.plugins.togglePlugin(id, true);
                        }
                        
                        return true;
                    } catch (error) {
                        this.logger.error('플러그인 활성화 실패:', error.message);
                        throw error;
                    }
                },
                
                // 플러그인 비활성화
                disablePlugin: async (_, { id }) => {
                    try {
                        this.logger.info(`플러그인 비활성화: ${id}`);
                        
                        if (this.services.plugins) {
                            await this.services.plugins.togglePlugin(id, false);
                        }
                        
                        return true;
                    } catch (error) {
                        this.logger.error('플러그인 비활성화 실패:', error.message);
                        throw error;
                    }
                }
            },
            
            Subscription: {
                robotPositionChanged: {
                    subscribe: () => this.pubsub.asyncIterator('robotPositionChanged')
                },
                
                robotStatusChanged: {
                    subscribe: () => this.pubsub.asyncIterator('robotStatusChanged')
                },
                
                scriptExecutionCompleted: {
                    subscribe: () => this.pubsub.asyncIterator('scriptExecutionCompleted')
                }
            }
        };
    }
    
    /**
     * 마이크로서비스들 연결
     */
    async connectToServices() {
        try {
            this.logger.info('마이크로서비스들 연결 중...');
            
            // 브로커 서비스 시작
            this.services.broker = new RODIBrokerService({
                port: 1887, // GraphQL용 다른 포트
                logLevel: 'warn'
            });
            await this.services.broker.start();
            
            // 데이터 서비스 시작
            this.services.data = new RODIDataService({
                dataDir: './graphql-data',
                logLevel: 'warn'
            });
            await this.services.data.start();
            
            // 제어 서비스 시작
            this.services.control = new RODIControlService({
                logLevel: 'warn'
            });
            await this.services.control.start();
            
            // 플러그인 매니저 시작
            this.services.plugins = new PluginManager();
            await this.services.plugins.createSamplePlugin();
            await this.services.plugins.loadAllPlugins();
            
            this.logger.info('모든 마이크로서비스 연결 완료');
            
        } catch (error) {
            this.logger.error('마이크로서비스 연결 실패:', error.message);
            throw error;
        }
    }
    
    /**
     * GraphQL 서버 시작
     */
    async start() {
        try {
            this.logger.info('GraphQL 서버 시작 중...');
            
            // Express 앱 생성
            this.app = express();
            
            // CORS 설정
            this.app.use(cors({
                origin: ['http://localhost:3000', 'http://localhost:3001'], // React 개발 서버
                credentials: true
            }));
            
            // Apollo Server 생성
            this.server = new ApolloServer({
                typeDefs,
                resolvers: this.createResolvers(),
                introspection: this.options.enablePlayground,
                playground: this.options.enablePlayground,
                context: ({ req }) => ({
                    // 컨텍스트에서 마이크로서비스 접근 가능
                    services: this.services,
                    logger: this.logger
                })
            });
            
            await this.server.start();
            
            // GraphQL 엔드포인트 설정
            this.server.applyMiddleware({ 
                app: this.app, 
                path: '/graphql',
                cors: false // 위에서 이미 설정했으므로
            });
            
            // 마이크로서비스들 연결
            await this.connectToServices();
            
            // HTTP 서버 시작
            this.httpServer = this.app.listen(this.options.port, () => {
                this.logger.info(`✅ GraphQL 서버 시작 완료: http://localhost:${this.options.port}${this.server.graphqlPath}`);
                
                if (this.options.enablePlayground) {
                    this.logger.info(`🎮 GraphQL Playground: http://localhost:${this.options.port}${this.server.graphqlPath}`);
                }
            });
            
            return true;
            
        } catch (error) {
            this.logger.error('GraphQL 서버 시작 실패:', error.message);
            return false;
        }
    }
    
    /**
     * 서버 중지
     */
    async stop() {
        try {
            this.logger.info('GraphQL 서버 중지 중...');
            
            // 마이크로서비스들 중지
            if (this.services.control) await this.services.control.stop();
            if (this.services.data) await this.services.data.stop();
            if (this.services.broker) await this.services.broker.stop();
            
            // Apollo 서버 중지
            if (this.server) {
                await this.server.stop();
            }
            
            // HTTP 서버 중지
            if (this.httpServer) {
                this.httpServer.close();
            }
            
            this.logger.info('✅ GraphQL 서버 중지 완료');
            
        } catch (error) {
            this.logger.error('GraphQL 서버 중지 실패:', error.message);
        }
    }
}

/**
 * 메인 실행 함수
 */
async function main() {
    console.log('=== RODI GraphQL 서버 시작 ===\n');
    
    const graphqlServer = new RODIGraphQLServer({
        port: 4000,
        logLevel: 'info',
        enablePlayground: true
    });
    
    const started = await graphqlServer.start();
    
    if (started) {
        console.log('GraphQL 서버가 성공적으로 시작되었습니다!');
        console.log('GraphQL Playground에서 쿼리를 테스트해보세요.');
    }
    
    // 종료 처리
    process.on('SIGINT', async () => {
        console.log('\nGraphQL 서버 종료 중...');
        await graphqlServer.stop();
        process.exit(0);
    });
}

// 직접 실행 시
if (require.main === module) {
    main().catch(console.error);
}

module.exports = RODIGraphQLServer;