require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');

const rfcRouter = require('./routes/rfc');
const { logger } = require('./utils/logger');
const { initializeSapManager } = require('./services/sapManager');
const { basicAuth } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

// UTF-8 인코딩 헤더 설정
app.use((req, res, next) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  next();
});

// 보안 및 미들웨어 설정
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      connectSrc: ["'self'"]
    }
  }
}));
app.use(cors());
app.use(express.json({ limit: '10mb', charset: 'utf-8' }));
app.use(express.urlencoded({ extended: true, charset: 'utf-8' }));

// 정적 파일 서빙
app.use(express.static(path.join(__dirname, '..', 'public')));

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

// Basic Authentication 미들웨어 (환경 변수로 활성화)
app.use(basicAuth);

// 라우트 설정
app.use('/api/rfc', rfcRouter);

// 헬스체크 엔드포인트
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    version: require('../package.json').version
  });
});

// 기본 엔드포인트
app.get('/', (req, res) => {
  res.json({
    message: 'SAP RFC Bridge Server',
    version: require('../package.json').version,
    endpoints: [
      'GET /health - 헬스체크',
      'POST /api/rfc/call - RFC 함수 호출',
      'GET /api/rfc/status - RFC 풀 상태'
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
