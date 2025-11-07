const JCoConnector = require('./jcoConnector');
const { logger } = require('../utils/logger');

class SapManager {
  constructor() {
    this.connector = new JCoConnector();
    logger.info('SAP Manager initialized with JCo connector');
  }

  async initialize() {
    await this.connector.initialize();
    logger.info('SAP JCo connector initialized successfully');
  }

  // RFC 함수 호출
  async callFunction(functionName, parameters = {}, connectionParams = {}) {
    try {
      if (!this.connector) {
        throw new Error('JCo connector not initialized');
      }

      logger.info(`Calling SAP function: ${functionName} via JCo`);
      const result = await this.connector.callFunction(functionName, parameters, connectionParams);
      return this.normalizeResponse(result, functionName);
    } catch (error) {
      logger.error(`SAP function call failed: ${functionName}`, error);
      throw error;
    }
  }

  // BAPI 호출
  async callBapi(bapiName, parameters = {}, connectionParams = {}) {
    try {
      logger.info(`Calling BAPI: ${bapiName} via JCo`);
      const result = await this.connector.callFunction(bapiName, parameters, connectionParams);
      return this.normalizeResponse(result, bapiName);
    } catch (error) {
      logger.error(`BAPI call failed: ${bapiName}`, error);
      throw error;
    }
  }

  // 테이블 데이터 조회
  async getTableData(tableName, options = {}, connectionParams = {}) {
    try {
      const {
        fields = [],
        where = '',
        maxRows = 100
      } = options;

      logger.info(`Getting table data: ${tableName} via JCo`);
      
      // RFC_READ_TABLE 함수 사용
      const parameters = {
        QUERY_TABLE: tableName,
        DELIMITER: '|',
        ROWCOUNT: maxRows
      };

      if (fields.length > 0) {
        parameters.FIELDS = fields.map(f => ({ FIELDNAME: f }));
      }

      if (where) {
        parameters.OPTIONS = [{ TEXT: where }];
      }

      const result = await this.connector.callFunction('RFC_READ_TABLE', parameters, connectionParams);
      return this.normalizeResponse(result, `TABLE_${tableName}`);
    } catch (error) {
      logger.error(`Table data retrieval failed: ${tableName}`, error);
      throw error;
    }
  }

  // 연결 테스트
  async testConnection(connectionParams = {}) {
    try {
      logger.info('Testing SAP connection via JCo');
      const result = await this.connector.testConnection(connectionParams);
      return this.normalizeResponse(result, 'TEST_CONNECTION');
    } catch (error) {
      logger.error('Connection test failed:', error);
      throw error;
    }
  }

  // 시스템 정보 조회
  async getSystemInfo(connectionParams = {}) {
    try {
      logger.info('Getting SAP system info via JCo');
      const result = await this.connector.callFunction('RFC_SYSTEM_INFO', {}, connectionParams);
      return this.normalizeResponse(result, 'SYSTEM_INFO');
    } catch (error) {
      logger.warn('RFC_SYSTEM_INFO not available, returning mock data');
      return {
        result: 'E',
        functionName: 'SYSTEM_INFO',
        data: {
          message: 'RFC_SYSTEM_INFO not available',
          type: error.name || 'Error'
        },
        timestamp: new Date().toISOString(),
        connector: 'jco'
      };
    }
  }

  // 응답 정규화 - Java의 result: "S"/"E" 형식 그대로 전달
  normalizeResponse(result, functionName) {
    // Java에서 이미 result, functionName, data 구조로 반환됨
    if (result.result && result.functionName && result.data) {
      // Java의 응답 구조를 그대로 사용
      return {
        ...result,
        timestamp: new Date().toISOString(),
        connector: 'jco'
      };
    }
    
    // 레거시 응답 처리 (하위 호환성)
    return {
      result: result.success === false ? 'E' : 'S',
      functionName,
      data: result.data || result,
      timestamp: new Date().toISOString(),
      connector: 'jco'
    };
  }

  // 커넥터 상태
  getStatus() {
    if (!this.connector) {
      return {
        connector: 'jco',
        status: 'not_initialized'
      };
    }

    return {
      connector: 'jco',
      status: 'ready',
      manager: 'SapManager'
    };
  }

  async cleanup() {
    if (this.connector && this.connector.cleanup) {
      await this.connector.cleanup();
    }
    logger.info('SAP JCo connector cleanup completed');
  }
}

// 싱글톤 인스턴스
const sapManager = new SapManager();

async function initializeSapManager() {
  await sapManager.initialize();
}

module.exports = {
  sapManager,
  initializeSapManager
};
