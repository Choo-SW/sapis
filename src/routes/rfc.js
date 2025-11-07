const express = require('express');
const { sapManager } = require('../services/sapManager');
const { logger } = require('../utils/logger');

const router = express.Router();

// RFC 함수 호출 엔드포인트
router.post('/call', async (req, res) => {
  const startTime = Date.now();
  const { functionName, parameters = {} } = req.body;

  // UTF-8 응답 헤더 설정
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  // 요청 검증
  if (!functionName) {
    return res.status(400).json({
      result: 'E',
      functionName: '',
      data: {
        message: 'functionName is required',
        type: 'ValidationError'
      }
    });
  }

  try {
    logger.info(`SAP call request - Function: ${functionName}, Client IP: ${req.ip}`);
    
    const result = await sapManager.callFunction(functionName, parameters);
    const duration = Date.now() - startTime;

    logger.info(`SAP call completed - Function: ${functionName}, Duration: ${duration}ms`);

    // Java에서 받은 결과를 그대로 반환
    res.json(result);

  } catch (error) {
    const duration = Date.now() - startTime;
    logger.error(`SAP call failed - Function: ${functionName}, Duration: ${duration}ms, Error: ${error.message}`);

    res.status(500).json({
      result: 'E',
      functionName,
      data: {
        message: error.message,
        type: error.name || 'Error',
        duration: `${duration}ms`
      }
    });
  }
});

// SAP 커넥터 상태 조회
router.get('/status', (req, res) => {
  try {
    const status = sapManager.getStatus();
    res.json({
      result: 'S',
      functionName: 'STATUS',
      data: {
        connectorStatus: status,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    logger.error('Failed to get SAP connector status:', error);
    res.status(500).json({
      result: 'E',
      functionName: 'STATUS',
      data: {
        message: error.message,
        type: 'StatusError'
      }
    });
  }
});

// RFC 함수 정보 조회 (메타데이터)
router.post('/describe', async (req, res) => {
  const { functionName } = req.body;

  if (!functionName) {
    return res.status(400).json({
      result: 'E',
      functionName: '',
      data: {
        message: 'functionName is required',
        type: 'ValidationError'
      }
    });
  }

  try {
    // RFC 함수 메타데이터 조회
    const metadata = await sapManager.callFunction('RFC_FUNCTION_SEARCH', {
      FUNCNAME: functionName
    });

    res.json(metadata);

  } catch (error) {
    logger.error(`Failed to describe RFC function ${functionName}:`, error);
    res.status(500).json({
      result: 'E',
      functionName,
      data: {
        message: error.message,
        type: 'DescribeError'
      }
    });
  }
});

// BAPI 호출 엔드포인트
router.post('/bapi', async (req, res) => {
  const startTime = Date.now();
  const { bapiName, businessObject = '', parameters = {} } = req.body;

  if (!bapiName) {
    return res.status(400).json({
      result: 'E',
      functionName: '',
      data: {
        message: 'bapiName is required',
        type: 'ValidationError'
      }
    });
  }

  try {
    logger.info(`BAPI call request - BAPI: ${bapiName}, Business Object: ${businessObject}`);
    
    const result = await sapManager.callBapi(bapiName, parameters);
    const duration = Date.now() - startTime;

    logger.info(`BAPI call completed - BAPI: ${bapiName}, Duration: ${duration}ms`);

    // Java에서 받은 결과에 duration 추가
    res.json({
      ...result,
      duration: `${duration}ms`
    });

  } catch (error) {
    const duration = Date.now() - startTime;
    logger.error(`BAPI call failed - BAPI: ${bapiName}, Duration: ${duration}ms, Error: ${error.message}`);

    res.status(500).json({
      result: 'E',
      functionName: bapiName,
      data: {
        message: error.message,
        type: error.name || 'Error',
        duration: `${duration}ms`
      }
    });
  }
});

// 테이블 데이터 조회 엔드포인트
router.post('/table', async (req, res) => {
  const startTime = Date.now();
  const { tableName, fields = [], where = '', maxRows = 100 } = req.body;

  if (!tableName) {
    return res.status(400).json({
      result: 'E',
      functionName: '',
      data: {
        message: 'tableName is required',
        type: 'ValidationError'
      }
    });
  }

  try {
    logger.info(`Table data request - Table: ${tableName}`);
    
    const result = await sapManager.getTableData(tableName, {
      fields,
      where,
      maxRows
    });
    const duration = Date.now() - startTime;

    logger.info(`Table data retrieved - Table: ${tableName}, Duration: ${duration}ms`);

    res.json({
      ...result,
      duration: `${duration}ms`
    });

  } catch (error) {
    const duration = Date.now() - startTime;
    logger.error(`Table data retrieval failed - Table: ${tableName}, Duration: ${duration}ms, Error: ${error.message}`);

    res.status(500).json({
      result: 'E',
      functionName: `TABLE_${tableName}`,
      data: {
        message: error.message,
        type: error.name || 'Error',
        duration: `${duration}ms`
      }
    });
  }
});

// 시스템 정보 조회 엔드포인트
router.get('/system-info', async (req, res) => {
  const startTime = Date.now();

  try {
    logger.info('System info request');
    
    const result = await sapManager.getSystemInfo();
    const duration = Date.now() - startTime;

    logger.info(`System info retrieved, Duration: ${duration}ms`);

    res.json({
      ...result,
      duration: `${duration}ms`
    });

  } catch (error) {
    const duration = Date.now() - startTime;
    logger.error(`System info retrieval failed, Duration: ${duration}ms, Error: ${error.message}`);

    res.status(500).json({
      result: 'E',
      functionName: 'SYSTEM_INFO',
      data: {
        message: error.message,
        type: error.name || 'Error',
        duration: `${duration}ms`
      }
    });
  }
});

module.exports = router;
