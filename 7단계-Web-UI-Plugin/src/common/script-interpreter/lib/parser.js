// parser.js - RODI JavaScript AST 파서
// Esprima 기반 구문 분석 시스템

/**
 * JavaScript AST 파서
 * Esprima가 없는 환경에서도 동작하는 기본 파서 구현
 */
class ScriptParser {
    constructor(options = {}) {
        this.options = {
            sourceType: options.sourceType || 'script',
            ecmaVersion: options.ecmaVersion || 2018,
            allowReturnOutsideFunction: options.allowReturnOutsideFunction || false,
            logger: options.logger || console,
            ...options
        };
        
        // Esprima 사용 시도, 실패하면 기본 파서 사용
        this.useEsprima = false;
        this.esprima = null;
        
        try {
            this.esprima = require('esprima');
            this.useEsprima = true;
            this.options.logger.info('[Script Parser] Esprima 파서 로드 성공');
        } catch (error) {
            this.options.logger.warn('[Script Parser] Esprima 없음, 기본 파서 사용');
        }
    }
    
    /**
     * JavaScript 코드를 AST로 파싱
     * @param {string} code - JavaScript 코드
     * @returns {Object} 파싱 결과
     */
    parseScript(code) {
        if (!code || typeof code !== 'string') {
            throw new Error('유효하지 않은 코드입니다');
        }
        
        const startTime = Date.now();
        
        try {
            let ast;
            let parseInfo;
            
            if (this.useEsprima) {
                // Esprima를 사용한 고급 파싱
                ast = this.esprima.parseScript(code, {
                    attachComments: true,
                    loc: true,
                    range: true,
                    tolerant: false
                });
                
                parseInfo = {
                    parser: 'esprima',
                    version: this.esprima.version || 'unknown'
                };
            } else {
                // 기본 파서를 사용한 단순 파싱
                ast = this._parseWithBasicParser(code);
                parseInfo = {
                    parser: 'basic',
                    version: '1.0.0'
                };
            }
            
            const parseTime = Date.now() - startTime;
            
            // AST 분석
            const analysis = this._analyzeAST(ast);
            
            return {
                success: true,
                ast: ast,
                originalCode: code,
                parseTime: parseTime,
                nodeCount: analysis.nodeCount,
                complexity: analysis.complexity,
                parseInfo: parseInfo,
                functions: analysis.functions,
                variables: analysis.variables,
                robotAPICalls: analysis.robotAPICalls,
                timestamp: new Date().toISOString()
            };
            
        } catch (error) {
            const parseTime = Date.now() - startTime;
            
            return {
                success: false,
                error: error.message,
                errorStack: error.stack,
                originalCode: code,
                parseTime: parseTime,
                timestamp: new Date().toISOString()
            };
        }
    }
    
    /**
     * 기본 파서 구현 (Esprima 대체)
     * @param {string} code - JavaScript 코드
     * @returns {Object} 기본 AST
     */
    _parseWithBasicParser(code) {
        // 단순한 JavaScript 구문 분석
        // 실제 프로덕션에서는 Esprima나 Babel Parser 사용 권장
        
        const lines = code.split('\n');
        const statements = [];
        
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line || line.startsWith('//')) continue;
            
            const statement = this._parseStatement(line, i + 1);
            if (statement) {
                statements.push(statement);
            }
        }
        
        return {
            type: 'Program',
            body: statements,
            sourceType: this.options.sourceType,
            range: [0, code.length],
            loc: {
                start: { line: 1, column: 0 },
                end: { line: lines.length, column: lines[lines.length - 1].length }
            }
        };
    }
    
    /**
     * 단일 문장 파싱 (기본 파서용)
     * @param {string} line - 코드 라인
     * @param {number} lineNumber - 라인 번호
     * @returns {Object} AST 노드
     */
    _parseStatement(line, lineNumber) {
        // 함수 호출 패턴 검사
        if (line.match(/\\w+\\s*\\(/)) {
            const match = line.match(/^(\\w+)\\s*\\(([^)]*)\\)\\s*;?$/);
            if (match) {
                return {
                    type: 'ExpressionStatement',
                    expression: {
                        type: 'CallExpression',
                        callee: {
                            type: 'Identifier',
                            name: match[1]
                        },
                        arguments: this._parseArguments(match[2])
                    },
                    line: lineNumber,
                    raw: line
                };
            }
        }
        
        // 변수 선언 패턴 검사
        if (line.startsWith('const ') || line.startsWith('let ') || line.startsWith('var ')) {
            const match = line.match(/^(const|let|var)\\s+(\\w+)\\s*=?\\s*(.*)\\s*;?$/);
            if (match) {
                return {
                    type: 'VariableDeclaration',
                    kind: match[1],
                    declarations: [{
                        type: 'VariableDeclarator',
                        id: {
                            type: 'Identifier',
                            name: match[2]
                        },
                        init: match[3] ? { type: 'Literal', value: match[3], raw: match[3] } : null
                    }],
                    line: lineNumber,
                    raw: line
                };
            }
        }
        
        // await 표현식
        if (line.includes('await ')) {
            const match = line.match(/^\\s*await\\s+(.+)\\s*;?$/);
            if (match) {
                return {
                    type: 'ExpressionStatement',
                    expression: {
                        type: 'AwaitExpression',
                        argument: {
                            type: 'CallExpression',
                            callee: { type: 'Identifier', name: 'unknown' },
                            arguments: []
                        }
                    },
                    line: lineNumber,
                    raw: line
                };
            }
        }
        
        // 기본 표현식
        return {
            type: 'ExpressionStatement',
            expression: {
                type: 'Identifier',
                name: 'unknown'
            },
            line: lineNumber,
            raw: line
        };
    }
    
    /**
     * 함수 인자 파싱 (기본 파서용)
     * @param {string} argsString - 인자 문자열
     * @returns {Array} 인자 배열
     */
    _parseArguments(argsString) {
        if (!argsString || !argsString.trim()) {
            return [];
        }
        
        const args = argsString.split(',').map(arg => {
            const trimmed = arg.trim();
            
            // 문자열 리터럴
            if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
                return {
                    type: 'Literal',
                    value: trimmed.slice(1, -1),
                    raw: trimmed
                };
            }
            
            // 숫자 리터럴
            if (!isNaN(trimmed)) {
                return {
                    type: 'Literal',
                    value: parseFloat(trimmed),
                    raw: trimmed
                };
            }
            
            // 객체 리터럴 (단순)
            if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
                return {
                    type: 'ObjectExpression',
                    properties: [],
                    raw: trimmed
                };
            }
            
            // 식별자
            return {
                type: 'Identifier',
                name: trimmed
            };
        });
        
        return args;
    }
    
    /**
     * AST 분석
     * @param {Object} ast - AST 노드
     * @returns {Object} 분석 결과
     */
    _analyzeAST(ast) {
        const analysis = {
            nodeCount: 0,
            complexity: 1,
            functions: [],
            variables: [],
            robotAPICalls: []
        };
        
        this._traverseAST(ast, (node) => {
            analysis.nodeCount++;
            
            // 복잡도 계산
            if (node.type === 'IfStatement' || 
                node.type === 'WhileStatement' || 
                node.type === 'ForStatement') {
                analysis.complexity++;
            }
            
            // 함수 추출
            if (node.type === 'FunctionDeclaration' || node.type === 'FunctionExpression') {
                analysis.functions.push({
                    name: node.id ? node.id.name : 'anonymous',
                    type: node.type,
                    line: node.loc ? node.loc.start.line : null
                });
            }
            
            // 변수 추출
            if (node.type === 'VariableDeclarator') {
                analysis.variables.push({
                    name: node.id.name,
                    line: node.loc ? node.loc.start.line : null
                });
            }
            
            // Robot API 호출 검사
            if (node.type === 'CallExpression' && node.callee) {
                const funcName = node.callee.name || 'unknown';
                if (funcName.toLowerCase().includes('robot') || 
                    funcName.includes('move') || 
                    funcName.includes('position')) {
                    analysis.robotAPICalls.push({
                        function: funcName,
                        line: node.loc ? node.loc.start.line : null
                    });
                }
            }
        });
        
        return analysis;
    }
    
    /**
     * AST 순회
     * @param {Object} node - AST 노드
     * @param {Function} visitor - 방문자 함수
     */
    _traverseAST(node, visitor) {
        if (!node || typeof node !== 'object') return;
        
        visitor(node);
        
        // 자식 노드들 순회
        for (const key in node) {
            const child = node[key];
            if (Array.isArray(child)) {
                child.forEach(item => this._traverseAST(item, visitor));
            } else if (child && typeof child === 'object') {
                this._traverseAST(child, visitor);
            }
        }
    }
    
    /**
     * 파서 정보 반환
     * @returns {Object} 파서 정보
     */
    getParserInfo() {
        return {
            useEsprima: this.useEsprima,
            options: { ...this.options },
            version: '1.0.0'
        };
    }
}

module.exports = ScriptParser;