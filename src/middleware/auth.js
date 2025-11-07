/**
 * Basic Authentication Middleware
 * 
 * 환경 변수 설정:
 * - ENABLE_AUTH=true (인증 활성화)
 * - AUTH_USERNAME=admin (사용자명)
 * - AUTH_PASSWORD=your-secure-password (비밀번호)
 */

const { logger } = require('../utils/logger');

// Basic Authentication 파싱 함수
function parseBasicAuth(authHeader) {
  if (!authHeader || !authHeader.startsWith('Basic ')) {
    return null;
  }

  try {
    const base64Credentials = authHeader.substring(6);
    const credentials = Buffer.from(base64Credentials, 'base64').toString('utf-8');
    const [username, password] = credentials.split(':');
    return { username, password };
  } catch (error) {
    logger.error('Failed to parse Basic Auth header:', error);
    return null;
  }
}

// Basic Authentication 미들웨어
function basicAuth(req, res, next) {
  // 인증 비활성화 시 통과
  const enableAuth = process.env.ENABLE_AUTH === 'true';
  if (!enableAuth) {
    return next();
  }

  // Health check, API 문서, 루트 엔드포인트는 인증 제외
  const publicPaths = ['/health', '/api-docs', '/api-docs.json', '/'];
  if (publicPaths.includes(req.path) || req.path.startsWith('/api-docs/')) {
    return next();
  }

  const authHeader = req.headers.authorization;
  const credentials = parseBasicAuth(authHeader);

  // 환경 변수에서 인증 정보 가져오기
  const validUsername = process.env.AUTH_USERNAME || 'admin';
  const validPassword = process.env.AUTH_PASSWORD || 'changeme';

  // 인증 정보 검증
  if (!credentials || 
      credentials.username !== validUsername || 
      credentials.password !== validPassword) {
    
    logger.warn(`Authentication failed from ${req.ip} - Path: ${req.path}`);
    
    // 401 Unauthorized 응답
    res.setHeader('WWW-Authenticate', 'Basic realm="SAP JCo Bridge"');
    return res.status(401).json({
      result: 'E',
      functionName: 'AUTH',
      data: {
        message: 'Authentication required',
        type: 'AuthenticationError'
      }
    });
  }

  // 인증 성공
  logger.debug(`Authenticated user: ${credentials.username} from ${req.ip}`);
  next();
}

module.exports = { basicAuth };
