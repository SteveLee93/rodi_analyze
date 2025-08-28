// plugin-manager.js - ASAR 기반 플러그인 관리자
const fs = require('fs');
const path = require('path');
const asar = require('asar');

class PluginManager {
  constructor() {
    this.pluginsPath = path.join(__dirname, '../plugins');
    this.loadedPlugins = new Map();
    this.pluginMetadata = new Map();
    
    this.ensurePluginsDirectory();
  }

  ensurePluginsDirectory() {
    if (!fs.existsSync(this.pluginsPath)) {
      fs.mkdirSync(this.pluginsPath, { recursive: true });
    }
  }

  // 플러그인 목록 조회
  getPlugins() {
    return Array.from(this.pluginMetadata.values());
  }

  // ASAR 플러그인 로드
  async loadPlugin(pluginPath) {
    try {
      if (!fs.existsSync(pluginPath)) {
        throw new Error(`플러그인 파일을 찾을 수 없습니다: ${pluginPath}`);
      }

      // ASAR 파일인지 확인
      if (path.extname(pluginPath) !== '.asar') {
        throw new Error('ASAR 형식의 플러그인만 지원됩니다');
      }

      // ASAR 파일에서 package.json 읽기
      const packageJsonPath = path.join(pluginPath, 'package.json');
      let packageJson;
      
      try {
        const packageJsonBuffer = asar.extractFile(pluginPath, 'package.json');
        packageJson = JSON.parse(packageJsonBuffer.toString());
      } catch (error) {
        throw new Error('플러그인 package.json을 읽을 수 없습니다');
      }

      // 플러그인 메타데이터 검증
      this.validatePluginMetadata(packageJson);

      // 플러그인 ID 생성
      const pluginId = `${packageJson.name}@${packageJson.version}`;

      // 이미 로드된 플러그인인지 확인
      if (this.loadedPlugins.has(pluginId)) {
        throw new Error(`이미 로드된 플러그인입니다: ${pluginId}`);
      }

      // 플러그인 진입점 로드
      const indexJs = asar.extractFile(pluginPath, packageJson.main || 'index.js');
      
      // 플러그인 메타데이터 저장
      const metadata = {
        id: pluginId,
        name: packageJson.name,
        version: packageJson.version,
        description: packageJson.description || '',
        author: packageJson.author || '',
        enabled: false,
        path: pluginPath,
        loadedAt: new Date().toISOString()
      };

      this.pluginMetadata.set(pluginId, metadata);
      this.loadedPlugins.set(pluginId, {
        metadata,
        code: indexJs.toString(),
        exports: null
      });

      console.log(`✅ 플러그인 로드 완료: ${pluginId}`);
      return metadata;

    } catch (error) {
      console.error(`❌ 플러그인 로드 실패: ${error.message}`);
      throw error;
    }
  }

  // 플러그인 메타데이터 검증
  validatePluginMetadata(packageJson) {
    const required = ['name', 'version'];
    
    for (const field of required) {
      if (!packageJson[field]) {
        throw new Error(`필수 필드가 누락되었습니다: ${field}`);
      }
    }

    // RODI 플러그인인지 확인
    if (!packageJson.rodi || !packageJson.rodi.plugin) {
      throw new Error('RODI 플러그인 형식이 아닙니다');
    }
  }

  // 플러그인 활성화/비활성화
  async togglePlugin(pluginId, enabled) {
    try {
      if (!this.pluginMetadata.has(pluginId)) {
        throw new Error(`플러그인을 찾을 수 없습니다: ${pluginId}`);
      }

      const metadata = this.pluginMetadata.get(pluginId);
      const plugin = this.loadedPlugins.get(pluginId);

      if (enabled) {
        // 플러그인 활성화
        if (!plugin.exports) {
          // 플러그인 코드 실행
          const exports = {};
          const module = { exports };
          
          // 안전한 실행 컨텍스트 생성
          const context = {
            console,
            require: this.createSafeRequire(),
            module,
            exports,
            __filename: path.join(metadata.path, 'index.js'),
            __dirname: metadata.path
          };

          // 플러그인 코드 실행 (샌드박스)
          const vm = require('vm');
          vm.createContext(context);
          vm.runInContext(plugin.code, context);

          plugin.exports = module.exports;
        }

        metadata.enabled = true;
        console.log(`✅ 플러그인 활성화: ${pluginId}`);
      } else {
        // 플러그인 비활성화
        metadata.enabled = false;
        console.log(`⏹️ 플러그인 비활성화: ${pluginId}`);
      }

      return true;
    } catch (error) {
      console.error(`❌ 플러그인 토글 실패: ${error.message}`);
      throw error;
    }
  }

  // 안전한 require 함수 생성
  createSafeRequire() {
    const allowedModules = [
      'path', 'util', 'events', 'stream'
    ];

    return (moduleId) => {
      if (allowedModules.includes(moduleId)) {
        return require(moduleId);
      } else {
        throw new Error(`모듈 '${moduleId}'는 플러그인에서 사용할 수 없습니다`);
      }
    };
  }

  // 플러그인 제거
  async uninstallPlugin(pluginId) {
    try {
      if (!this.pluginMetadata.has(pluginId)) {
        throw new Error(`플러그인을 찾을 수 없습니다: ${pluginId}`);
      }

      const metadata = this.pluginMetadata.get(pluginId);
      
      // 비활성화 먼저 수행
      if (metadata.enabled) {
        await this.togglePlugin(pluginId, false);
      }

      // 플러그인 파일 삭제
      if (fs.existsSync(metadata.path)) {
        fs.unlinkSync(metadata.path);
      }

      // 메모리에서 제거
      this.pluginMetadata.delete(pluginId);
      this.loadedPlugins.delete(pluginId);

      console.log(`✅ 플러그인 제거 완료: ${pluginId}`);
      return true;
    } catch (error) {
      console.error(`❌ 플러그인 제거 실패: ${error.message}`);
      throw error;
    }
  }

  // 플러그인 자동 로드
  async loadAllPlugins() {
    try {
      if (!fs.existsSync(this.pluginsPath)) {
        return;
      }

      const files = fs.readdirSync(this.pluginsPath);
      const asarFiles = files.filter(file => path.extname(file) === '.asar');

      console.log(`📦 ${asarFiles.length}개의 ASAR 플러그인 발견`);

      for (const asarFile of asarFiles) {
        const pluginPath = path.join(this.pluginsPath, asarFile);
        try {
          await this.loadPlugin(pluginPath);
        } catch (error) {
          console.error(`플러그인 로드 실패 (${asarFile}): ${error.message}`);
        }
      }

      console.log(`✅ 플러그인 자동 로드 완료: ${this.loadedPlugins.size}개 로드됨`);
    } catch (error) {
      console.error(`❌ 플러그인 자동 로드 실패: ${error.message}`);
    }
  }

  // 샘플 플러그인 생성
  async createSamplePlugin() {
    try {
      const samplePath = path.join(this.pluginsPath, 'sample-plugin');
      const asarPath = path.join(this.pluginsPath, 'sample-plugin.asar');

      // 이미 있다면 스킵
      if (fs.existsSync(asarPath)) {
        console.log('📦 샘플 플러그인이 이미 존재합니다');
        return;
      }

      // 임시 디렉토리 생성
      if (!fs.existsSync(samplePath)) {
        fs.mkdirSync(samplePath, { recursive: true });
      }

      // package.json 생성
      const packageJson = {
        name: 'sample-rodi-plugin',
        version: '1.0.0',
        description: 'RODI 샘플 플러그인',
        main: 'index.js',
        author: 'RODI Team',
        rodi: {
          plugin: true,
          type: 'ui-extension',
          api_version: '1.0'
        }
      };

      fs.writeFileSync(
        path.join(samplePath, 'package.json'),
        JSON.stringify(packageJson, null, 2)
      );

      // index.js 생성
      const indexJs = `
// RODI 샘플 플러그인
console.log('🎉 샘플 플러그인이 로드되었습니다!');

module.exports = {
  name: 'SamplePlugin',
  
  // 플러그인 초기화
  initialize: function() {
    console.log('샘플 플러그인 초기화 완료');
    return true;
  },
  
  // 커스텀 명령어
  commands: {
    hello: function() {
      return '안녕하세요! RODI 샘플 플러그인입니다.';
    }
  },
  
  // UI 컴포넌트 (추후 React 컴포넌트로 확장 가능)
  components: {
    toolbar: function() {
      return '<button>샘플 버튼</button>';
    }
  }
};
`;

      fs.writeFileSync(path.join(samplePath, 'index.js'), indexJs);

      // README.md 생성
      const readme = `# RODI 샘플 플러그인

RODI 플러그인 시스템의 기본 예제입니다.

## 기능
- 기본 플러그인 구조 데모
- 명령어 확장 예제
- UI 컴포넌트 확장 예제

## 사용법
RODI에서 자동으로 로드되며, 플러그인 관리 페이지에서 활성화/비활성화할 수 있습니다.
`;

      fs.writeFileSync(path.join(samplePath, 'README.md'), readme);

      // ASAR 파일로 패키징
      await asar.createPackage(samplePath, asarPath);

      // 임시 디렉토리 삭제
      fs.rmSync(samplePath, { recursive: true });

      console.log('✅ 샘플 플러그인 생성 완료: sample-plugin.asar');
    } catch (error) {
      console.error(`❌ 샘플 플러그인 생성 실패: ${error.message}`);
    }
  }
}

module.exports = PluginManager;