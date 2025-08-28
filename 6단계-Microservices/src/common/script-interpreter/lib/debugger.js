// debugger.js - RODI 스크립트 디버거
// 스크립트 실행 과정의 단계별 디버깅 및 모니터링

/**
 * 스크립트 디버거
 * 파싱, 분석, 실행 단계별 상세 로깅 및 모니터링
 */
class ScriptDebugger {
    constructor(options = {}) {
        this.options = {
            enabled: options.enabled !== false,
            logLevel: options.logLevel || 'info', // 'debug', 'info', 'warn', 'error'
            maxLogEntries: options.maxLogEntries || 100,
            logger: options.logger || console,
            ...options
        };
        
        // 디버그 로그 저장
        this.debugLogs = [];
        this.executionTrace = [];
        
        // 현재 디버깅 세션
        this.currentSession = null;
    }
    
    /**
     * 파싱 결과 로깅
     * @param {Object} parseResult - 파싱 결과
     */
    logParseResult(parseResult) {
        if (!this.options.enabled) return;
        
        const logEntry = {
            timestamp: new Date().toISOString(),
            phase: 'parsing',
            success: parseResult.success,
            data: {
                nodeCount: parseResult.nodeCount,
                complexity: parseResult.complexity,
                parseTime: parseResult.parseTime,
                functions: parseResult.functions || [],
                variables: parseResult.variables || [],
                robotAPICalls: parseResult.robotAPICalls || []
            }
        };
        
        if (!parseResult.success) {
            logEntry.error = parseResult.error;
        }
        
        this._addLogEntry(logEntry);
        
        this.options.logger.info('[Script Debugger] 파싱 결과:');
        this.options.logger.info(`  - 노드 수: ${parseResult.nodeCount}`);
        this.options.logger.info(`  - 복잡도: ${parseResult.complexity}`);
        this.options.logger.info(`  - 파싱 시간: ${parseResult.parseTime}ms`);
        
        if (parseResult.functions && parseResult.functions.length > 0) {
            this.options.logger.info(`  - 함수: ${parseResult.functions.map(f => f.name).join(', ')}`);
        }
        
        if (parseResult.robotAPICalls && parseResult.robotAPICalls.length > 0) {
            this.options.logger.info(`  - Robot API 호출: ${parseResult.robotAPICalls.map(c => c.function).join(', ')}`);
        }
    }
    
    /**
     * 분석 결과 로깅
     * @param {Object} analysisResult - 의미 분석 결과
     */
    logAnalysisResult(analysisResult) {
        if (!this.options.enabled) return;
        
        const logEntry = {
            timestamp: new Date().toISOString(),
            phase: 'analysis',
            data: {
                functionCount: analysisResult.functionCount,
                variableCount: analysisResult.variableCount,
                asyncOperationCount: analysisResult.asyncOperationCount,
                robotAPICallCount: analysisResult.robotAPICallCount,
                complexity: analysisResult.complexity,
                estimatedExecutionTime: analysisResult.estimatedExecutionTime,
                potentialIssues: analysisResult.potentialIssues || []
            }
        };
        
        this._addLogEntry(logEntry);
        
        this.options.logger.info('[Script Debugger] 의미 분석 결과:');
        this.options.logger.info(`  - 함수 수: ${analysisResult.functionCount}`);
        this.options.logger.info(`  - 변수 수: ${analysisResult.variableCount}`);
        this.options.logger.info(`  - 비동기 작업: ${analysisResult.asyncOperationCount}`);
        this.options.logger.info(`  - Robot API 호출: ${analysisResult.robotAPICallCount}`);
        this.options.logger.info(`  - 추정 실행 시간: ${analysisResult.estimatedExecutionTime}ms`);
        
        if (analysisResult.potentialIssues && analysisResult.potentialIssues.length > 0) {
            this.options.logger.warn('[Script Debugger] 잠재적 문제:');
            analysisResult.potentialIssues.forEach(issue => {
                this.options.logger.warn(`  - ${issue.type}: ${issue.message} (line: ${issue.line})`);
            });
        }
    }
    
    /**
     * 실행 시작 로깅
     * @param {Object} executionContext - 실행 컨텍스트
     */
    startExecution(executionContext) {
        if (!this.options.enabled) return;
        
        this.currentSession = {
            id: Date.now(),
            startTime: executionContext.startTime,
            ast: executionContext.ast,
            debugMode: executionContext.debugMode,
            steps: []
        };
        
        const logEntry = {
            timestamp: new Date().toISOString(),
            phase: 'execution_start',
            sessionId: this.currentSession.id,
            data: {
                astType: executionContext.ast.type,
                bodyLength: executionContext.ast.body ? executionContext.ast.body.length : 0,
                debugMode: executionContext.debugMode
            }
        };
        
        this._addLogEntry(logEntry);
        
        this.options.logger.info(`[Script Debugger] 실행 시작 (세션 ID: ${this.currentSession.id})`);
        this.options.logger.info(`  - AST 타입: ${executionContext.ast.type}`);
        
        if (executionContext.ast.body) {
            this.options.logger.info(`  - Statement 수: ${executionContext.ast.body.length}`);
        }
    }
    
    /**
     * 실행 단계 로깅
     * @param {string} stepType - 단계 타입
     * @param {Object} stepData - 단계 데이터
     */
    logExecutionStep(stepType, stepData) {
        if (!this.options.enabled || !this.currentSession) return;
        
        const step = {
            timestamp: new Date().toISOString(),
            type: stepType,
            data: stepData,
            executionTime: Date.now() - this.currentSession.startTime
        };
        
        this.currentSession.steps.push(step);
        
        if (this.options.logLevel === 'debug') {
            this.options.logger.debug(`[Script Debugger] 실행 단계: ${stepType}`, stepData);
        }
    }
    
    /**
     * 실행 완료 로깅
     * @param {Object} executionResult - 실행 결과
     */
    endExecution(executionResult) {
        if (!this.options.enabled || !this.currentSession) return;
        
        const sessionDuration = Date.now() - this.currentSession.startTime;
        
        const logEntry = {
            timestamp: new Date().toISOString(),
            phase: 'execution_end',
            sessionId: this.currentSession.id,
            success: executionResult.success,
            data: {
                executionTime: executionResult.executionTime,
                sessionDuration: sessionDuration,
                stepCount: this.currentSession.steps.length,
                variableCount: executionResult.variableCount
            }
        };
        
        if (!executionResult.success) {
            logEntry.error = executionResult.error;
        }
        
        this._addLogEntry(logEntry);
        
        this.options.logger.info(`[Script Debugger] 실행 완료 (세션 ID: ${this.currentSession.id})`);
        this.options.logger.info(`  - 결과: ${executionResult.success ? '성공' : '실패'}`);
        this.options.logger.info(`  - 실행 시간: ${executionResult.executionTime}ms`);
        this.options.logger.info(`  - 실행 단계: ${this.currentSession.steps.length}`);
        
        if (executionResult.variableCount > 0) {
            this.options.logger.info(`  - 생성된 변수: ${executionResult.variableCount}개`);
        }
        
        if (!executionResult.success) {
            this.options.logger.error(`  - 오류: ${executionResult.error}`);
        }
        
        // 실행 추적에 세션 추가
        this.executionTrace.push({
            sessionId: this.currentSession.id,
            success: executionResult.success,
            duration: sessionDuration,
            steps: this.currentSession.steps.length,
            timestamp: new Date().toISOString()
        });
        
        // 추적 기록 제한
        if (this.executionTrace.length > 20) {
            this.executionTrace.shift();
        }
        
        this.currentSession = null;
    }
    
    /**
     * 로그 엔트리 추가
     * @param {Object} logEntry - 로그 엔트리
     */
    _addLogEntry(logEntry) {
        this.debugLogs.push(logEntry);
        
        // 로그 개수 제한
        if (this.debugLogs.length > this.options.maxLogEntries) {
            this.debugLogs.shift();
        }
    }
    
    /**
     * 디버그 리포트 생성
     * @returns {Object} 디버그 리포트
     */
    generateDebugReport() {
        const report = {
            summary: {
                totalSessions: this.executionTrace.length,
                successfulSessions: this.executionTrace.filter(t => t.success).length,
                failedSessions: this.executionTrace.filter(t => t.failed).length,
                averageDuration: this._calculateAverageDuration(),
                totalLogEntries: this.debugLogs.length
            },
            recentSessions: this.executionTrace.slice(-5),
            recentLogs: this.debugLogs.slice(-10),
            statistics: this._generateStatistics(),
            timestamp: new Date().toISOString()
        };
        
        return report;
    }
    
    /**
     * 평균 실행 시간 계산
     * @returns {number} 평균 실행 시간 (ms)
     */
    _calculateAverageDuration() {
        if (this.executionTrace.length === 0) return 0;
        
        const totalDuration = this.executionTrace.reduce((sum, trace) => sum + trace.duration, 0);
        return Math.round(totalDuration / this.executionTrace.length);
    }
    
    /**
     * 통계 생성
     * @returns {Object} 실행 통계
     */
    _generateStatistics() {
        const stats = {
            phaseDistribution: {},
            errorTypes: {},
            complexityDistribution: {},
            robotAPIUsage: 0
        };
        
        this.debugLogs.forEach(log => {
            // 단계별 분포
            if (!stats.phaseDistribution[log.phase]) {
                stats.phaseDistribution[log.phase] = 0;
            }
            stats.phaseDistribution[log.phase]++;
            
            // 에러 타입 분포
            if (log.error) {
                const errorType = this._categorizeError(log.error);
                if (!stats.errorTypes[errorType]) {
                    stats.errorTypes[errorType] = 0;
                }
                stats.errorTypes[errorType]++;
            }
            
            // Robot API 사용량
            if (log.data && log.data.robotAPICallCount) {
                stats.robotAPIUsage += log.data.robotAPICallCount;
            }
        });
        
        return stats;
    }
    
    /**
     * 에러 분류
     * @param {string} errorMessage - 에러 메시지
     * @returns {string} 에러 카테고리
     */
    _categorizeError(errorMessage) {
        const message = errorMessage.toLowerCase();
        
        if (message.includes('syntax') || message.includes('parsing')) {
            return 'syntax_error';
        } else if (message.includes('timeout') || message.includes('시간')) {
            return 'timeout_error';
        } else if (message.includes('robot') || message.includes('api')) {
            return 'robot_api_error';
        } else if (message.includes('undefined') || message.includes('not defined')) {
            return 'reference_error';
        } else {
            return 'runtime_error';
        }
    }
    
    /**
     * 현재 디버깅 상태 조회
     * @returns {Object} 디버깅 상태
     */
    getDebugStatus() {
        return {
            enabled: this.options.enabled,
            currentSession: this.currentSession ? {
                id: this.currentSession.id,
                duration: Date.now() - this.currentSession.startTime,
                steps: this.currentSession.steps.length
            } : null,
            totalLogs: this.debugLogs.length,
            totalSessions: this.executionTrace.length,
            lastActivity: this.debugLogs.length > 0 ? 
                         this.debugLogs[this.debugLogs.length - 1].timestamp : null
        };
    }
    
    /**
     * 디버그 로그 클리어
     */
    clearLogs() {
        this.debugLogs = [];
        this.executionTrace = [];
        this.currentSession = null;
        
        this.options.logger.info('[Script Debugger] 로그 클리어됨');
    }
    
    /**
     * 디버거 설정 업데이트
     * @param {Object} newOptions - 새로운 설정
     */
    updateOptions(newOptions) {
        this.options = { ...this.options, ...newOptions };
        this.options.logger.info('[Script Debugger] 설정 업데이트됨');
    }
}

module.exports = ScriptDebugger;