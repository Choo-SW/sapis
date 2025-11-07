const express = require('express');
const { sapManager } = require('../services/sapManager');
const { logger } = require('../utils/logger');

const router = express.Router();

/**
 * @swagger
 * /api/rfc/call:
 *   post:
 *     tags: [RFC]
 *     summary: SAP RFC 함수 호출
 *     description: |
 *       SAP 시스템의 RFC (Remote Function Call) 함수를 호출합니다.
 *       
 *       **응답 구조**:
 *       - `result`: "S" (성공) 또는 "E" (에러)
 *       - `functionName`: 호출한 RFC 함수 이름
 *       - `data`: Export 파라미터와 테이블 데이터 (평면 구조)
 *       
 *       **테이블 데이터**:
 *       - `columns`: 컬럼 메타데이터 배열 (name, type, length, description)
 *       - `rows`: 데이터 행 배열
 *     security:
 *       - BasicAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RFCCallRequest'
 *           examples:
 *             simpleCall:
 *               summary: 간단한 Echo 테스트
 *               value:
 *                 functionName: STFC_CONNECTION
 *                 parameters:
 *                   REQUTEXT: 안녕하세요
 *             tableCall:
 *               summary: 테이블 반환 함수
 *               value:
 *                 functionName: RFC_FUNCTION_SEARCH
 *                 parameters:
 *                   FUNCNAME: STFC*
 *             noParams:
 *               summary: 파라미터 없는 호출
 *               value:
 *                 functionName: RFC_SYSTEM_INFO
 *     responses:
 *       200:
 *         description: 성공적인 RFC 호출
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *             examples:
 *               simpleResponse:
 *                 summary: 간단한 응답
 *                 value:
 *                   result: S
 *                   functionName: STFC_CONNECTION
 *                   data:
 *                     ECHOTEXT: 안녕하세요
 *                     RESPTEXT: "SAP R/3 Rel. 753   Sysid: TSQ"
 *                   timestamp: "2025-11-07T06:47:50.435Z"
 *                   connector: jco
 *               tableResponse:
 *                 summary: 테이블 포함 응답
 *                 value:
 *                   result: S
 *                   functionName: RFC_FUNCTION_SEARCH
 *                   data:
 *                     FUNCTIONS:
 *                       columns:
 *                         - name: FUNCNAME
 *                           type: CHAR
 *                           length: "30"
 *                           description: Function name
 *                         - name: GROUPNAME
 *                           type: CHAR
 *                           length: "26"
 *                           description: Group name
 *                       rows:
 *                         - FUNCNAME: STFC_CONNECTION
 *                           GROUPNAME: STFC
 *                         - FUNCNAME: STFC_STRUCTURE
 *                           GROUPNAME: STFC
 *                   timestamp: "2025-11-07T06:47:50.435Z"
 *                   connector: jco
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       500:
 *         $ref: '#/components/responses/ServerError'
 */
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

/**
 * @swagger
 * /api/rfc/status:
 *   get:
 *     tags: [RFC]
 *     summary: SAP 커넥터 상태 조회
 *     description: SAP JCo 커넥터의 현재 상태를 조회합니다.
 *     security:
 *       - BasicAuth: []
 *     responses:
 *       200:
 *         description: 커넥터 상태 정보
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/StatusResponse'
 *             example:
 *               result: S
 *               functionName: STATUS
 *               data:
 *                 connectorStatus:
 *                   connector: jco
 *                   status: ready
 *                   manager: SapManager
 *                 timestamp: "2025-11-07T06:47:50.435Z"
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       500:
 *         $ref: '#/components/responses/ServerError'
 */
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

/**
 * @swagger
 * /api/rfc/system-info:
 *   get:
 *     tags: [RFC]
 *     summary: SAP 시스템 정보 조회
 *     description: RFC_SYSTEM_INFO 함수를 호출하여 SAP 시스템 정보를 조회합니다.
 *     security:
 *       - BasicAuth: []
 *     responses:
 *       200:
 *         description: SAP 시스템 정보
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *             example:
 *               result: S
 *               functionName: RFC_SYSTEM_INFO
 *               data:
 *                 FAST_SER_VERS: "1"
 *                 MAXIMAL_RESOURCES: "16"
 *                 S4_HANA: "X"
 *                 CURRENT_RESOURCES: "14"
 *                 RECOMMENDED_DELAY: "0"
 *               duration: "5842ms"
 *               timestamp: "2025-11-07T06:48:02.556Z"
 *               connector: jco
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       500:
 *         $ref: '#/components/responses/ServerError'
 */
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
