require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('../config/swagger');

const rfcRouter = require('./routes/rfc');
const { logger } = require('./utils/logger');
const { initializeSapManager } = require('./services/sapManager');
const { basicAuth } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

// 로그 설정
const logDir = path.join(__dirname, '..', 'logs');
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

app.use(morgan('combined', {
  stream: {
    write: (message) => logger.info(message.trim())
  }
}));

// Swagger UI 설정 (가장 먼저)
const swaggerOptions = {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'SAP JCo Bridge API Docs'
};

app.use('/api-docs', swaggerUi.serve);
app.get('/api-docs', swaggerUi.setup(swaggerSpec, swaggerOptions));

// Swagger JSON 스펙
app.get('/api-docs.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

// CORS 및 기타 미들웨어
app.use(cors());
app.use(express.json({ limit: '10mb', charset: 'utf-8' }));
app.use(express.urlencoded({ extended: true, charset: 'utf-8' }));

// 정적 파일 서빙
app.use(express.static(path.join(__dirname, '..', 'public')));

// Basic Authentication 미들웨어 (환경 변수로 활성화)
app.use(basicAuth);

// 라우트 설정
app.use('/api/rfc', rfcRouter);

/**
 * @swagger
 * /health:
 *   get:
 *     tags: [System]
 *     summary: 헬스체크
 *     description: 서버 상태를 확인합니다. 인증 불필요.
 *     responses:
 *       200:
 *         description: 서버 정상 동작
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/HealthResponse'
 *             example:
 *               status: OK
 *               timestamp: "2025-11-07T06:47:50.435Z"
 *               version: "2.1.0"
 */
// 헬스체크 엔드포인트
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    version: require('../package.json').version
  });
});

/**
 * @swagger
 * /:
 *   get:
 *     tags: [System]
 *     summary: API 정보
 *     description: SAP JCo Bridge API 기본 정보를 반환합니다. 인증 불필요.
 *     responses:
 *       200:
 *         description: API 기본 정보
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: SAP RFC Bridge Server
 *                 version:
 *                   type: string
 *                   example: "2.1.0"
 *                 endpoints:
 *                   type: array
 *                   items:
 *                     type: string
 *                   example:
 *                     - "GET /health - 헬스체크"
 *                     - "POST /api/rfc/call - RFC 함수 호출"
 *                     - "GET /api/rfc/status - RFC 풀 상태"
 *                     - "GET /api-docs - API 문서 (Swagger UI)"
 */
// 기본 엔드포인트
app.get('/', (req, res) => {
  res.json({
    message: 'SAP RFC Bridge Server',
    version: require('../package.json').version,
    endpoints: [
      'GET /health - 헬스체크',
      'POST /api/rfc/call - RFC 함수 호출',
      'GET /api/rfc/status - RFC 풀 상태',
      'GET /api/rfc/system-info - SAP 시스템 정보',
      'GET /api-docs - API 문서 (Swagger UI)',
      'GET /api-docs.json - OpenAPI 스펙 (JSON)'
    ]
  });
});

// 에러 핸들링 미들웨어
app.use((err, req, res, next) => {
  logger.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// 404 핸들링
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.path} not found`
  });
});

// 서버 시작
async function startServer() {
  try {
    // SAP JCo 매니저 초기화
    await initializeSapManager();
    
    app.listen(PORT, () => {
      logger.info(`SAP RFC Bridge Server started on port ${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV}`);
      logger.info(`SAP Connector: JCo (Java Connector)`);
      logger.info(`Health check: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', () => {
  logger.info('Received SIGINT, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  logger.info('Received SIGTERM, shutting down gracefully...');
  process.exit(0);
});

startServer();

module.exports = app;
