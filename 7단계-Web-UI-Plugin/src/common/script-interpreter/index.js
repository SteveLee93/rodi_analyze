// index.js - RODI 5단계 Script Interpreter 메인 진입점
// JavaScript 스크립트 해석기 시스템

const ScriptParser = require('./lib/parser');
const ScriptInterpreter = require('./lib/interpreter');
const RobotScriptContext = require('./builtin/robot_context');
const ScriptDebugger = require('./lib/debugger');

/**
 * RODI Script Interpreter 통합 시스템
 * Esprima 기반 AST 파싱 + 로봇 전용 실행 환경
 */
class RODIScriptInterpreter {
    constructor(options = {}) {
        this.options = {
            enableDebugMode: options.enableDebugMode || false,
            enableRobotAPI: options.enableRobotAPI !== false, // 기본적으로 활성화
            allowAsyncExecution: options.allowAsyncExecution !== false,
            maxExecutionTime: options.maxExecutionTime || 30000, // 30초
            logger: options.logger || console,
            ...options
        };
        
        // 핵심 컴포넌트들
        this.parser = new ScriptParser({
            sourceType: 'script', // 'script' or 'module'
            ecmaVersion: 2018,
            logger: this.options.logger
        });
        
        this.interpreter = new ScriptInterpreter({
            maxExecutionTime: this.options.maxExecutionTime,
            allowAsyncExecution: this.options.allowAsyncExecution,
            logger: this.options.logger
        });
        
        this.robotContext = new RobotScriptContext({
            enableRobotAPI: this.options.enableRobotAPI,
            logger: this.options.logger
        });
        
        this.debugger = new ScriptDebugger({
            enabled: this.options.enableDebugMode,
            logger: this.options.logger
        });
        
        // 상태 관리
        this.isInitialized = false;
        this.currentScript = null;
        this.executionHistory = [];
    }
    
    /**
     * Script Interpreter 초기화
     */
    async initialize(dependencies = {}) {
        try {
            this.options.logger.info('[Script Interpreter] 초기화 시작...');
            
            // Robot Context 초기화 (Robot API 연결)
            if (this.options.enableRobotAPI) {
                await this.robotContext.initialize(dependencies.robotService || dependencies.robotAPI);
            }
            
            // Interpreter 초기화
            await this.interpreter.initialize();
            
            // 빌트인 컨텍스트 등록
            this.interpreter.setGlobalContext(this.robotContext.getGlobalContext());
            
            this.isInitialized = true;
            this.options.logger.info('[Script Interpreter] 초기화 완료');
            
            return true;
        } catch (error) {
            this.options.logger.error('[Script Interpreter] 초기화 실패:', error.message);
            return false;
        }
    }
    
    /**
     * JavaScript 스크립트 파싱
     * @param {string} scriptCode - JavaScript 코드
     * @returns {Object} AST 및 파싱 정보
     */
    parseScript(scriptCode) {
        if (!this.isInitialized) {
            throw new Error('Script Interpreter가 초기화되지 않았습니다');
        }
        
        try {
            this.options.logger.info('[Script Parser] 스크립트 파싱 시작');
            
            const parseResult = this.parser.parseScript(scriptCode);
            
            if (this.options.enableDebugMode) {
                this.debugger.logParseResult(parseResult);
            }
            
            this.options.logger.info(`[Script Parser] 파싱 완료 - ${parseResult.nodeCount}개 노드, ${parseResult.complexity} 복잡도`);
            
            return parseResult;
        } catch (error) {
            this.options.logger.error('[Script Parser] 파싱 실패:', error.message);
            throw error;
        }
    }
    
    /**
     * 스크립트 의미 분석 (Semantic Analysis)
     * @param {Object} parseResult - 파싱 결과
     * @returns {Object} 의미 분석 결과
     */
    analyzeScript(parseResult) {
        if (!parseResult || !parseResult.ast) {
            throw new Error('유효하지 않은 파싱 결과입니다');
        }
        
        try {
            this.options.logger.info('[Script Analyzer] 의미 분석 시작');
            
            const analysisResult = this.interpreter.analyzeAST(parseResult.ast);
            
            if (this.options.enableDebugMode) {
                this.debugger.logAnalysisResult(analysisResult);
            }
            
            this.options.logger.info(`[Script Analyzer] 분석 완료 - ${analysisResult.functionCount}개 함수, ${analysisResult.variableCount}개 변수`);
            
            return analysisResult;
        } catch (error) {
            this.options.logger.error('[Script Analyzer] 의미 분석 실패:', error.message);
            throw error;
        }
    }
    
    /**
     * 스크립트 실행
     * @param {Object} parseResult - 파싱 결과
     * @param {Object} analysisResult - 분석 결과
     * @returns {Object} 실행 결과
     */
    async executeScript(parseResult, analysisResult = null) {
        if (!parseResult || !parseResult.ast) {
            throw new Error('유효하지 않은 파싱 결과입니다');
        }
        
        try {
            this.options.logger.info('[Script Executor] 스크립트 실행 시작');
            
            // 실행 컨텍스트 준비
            const executionContext = {
                ast: parseResult.ast,
                analysis: analysisResult,
                startTime: Date.now(),
                debugMode: this.options.enableDebugMode
            };
            
            // 디버그 모드에서 단계별 실행
            if (this.options.enableDebugMode) {
                this.debugger.startExecution(executionContext);
            }
            
            // 스크립트 실행
            const executionResult = await this.interpreter.executeAST(parseResult.ast, {
                context: this.robotContext.getGlobalContext(),
                maxTime: this.options.maxExecutionTime,
                allowAsync: this.options.allowAsyncExecution
            });
            
            // 실행 기록 저장
            const historyEntry = {
                timestamp: new Date().toISOString(),
                script: parseResult.originalCode.substring(0, 100) + '...',
                result: executionResult,
                executionTime: Date.now() - executionContext.startTime,
                success: executionResult.success
            };
            
            this.executionHistory.push(historyEntry);
            
            // 최근 10개만 유지
            if (this.executionHistory.length > 10) {
                this.executionHistory.shift();
            }
            
            if (this.options.enableDebugMode) {
                this.debugger.endExecution(executionResult);
            }
            
            this.options.logger.info(`[Script Executor] 실행 완료 - ${executionResult.success ? '성공' : '실패'} (${historyEntry.executionTime}ms)`);
            
            return executionResult;
        } catch (error) {
            this.options.logger.error('[Script Executor] 실행 실패:', error.message);
            throw error;
        }
    }
    
    /**
     * 통합 스크립트 처리 (파싱 → 분석 → 실행)
     * @param {string} scriptCode - JavaScript 코드
     * @returns {Object} 전체 처리 결과
     */
    async runScript(scriptCode) {
        if (!this.isInitialized) {
            throw new Error('Script Interpreter가 초기화되지 않았습니다');
        }
        
        const startTime = Date.now();
        
        try {
            this.options.logger.info('[RODI Script] 스크립트 실행 시작');
            this.currentScript = scriptCode;
            
            // 1단계: 구문 분석 (Parsing)
            const parseResult = this.parseScript(scriptCode);
            
            // 2단계: 의미 분석 (Semantic Analysis)  
            const analysisResult = this.analyzeScript(parseResult);
            
            // 3단계: 실행 (Execution)
            const executionResult = await this.executeScript(parseResult, analysisResult);
            
            const totalTime = Date.now() - startTime;
            
            const result = {
                success: executionResult.success,
                parseResult,
                analysisResult,
                executionResult,
                totalExecutionTime: totalTime,
                timestamp: new Date().toISOString()
            };
            
            this.options.logger.info(`[RODI Script] 스크립트 처리 완료 - ${result.success ? '성공' : '실패'} (${totalTime}ms)`);
            
            return result;
        } catch (error) {
            const totalTime = Date.now() - startTime;
            
            this.options.logger.error('[RODI Script] 스크립트 처리 실패:', error.message);
            
            return {
                success: false,
                error: error.message,
                errorStack: error.stack,
                totalExecutionTime: totalTime,
                timestamp: new Date().toISOString()
            };
        }
    }
    
    /**
     * 로봇 컨텍스트 조회
     * @returns {Object} 로봇 API 상태
     */
    getRobotContext() {
        return this.robotContext.getStatus();
    }
    
    /**
     * 실행 기록 조회
     * @returns {Array} 최근 실행 기록
     */
    getExecutionHistory() {
        return [...this.executionHistory];
    }
    
    /**
     * Script Interpreter 상태 정보
     * @returns {Object} 상태 정보
     */
    getStatus() {
        return {
            isInitialized: this.isInitialized,
            enableDebugMode: this.options.enableDebugMode,
            enableRobotAPI: this.options.enableRobotAPI,
            executionHistoryCount: this.executionHistory.length,
            robotContext: this.robotContext.getStatus(),
            currentScript: this.currentScript ? this.currentScript.substring(0, 50) + '...' : null
        };
    }
    
    /**
     * 리소스 정리
     */
    async cleanup() {
        try {
            this.options.logger.info('[Script Interpreter] 리소스 정리 중...');
            
            if (this.robotContext) {
                await this.robotContext.cleanup();
            }
            
            if (this.interpreter) {
                await this.interpreter.cleanup();
            }
            
            this.executionHistory = [];
            this.currentScript = null;
            this.isInitialized = false;
            
            this.options.logger.info('[Script Interpreter] 리소스 정리 완료');
        } catch (error) {
            this.options.logger.error('[Script Interpreter] 리소스 정리 실패:', error.message);
        }
    }
}

module.exports = RODIScriptInterpreter;