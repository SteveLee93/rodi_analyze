// interpreter.js - RODI JavaScript AST 해석기
// AST를 실행하는 스크립트 인터프리터

/**
 * JavaScript AST 해석기
 * 파싱된 AST를 실제로 실행하는 시스템
 */
class ScriptInterpreter {
    constructor(options = {}) {
        this.options = {
            maxExecutionTime: options.maxExecutionTime || 30000, // 30초
            allowAsyncExecution: options.allowAsyncExecution !== false,
            enableSafeMode: options.enableSafeMode !== false,
            logger: options.logger || console,
            ...options
        };
        
        // 실행 컨텍스트
        this.globalContext = {};
        this.executionStack = [];
        this.isInitialized = false;
        
        // 실행 상태 관리
        this.currentExecution = null;
        this.executionCounter = 0;
    }
    
    /**
     * 해석기 초기화
     */
    async initialize() {
        try {
            this.options.logger.info('[Script Interpreter] 해석기 초기화 중...');
            
            // 안전한 실행 환경 설정
            if (this.options.enableSafeMode) {
                this._initializeSafeMode();
            }
            
            this.isInitialized = true;
            this.options.logger.info('[Script Interpreter] 해석기 초기화 완료');
            
        } catch (error) {
            this.options.logger.error('[Script Interpreter] 초기화 실패:', error.message);
            throw error;
        }
    }
    
    /**
     * 안전 모드 초기화
     */
    _initializeSafeMode() {
        // 위험한 함수들 비활성화
        const dangerousFunctions = [
            'eval', 'Function', 'setTimeout', 'setInterval', 'setImmediate',
            'process', 'require', '__dirname', '__filename', 'global'
        ];
        
        this.blacklistedFunctions = new Set(dangerousFunctions);
        this.options.logger.info('[Script Interpreter] 안전 모드 활성화');
    }
    
    /**
     * 글로벌 컨텍스트 설정
     * @param {Object} context - 글로벌 컨텍스트 객체
     */
    setGlobalContext(context) {
        this.globalContext = { ...context };
        this.options.logger.info('[Script Interpreter] 글로벌 컨텍스트 설정 완료');
    }
    
    /**
     * AST 의미 분석
     * @param {Object} ast - 파싱된 AST
     * @returns {Object} 분석 결과
     */
    analyzeAST(ast) {
        if (!ast) {
            throw new Error('유효하지 않은 AST입니다');
        }
        
        const analysis = {
            functionCount: 0,
            variableCount: 0,
            asyncOperationCount: 0,
            robotAPICallCount: 0,
            complexity: 1,
            estimatedExecutionTime: 0,
            potentialIssues: []
        };
        
        this._analyzeNode(ast, analysis);
        
        // 실행 시간 추정
        analysis.estimatedExecutionTime = this._estimateExecutionTime(analysis);
        
        return analysis;
    }
    
    /**
     * AST 노드 분석
     * @param {Object} node - AST 노드
     * @param {Object} analysis - 분석 결과 객체
     */
    _analyzeNode(node, analysis) {
        if (!node || typeof node !== 'object') return;
        
        switch (node.type) {
            case 'FunctionDeclaration':
            case 'FunctionExpression':
                analysis.functionCount++;
                break;
                
            case 'VariableDeclaration':
                if (node.declarations) {
                    analysis.variableCount += node.declarations.length;
                }
                break;
                
            case 'AwaitExpression':
                analysis.asyncOperationCount++;
                break;
                
            case 'CallExpression':
                if (node.callee && node.callee.name) {
                    const funcName = node.callee.name.toLowerCase();
                    if (funcName.includes('robot') || funcName.includes('move')) {
                        analysis.robotAPICallCount++;
                    }
                    
                    // 안전성 검사
                    if (this.options.enableSafeMode && this.blacklistedFunctions.has(node.callee.name)) {
                        analysis.potentialIssues.push({
                            type: 'security',
                            message: `위험한 함수 호출: ${node.callee.name}`,
                            line: node.loc ? node.loc.start.line : 'unknown'
                        });
                    }
                }
                break;
                
            case 'IfStatement':
            case 'WhileStatement':
            case 'ForStatement':
                analysis.complexity++;
                break;
        }
        
        // 자식 노드들 재귀 분석
        for (const key in node) {
            const child = node[key];
            if (Array.isArray(child)) {
                child.forEach(item => this._analyzeNode(item, analysis));
            } else if (child && typeof child === 'object') {
                this._analyzeNode(child, analysis);
            }
        }
    }
    
    /**
     * 실행 시간 추정
     * @param {Object} analysis - 분석 결과
     * @returns {number} 추정 실행 시간 (ms)
     */
    _estimateExecutionTime(analysis) {
        let estimatedTime = 0;
        
        // 기본 실행 시간
        estimatedTime += 50;
        
        // 함수 호출마다 추가 시간
        estimatedTime += analysis.functionCount * 10;
        
        // 로봇 API 호출마다 추가 시간 (비동기 작업)
        estimatedTime += analysis.robotAPICallCount * 100;
        
        // 비동기 작업마다 추가 시간
        estimatedTime += analysis.asyncOperationCount * 200;
        
        // 복잡도에 따른 추가 시간
        estimatedTime += analysis.complexity * 20;
        
        return Math.min(estimatedTime, this.options.maxExecutionTime);
    }
    
    /**
     * AST 실행
     * @param {Object} ast - 실행할 AST
     * @param {Object} options - 실행 옵션
     * @returns {Object} 실행 결과
     */
    async executeAST(ast, options = {}) {
        if (!this.isInitialized) {
            throw new Error('Script Interpreter가 초기화되지 않았습니다');
        }
        
        const executionId = ++this.executionCounter;
        const startTime = Date.now();
        
        // 실행 컨텍스트 설정
        const executionContext = {
            id: executionId,
            ast: ast,
            globalContext: options.context || this.globalContext,
            maxTime: options.maxTime || this.options.maxExecutionTime,
            allowAsync: options.allowAsync !== false,
            variables: new Map(),
            result: null,
            error: null,
            startTime: startTime
        };
        
        this.currentExecution = executionContext;
        
        try {
            this.options.logger.info(`[Script Executor] AST 실행 시작 (ID: ${executionId})`);
            
            // 시간 제한 설정
            const timeoutPromise = new Promise((_, reject) => {
                setTimeout(() => {
                    reject(new Error(`스크립트 실행 시간 초과 (${executionContext.maxTime}ms)`));
                }, executionContext.maxTime);
            });
            
            // AST 실행
            const executePromise = this._executeProgram(ast, executionContext);
            
            // 시간 제한과 실행 중 빠른 것이 완료되면 결과 반환
            const result = await Promise.race([executePromise, timeoutPromise]);
            
            const executionTime = Date.now() - startTime;
            
            this.options.logger.info(`[Script Executor] AST 실행 완료 (ID: ${executionId}, ${executionTime}ms)`);
            
            return {
                success: true,
                result: result,
                executionTime: executionTime,
                executionId: executionId,
                variableCount: executionContext.variables.size,
                timestamp: new Date().toISOString()
            };
            
        } catch (error) {
            const executionTime = Date.now() - startTime;
            
            this.options.logger.error(`[Script Executor] AST 실행 실패 (ID: ${executionId}):`, error.message);
            
            return {
                success: false,
                error: error.message,
                errorStack: error.stack,
                executionTime: executionTime,
                executionId: executionId,
                timestamp: new Date().toISOString()
            };
            
        } finally {
            this.currentExecution = null;
        }
    }
    
    /**
     * 프로그램 실행
     * @param {Object} ast - AST 루트 노드
     * @param {Object} context - 실행 컨텍스트
     * @returns {any} 실행 결과
     */
    async _executeProgram(ast, context) {
        if (ast.type !== 'Program') {
            throw new Error('Program 노드가 아닙니다');
        }
        
        let lastResult = undefined;
        
        // 각 statement 순차 실행
        for (const statement of ast.body) {
            lastResult = await this._executeStatement(statement, context);
            
            // 시간 체크
            if (Date.now() - context.startTime > context.maxTime) {
                throw new Error('실행 시간 초과');
            }
        }
        
        return lastResult;
    }
    
    /**
     * Statement 실행
     * @param {Object} node - Statement 노드
     * @param {Object} context - 실행 컨텍스트
     * @returns {any} 실행 결과
     */
    async _executeStatement(node, context) {
        if (!node) return undefined;
        
        switch (node.type) {
            case 'ExpressionStatement':
                return await this._executeExpression(node.expression, context);
                
            case 'VariableDeclaration':
                return await this._executeVariableDeclaration(node, context);
                
            case 'FunctionDeclaration':
                return this._executeFunctionDeclaration(node, context);
                
            case 'IfStatement':
                return await this._executeIfStatement(node, context);
                
            case 'WhileStatement':
                return await this._executeWhileStatement(node, context);
                
            case 'ReturnStatement':
                return await this._executeExpression(node.argument, context);
                
            default:
                this.options.logger.warn(`[Script Executor] 지원되지 않는 statement 타입: ${node.type}`);
                return undefined;
        }
    }
    
    /**
     * Expression 실행
     * @param {Object} node - Expression 노드
     * @param {Object} context - 실행 컨텍스트
     * @returns {any} 실행 결과
     */
    async _executeExpression(node, context) {
        if (!node) return undefined;
        
        switch (node.type) {
            case 'CallExpression':
                return await this._executeCallExpression(node, context);
                
            case 'Identifier':
                return this._resolveIdentifier(node.name, context);
                
            case 'Literal':
                return node.value;
                
            case 'AwaitExpression':
                const result = await this._executeExpression(node.argument, context);
                return await result; // Promise 해제
                
            case 'ObjectExpression':
                return this._executeObjectExpression(node, context);
                
            default:
                this.options.logger.warn(`[Script Executor] 지원되지 않는 expression 타입: ${node.type}`);
                return undefined;
        }
    }
    
    /**
     * 함수 호출 실행
     * @param {Object} node - CallExpression 노드
     * @param {Object} context - 실행 컨텍스트
     * @returns {any} 함수 실행 결과
     */
    async _executeCallExpression(node, context) {
        const funcName = node.callee.name || 'unknown';
        
        // 안전성 검사
        if (this.options.enableSafeMode && this.blacklistedFunctions.has(funcName)) {
            throw new Error(`위험한 함수 호출이 차단되었습니다: ${funcName}`);
        }
        
        // 함수 해결
        const func = this._resolveIdentifier(funcName, context);
        
        if (typeof func !== 'function') {
            throw new Error(`'${funcName}'는 함수가 아닙니다`);
        }
        
        // 인자 평가
        const args = [];
        for (const arg of node.arguments) {
            const argValue = await this._executeExpression(arg, context);
            args.push(argValue);
        }
        
        // 함수 실행
        try {
            const result = await func(...args);
            return result;
        } catch (error) {
            throw new Error(`함수 '${funcName}' 실행 중 오류: ${error.message}`);
        }
    }
    
    /**
     * 변수 선언 실행
     * @param {Object} node - VariableDeclaration 노드
     * @param {Object} context - 실행 컨텍스트
     */
    async _executeVariableDeclaration(node, context) {
        for (const declaration of node.declarations) {
            const varName = declaration.id.name;
            let varValue = undefined;
            
            if (declaration.init) {
                varValue = await this._executeExpression(declaration.init, context);
            }
            
            context.variables.set(varName, varValue);
        }
    }
    
    /**
     * 식별자 해결
     * @param {string} name - 식별자 이름
     * @param {Object} context - 실행 컨텍스트
     * @returns {any} 식별자 값
     */
    _resolveIdentifier(name, context) {
        // 로컬 변수 먼저 확인
        if (context.variables.has(name)) {
            return context.variables.get(name);
        }
        
        // 글로벌 컨텍스트에서 확인
        if (context.globalContext.hasOwnProperty(name)) {
            return context.globalContext[name];
        }
        
        // robot 객체의 속성인지 확인 (robot.moveToPosition 등)
        if (name.startsWith('robot.') && context.globalContext.robot) {
            const propName = name.substring(6); // 'robot.' 제거
            return context.globalContext.robot[propName];
        }
        
        throw new Error(`정의되지 않은 식별자: ${name}`);
    }
    
    /**
     * 객체 표현식 실행
     * @param {Object} node - ObjectExpression 노드
     * @param {Object} context - 실행 컨텍스트
     * @returns {Object} 객체 값
     */
    async _executeObjectExpression(node, context) {
        const obj = {};
        
        for (const prop of node.properties) {
            if (prop.type === 'Property') {
                const key = prop.key.name || prop.key.value;
                const value = await this._executeExpression(prop.value, context);
                obj[key] = value;
            }
        }
        
        return obj;
    }
    
    /**
     * 현재 실행 상태 조회
     * @returns {Object} 실행 상태
     */
    getCurrentExecutionState() {
        return {
            isExecuting: !!this.currentExecution,
            executionId: this.currentExecution ? this.currentExecution.id : null,
            executionTime: this.currentExecution ? Date.now() - this.currentExecution.startTime : 0,
            variableCount: this.currentExecution ? this.currentExecution.variables.size : 0
        };
    }
    
    /**
     * 리소스 정리
     */
    async cleanup() {
        try {
            this.options.logger.info('[Script Interpreter] 리소스 정리 중...');
            
            this.currentExecution = null;
            this.executionStack = [];
            this.globalContext = {};
            this.isInitialized = false;
            
            this.options.logger.info('[Script Interpreter] 리소스 정리 완료');
        } catch (error) {
            this.options.logger.error('[Script Interpreter] 리소스 정리 실패:', error.message);
        }
    }
}

module.exports = ScriptInterpreter;