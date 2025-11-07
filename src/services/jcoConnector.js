const { spawn } = require('child_process');
const { logger } = require('../utils/logger');
const path = require('path');
const fs = require('fs').promises;

/**
 * SAP JCo (Java Connector) 브릿지 클래스
 * Java 21 LTS 환경에서 SAP JCo 3.1.0을 사용하여 RFC 호출
 */
class JCoConnector {
  constructor() {
    // 운영체제 감지
    this.isWindows = process.platform === 'win32';
    this.isLinux = process.platform === 'linux';
    
    // Java 21 환경 설정 (OS별 경로 처리)
    this.javaPath = this.getJavaPath();
    
    // JCo 라이브러리 경로 (상대 경로를 절대 경로로 변환)
    this.jcoJarPath = this.resolveLibPath(process.env.JCO_JAR_PATH || './lib/sapjco3.jar');
    this.jcoBridgePath = this.resolveLibPath(process.env.JCO_BRIDGE_PATH || './lib/bridge.jar');
    this.gsonJarPath = this.resolveLibPath(process.env.GSON_JAR_PATH || './lib/gson.jar');
    this.libPath = this.resolveLibPath(process.env.JCO_LIB_PATH || './lib');
    
    // SAP 연결 파라미터
    this.connectionParams = {
      ashost: process.env.SAP_ASHOST || '',
      sysnr: process.env.SAP_SYSNR || '00',
      client: process.env.SAP_CLIENT || '100',
      user: process.env.SAP_USER || '',
      passwd: process.env.SAP_PASSWD || '',
      lang: process.env.SAP_LANG || 'EN',
      codepage: process.env.SAP_CODEPAGE || '',
      // Optional: Load balancing / Message server parameters
      group: process.env.SAP_GROUP || '',
      msserv: process.env.SAP_MSSERV || '',
      r3name: process.env.SAP_R3NAME || '',
      // 메시지 서버 호스트 (설정된 경우에만 사용)
      mshost: process.env.SAP_MSHOST || '',
      // jcoDestination 파일 기반 옵션
      destinationName: process.env.SAP_DEST_NAME || '',
      destDir: process.env.SAP_DEST_DIR || ''
    };

    // 타임아웃 설정
    this.timeout = parseInt(process.env.SAP_TIMEOUT) || 30000;
    this.maxRetries = parseInt(process.env.SAP_MAX_RETRIES) || 3;
  }

  /**
   * Java 실행 파일 경로 반환 (OS별 처리)
   */
  getJavaPath() {
    if (process.env.JAVA_HOME) {
      const javaExe = this.isWindows ? 'java.exe' : 'java';
      return path.join(process.env.JAVA_HOME, 'bin', javaExe);
    }
    return 'java'; // PATH에서 찾기
  }

  /**
   * 라이브러리 경로를 절대 경로로 변환
   */
  resolveLibPath(libPath) {
    if (path.isAbsolute(libPath)) {
      return libPath;
    }
    // 상대 경로는 프로젝트 루트 기준으로 변환
    return path.resolve(process.cwd(), libPath);
  }

  /**
   * JCo 네이티브 라이브러리 파일명 반환 (OS별)
   */
  getNativeLibraryName() {
    if (this.isWindows) {
      return 'sapjco3.dll';
    } else if (this.isLinux) {
      return 'libsapjco3.so';
    } else {
      return 'libsapjco3.jnilib'; // macOS
    }
  }

  async initialize() {
    logger.info('Initializing SAP JCo connector with Java 21...');
    
    try {
      // JCo 라이브러리 존재 확인
      await this.validateJCoLibraries();
      
      // Java 21 환경 확인
      await this.validateJavaEnvironment();
      
      // 개발 모드가 아닐 때만 실제 연결 테스트
      if (process.env.NODE_ENV !== 'development') {
        await this.testConnection();
      } else {
        logger.warn('Development mode: Skipping actual SAP connection test');
      }
      
      logger.info('JCo connector initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize JCo connector:', error);
      
      if (process.env.NODE_ENV === 'development') {
        logger.warn('Development mode: Continuing with mock mode');
        return;
      }
      
      throw error;
    }
  }

  async validateJavaEnvironment() {
    try {
      logger.info('Validating Java environment...');
      logger.info('Java path:', this.javaPath);
      
      const { spawn } = require('child_process');
      const result = await new Promise((resolve, reject) => {
        const javaProcess = spawn(this.javaPath, ['-version']);
        let output = '';
        let errorOutput = '';

        javaProcess.stdout.on('data', (data) => {
          output += data.toString();
        });

        javaProcess.stderr.on('data', (data) => {
          errorOutput += data.toString();
        });

        javaProcess.on('error', (error) => {
          reject(new Error(`Failed to execute java: ${error.message}`));
        });

        javaProcess.on('close', (code) => {
          if (code === 0 || errorOutput.includes('version')) {
            // Java -version은 stderr로 출력됨
            resolve(errorOutput || output);
          } else {
            reject(new Error(`Java version check failed with code ${code}`));
          }
        });

        setTimeout(() => {
          javaProcess.kill();
          reject(new Error('Java version check timeout'));
        }, 5000);
      });

      logger.info('Java version output:', result.trim());
      
      // Java 21 버전 확인
      if (!result.includes('21')) {
        logger.warn('Java 21 not detected in version output');
      }
      
    } catch (error) {
      logger.error('Java environment validation failed:', error);
      throw new Error(`Java 21 not found or not accessible: ${error.message}`);
    }
  }

  async validateJCoLibraries() {
    const requiredFiles = [
      this.jcoJarPath,
      this.jcoBridgePath,
      this.gsonJarPath
    ];

    logger.info(`Platform: ${process.platform} (${this.isWindows ? 'Windows' : this.isLinux ? 'Linux' : 'Other'})`);

    for (const filePath of requiredFiles) {
      try {
        await fs.access(filePath);
        logger.info(`✓ Found: ${filePath}`);
      } catch (error) {
        throw new Error(`Required JCo library not found: ${filePath}`);
      }
    }
    
    // OS별 네이티브 라이브러리 확인
    const nativeLibName = this.getNativeLibraryName();
    const nativeLibPath = path.join(this.libPath, nativeLibName);
    
    try {
      await fs.access(nativeLibPath);
      logger.info(`✓ Native library found: ${nativeLibName}`);
    } catch {
      logger.warn(`⚠ Native JCo library not found: ${nativeLibPath}`);
      logger.warn('Note: Ensure the correct native library for your OS is in the lib folder');
    }
    
    logger.info('JCo libraries validation completed');
  }

  async testConnection() {
    return new Promise((resolve, reject) => {
      const path = require('path');
      
      // Windows와 Unix 클래스패스 구분자 처리
      const pathSeparator = process.platform === 'win32' ? ';' : ':';
      const absoluteLibPath = path.resolve(this.libPath);
      const classpath = [
        path.resolve(this.jcoJarPath),
        path.resolve(this.jcoBridgePath),
        path.resolve(this.gsonJarPath)
      ].join(pathSeparator);
      
      const args = [
        `-Djava.library.path=${absoluteLibPath}`,
        '-Dfile.encoding=UTF-8',
        '-Dconsole.encoding=UTF-8',
        '-cp', classpath,
        'com.company.JCoBridge',
        'test-connection',
        JSON.stringify(this.connectionParams)
      ];

      logger.info('Testing JCo connection with Java command:', this.javaPath);
      logger.info('Classpath:', classpath);
      logger.debug('Connection params:', JSON.stringify(this.connectionParams, null, 2));

      const javaProcess = spawn(this.javaPath, args, {
        env: {
          ...process.env,
          JAVA_TOOL_OPTIONS: '-Dfile.encoding=UTF-8',
          // 리눅스용 네이티브 라이브러리 경로 설정
          ...(this.isLinux ? {
            LD_LIBRARY_PATH: `${this.libPath}:${process.env.LD_LIBRARY_PATH || ''}`
          } : {}),
          // Windows용 PATH 설정
          ...(this.isWindows ? {
            PATH: `${this.libPath};${process.env.PATH || ''}`
          } : {})
        }
      });
      let output = '';
      let errorOutput = '';

      javaProcess.stdout.on('data', (data) => {
        const chunk = data.toString('utf8');
        output += chunk;
        logger.debug('Java stdout:', chunk.trim());
      });

      javaProcess.stderr.on('data', (data) => {
        const chunk = data.toString('utf8');
        errorOutput += chunk;
        logger.error('Java stderr:', chunk.trim());
      });

      javaProcess.on('error', (error) => {
        logger.error('Failed to spawn Java process:', error);
        reject(new Error(`Failed to start Java process: ${error.message}`));
      });

      javaProcess.on('close', (code) => {
        if (code === 0) {
          logger.info('JCo connection test successful');
          resolve(output);
        } else {
          logger.error(`JCo connection test failed with code ${code}`);
          logger.error('Error output:', errorOutput);
          reject(new Error(`JCo connection failed (exit code ${code}): ${errorOutput || 'No error output'}`));
        }
      });

      // 타임아웃 설정 (30초)
      setTimeout(() => {
        javaProcess.kill();
        reject(new Error('JCo connection test timeout (30 seconds)'));
      }, 30000);
    });
  }

  // RFC 함수 호출 - 통합 메서드
  async callFunction(functionName, parameters = {}, connectionParams = {}) {
    try {
      if (process.env.NODE_ENV === 'development') {
        return this.getMockResponse(functionName, parameters);
      }

      logger.info(`Calling RFC function via JCo: ${functionName}`);

      // 커넥션 파라미터가 제공되면 사용, 아니면 기본값 사용
      const finalConnectionParams = { ...this.connectionParams, ...connectionParams };

      const mergedParams = {
        ...this.connectionParams,
        ...connectionParams
      };
      const result = await this.executeJavaCall('call-function', {
        functionName,
        parameters,
        connectionParams: mergedParams
      });

      logger.info(`JCo RFC call ${functionName} completed successfully`);
      return JSON.parse(result);

    } catch (error) {
      logger.error(`JCo RFC call failed: ${functionName}`, error);
      throw error;
    }
  }

  // 연결 테스트
  async testConnection(connectionParams = {}) {
    try {
      if (process.env.NODE_ENV === 'development') {
        return {
          success: true,
          message: 'Connection test successful (development mode)',
          systemInfo: this.getMockResponse('RFC_SYSTEM_INFO').RFCSI_EXPORT
        };
      }

      logger.info('Testing JCo connection...');
      
      const merged = { ...this.connectionParams, ...connectionParams };
      
      // 디버그: 연결 파라미터 로깅 (비밀번호 제외)
      const debugParams = { ...merged };
      if (debugParams.passwd) {
        debugParams.passwd = '***';
      }
      logger.info('Connection parameters:', JSON.stringify(debugParams, null, 2));
      
      const result = await this.executeJavaCall('test-connection', merged);
      
      logger.info('JCo connection test successful');
      return JSON.parse(result);

    } catch (error) {
      logger.error('JCo connection test failed:', error);
      throw error;
    }
  }

  async executeJavaCall(operation, data) {
    return new Promise((resolve, reject) => {
      const path = require('path');
      
      // 절대 경로로 변환
      const absoluteLibPath = path.resolve(this.libPath);
      const classpath = [
        path.resolve(this.jcoJarPath),
        path.resolve(this.jcoBridgePath),
        path.resolve(this.gsonJarPath)
      ].join(process.platform === 'win32' ? ';' : ':');
      
      // 한글 깨짐 방지: JSON을 Base64로 인코딩하여 전달
      const jsonData = JSON.stringify(data);
      const base64Data = Buffer.from(jsonData, 'utf8').toString('base64');
      
      const args = [
        `-Djava.library.path=${absoluteLibPath}`,
        '-Dfile.encoding=UTF-8',
        '-Dconsole.encoding=UTF-8',
        '-Dstdout.encoding=UTF-8',
        '-Dstderr.encoding=UTF-8',
        '-cp', classpath,
        'com.company.JCoBridge',
        operation,
        base64Data  // Base64로 인코딩된 데이터 전달
      ];

      logger.debug(`Executing Java: ${this.javaPath} ${args.slice(0, -1).join(' ')} [base64-encoded-data]`);

      const javaProcess = spawn(this.javaPath, args, {
        env: {
          ...process.env,
          JAVA_TOOL_OPTIONS: '-Dfile.encoding=UTF-8 -Dstdout.encoding=UTF-8'
        }
      });
      let output = '';
      let errorOutput = '';

      javaProcess.stdout.on('data', (data) => {
        output += data.toString('utf8');
      });

      javaProcess.stderr.on('data', (data) => {
        errorOutput += data.toString('utf8');
      });

      javaProcess.on('close', (code) => {
        if (code === 0) {
          resolve(output.trim());
        } else {
          logger.error(`Java process failed with code ${code}`);
          logger.error(`Error output: ${errorOutput}`);
          reject(new Error(`Java process failed: ${errorOutput}`));
        }
      });

      // 타임아웃 설정
      setTimeout(() => {
        javaProcess.kill();
        reject(new Error('Java process timeout'));
      }, 60000);
    });
  }

  getMockResponse(functionName, parameters) {
    const mockResponses = {
      'RFC_SYSTEM_INFO': {
        success: true,
        RFCSI_EXPORT: {
          RFCSYSID: 'DEV',
          RFCDBSYS: 'HANA',
          RFCIPADDR: '192.168.1.100',
          RFCOPSYS: 'Linux',
          RFCSAPRL: '756',
          RFCMACH: 'x86_64'
        }
      },
      'BAPI_USER_GET_DETAIL': {
        success: true,
        ADDRESS: {
          FIRSTNAME: '길동',
          LASTNAME: '홍',
          E_MAIL: 'test@company.com'
        },
        RETURN: {
          TYPE: 'S',
          MESSAGE: 'User details retrieved successfully'
        }
      },
      'RFC_READ_TABLE': {
        success: true,
        DATA: [
          { WA: '001|Test Data 1|Active' },
          { WA: '002|Test Data 2|Active' },
          { WA: '003|Test Data 3|Inactive' }
        ],
        FIELDS: [
          { FIELDNAME: 'ID', TYPE: 'C', LENGTH: 3 },
          { FIELDNAME: 'DESCRIPTION', TYPE: 'C', LENGTH: 50 },
          { FIELDNAME: 'STATUS', TYPE: 'C', LENGTH: 10 }
        ]
      },
      'ZIF_PM_SF_010': {
        success: true,
        IV_YEAR: '2022',
        IV_APBEL: '5002',
        ET_DATA: [
          {
            YEAR: '2022',
            MONTH: '01',
            AMOUNT: '1000000',
            CURRENCY: 'KRW',
            STATUS: 'Completed'
          },
          {
            YEAR: '2022',
            MONTH: '02',
            AMOUNT: '1500000',
            CURRENCY: 'KRW',
            STATUS: 'Completed'
          },
          {
            YEAR: '2022',
            MONTH: '03',
            AMOUNT: '1200000',
            CURRENCY: 'KRW',
            STATUS: 'Pending'
          }
        ],
        RETURN: {
          TYPE: 'S',
          MESSAGE: 'Data retrieved successfully'
        }
      }
    };

    return mockResponses[functionName] || {
      success: false,
      error: `Mock data not available for function: ${functionName}`
    };
  }

  getStatus() {
    return {
      connectionType: 'JCo (Java Connector)',
      javaPath: this.javaPath,
      jcoJarPath: this.jcoJarPath,
      ashost: this.connectionParams.ashost,
      sysnr: this.connectionParams.sysnr,
      client: this.connectionParams.client,
      user: this.connectionParams.user,
      mode: process.env.NODE_ENV
    };
  }

  async cleanup() {
    logger.info('Cleaning up JCo connector...');
    // JCo 연결 정리 로직
    logger.info('JCo connector cleanup completed');
  }
}

module.exports = JCoConnector;
