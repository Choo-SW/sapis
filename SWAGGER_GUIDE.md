# Swagger UI 사용 가이드

## 📚 API 문서 접속

### Swagger UI
브라우저에서 다음 URL로 접속:

```
http://localhost:3000/api-docs
```

**특징**:
- 🎨 **인터랙티브 UI**: 브라우저에서 직접 API 테스트 가능
- 🔐 **인증 없이 접근**: Swagger UI는 Basic Authentication 제외
- 📝 **자동 문서화**: JSDoc 주석에서 자동 생성
- 🧪 **Try it out**: 각 API를 실제로 호출하여 테스트

### OpenAPI 스펙 (JSON)
```
http://localhost:3000/api-docs.json
```

---

## 🎯 Swagger UI 사용법

### 1. 브라우저에서 접속
```
http://localhost:3000/api-docs
```

### 2. API 선택
- **RFC** 태그: SAP RFC 관련 API
- **System** 태그: 시스템 상태 확인 API

### 3. API 테스트

#### Step 1: Authorize (인증 설정)
1. 우측 상단 **Authorize** 버튼 클릭
2. **BasicAuth** 섹션에서:
   - Username: `kbws_gwadmin`
   - Password: `90f2625397947ffe39bb4422907de0f973b556939c8fae0f7cb12cf1141df1e9`
3. **Authorize** 클릭
4. **Close** 클릭

#### Step 2: API 호출
1. 테스트할 API 엔드포인트 클릭 (예: `POST /api/rfc/call`)
2. **Try it out** 버튼 클릭
3. Request body 수정:
```json
{
  "functionName": "STFC_CONNECTION",
  "parameters": {
    "REQUTEXT": "안녕하세요"
  }
}
```
4. **Execute** 버튼 클릭
5. **Responses** 섹션에서 결과 확인

---

## 📊 API 엔드포인트

### RFC APIs (인증 필요)

#### 1. POST /api/rfc/call
**설명**: SAP RFC 함수 호출

**요청 예제**:
```json
{
  "functionName": "STFC_CONNECTION",
  "parameters": {
    "REQUTEXT": "한글테스트"
  }
}
```

**응답 예제**:
```json
{
  "result": "S",
  "functionName": "STFC_CONNECTION",
  "data": {
    "ECHOTEXT": "한글테스트",
    "RESPTEXT": "SAP R/3 Rel. 753   Sysid: TSQ"
  },
  "timestamp": "2025-11-07T06:47:50.435Z",
  "connector": "jco"
}
```

#### 2. GET /api/rfc/status
**설명**: SAP 커넥터 상태 조회

**응답 예제**:
```json
{
  "result": "S",
  "functionName": "STATUS",
  "data": {
    "connectorStatus": {
      "connector": "jco",
      "status": "ready",
      "manager": "SapManager"
    },
    "timestamp": "2025-11-07T06:47:50.435Z"
  }
}
```

#### 3. GET /api/rfc/system-info
**설명**: SAP 시스템 정보 조회

**응답 예제**:
```json
{
  "result": "S",
  "functionName": "RFC_SYSTEM_INFO",
  "data": {
    "FAST_SER_VERS": "1",
    "MAXIMAL_RESOURCES": "16",
    "S4_HANA": "X"
  },
  "duration": "5842ms",
  "timestamp": "2025-11-07T06:48:02.556Z",
  "connector": "jco"
}
```

### System APIs (인증 불필요)

#### 4. GET /health
**설명**: 헬스체크

**응답 예제**:
```json
{
  "status": "OK",
  "timestamp": "2025-11-07T06:47:50.435Z",
  "version": "2.1.0"
}
```

#### 5. GET /
**설명**: API 기본 정보

**응답 예제**:
```json
{
  "message": "SAP RFC Bridge Server",
  "version": "2.1.0",
  "endpoints": [
    "GET /health - 헬스체크",
    "POST /api/rfc/call - RFC 함수 호출",
    "GET /api/rfc/status - RFC 풀 상태",
    "GET /api/rfc/system-info - SAP 시스템 정보",
    "GET /api-docs - API 문서 (Swagger UI)",
    "GET /api-docs.json - OpenAPI 스펙 (JSON)"
  ]
}
```

---

## 🔐 인증 설정

### Swagger UI에서 인증

1. **Authorize** 버튼 클릭
2. Username과 Password 입력
3. **Authorize** → **Close**
4. 이후 모든 API 호출에 자동으로 인증 헤더 추가

### cURL에서 인증

```bash
# 기본 인증
curl -X POST http://localhost:3000/api/rfc/call \
  -u "kbws_gwadmin:90f2625397947ffe39bb4422907de0f973b556939c8fae0f7cb12cf1141df1e9" \
  -H "Content-Type: application/json" \
  -d '{
    "functionName": "STFC_CONNECTION",
    "parameters": {
      "REQUTEXT": "테스트"
    }
  }'

# Base64 인코딩 방식
curl -X POST http://localhost:3000/api/rfc/call \
  -H "Authorization: Basic a2J3c19nd2FkbWluOjkwZjI2MjUzOTc5NDdmZmUzOWJiNDQyMjkwN2RlMGY5NzNiNTU2OTM5YzhmYWUwZjdjYjEyY2YxMTQxZGYxZTk=" \
  -H "Content-Type: application/json" \
  -d '{
    "functionName": "STFC_CONNECTION",
    "parameters": {
      "REQUTEXT": "테스트"
    }
  }'
```

### PowerShell에서 인증

```powershell
# Credential 생성
$username = "kbws_gwadmin"
$password = ConvertTo-SecureString "90f2625397947ffe39bb4422907de0f973b556939c8fae0f7cb12cf1141df1e9" -AsPlainText -Force
$credential = New-Object System.Management.Automation.PSCredential($username, $password)

# API 호출
$body = @{
    functionName = "STFC_CONNECTION"
    parameters = @{
        REQUTEXT = "한글테스트"
    }
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3000/api/rfc/call" `
    -Method POST `
    -Credential $credential `
    -Body $body `
    -ContentType "application/json; charset=utf-8"
```

---

## 🎨 Swagger UI 커스터마이징

### config/swagger.js 수정

#### API 정보 변경
```javascript
info: {
  title: 'SAP JCo Bridge API',
  version: '2.1.0',
  description: 'Your custom description...'
}
```

#### 서버 URL 추가
```javascript
servers: [
  {
    url: 'http://localhost:3000',
    description: 'Development server'
  },
  {
    url: 'https://api.production.com',
    description: 'Production server'
  }
]
```

#### 태그 추가
```javascript
tags: [
  {
    name: 'RFC',
    description: 'SAP RFC function call operations'
  },
  {
    name: 'Custom',
    description: 'Custom operations'
  }
]
```

---

## 📝 JSDoc 주석 추가 방법

### 기본 구조
```javascript
/**
 * @swagger
 * /api/endpoint:
 *   post:
 *     tags: [TagName]
 *     summary: 간단한 설명
 *     description: 상세 설명
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               param1:
 *                 type: string
 *     responses:
 *       200:
 *         description: 성공
 */
router.post('/endpoint', (req, res) => {
  // Implementation
});
```

### 스키마 참조
```javascript
/**
 * @swagger
 * /api/endpoint:
 *   post:
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RFCCallRequest'
 *     responses:
 *       200:
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 */
```

### 예제 추가
```javascript
/**
 * @swagger
 * /api/endpoint:
 *   post:
 *     requestBody:
 *       content:
 *         application/json:
 *           examples:
 *             example1:
 *               summary: 예제 1
 *               value:
 *                 param1: value1
 *             example2:
 *               summary: 예제 2
 *               value:
 *                 param1: value2
 */
```

---

## 🚀 프로덕션 배포

### 환경 변수 설정

`.env`:
```properties
# Swagger UI 비활성화 (선택사항)
SWAGGER_ENABLED=false

# 프로덕션 서버 URL
SWAGGER_SERVER_URL=https://api.production.com
```

### Swagger 조건부 활성화

`src/app.js`:
```javascript
// 개발 환경에서만 Swagger UI 활성화
if (process.env.NODE_ENV !== 'production' || process.env.SWAGGER_ENABLED === 'true') {
  app.use('/api-docs', swaggerUi.serve);
  app.get('/api-docs', swaggerUi.setup(swaggerSpec));
}
```

---

## 🔍 문제 해결

### Swagger UI가 로드되지 않음

1. 패키지 설치 확인:
```bash
npm list swagger-ui-express swagger-jsdoc
```

2. 서버 로그 확인:
```bash
npm start
# 또는
pm2 logs sap-jco-bridge
```

### API가 Swagger에 표시되지 않음

1. JSDoc 주석 형식 확인
2. `config/swagger.js`의 `apis` 경로 확인:
```javascript
apis: ['./src/routes/*.js', './src/app.js']
```

3. 서버 재시작

### 인증이 작동하지 않음

1. `.env` 파일 확인:
```properties
ENABLE_AUTH=true
AUTH_USERNAME=your_username
AUTH_PASSWORD=your_password
```

2. Swagger UI에서 **Authorize** 클릭 후 인증 정보 입력

---

## 📚 참고 자료

- [Swagger UI 공식 문서](https://swagger.io/docs/specification/about/)
- [OpenAPI 3.0 스펙](https://swagger.io/specification/)
- [swagger-jsdoc GitHub](https://github.com/Surnet/swagger-jsdoc)
- [swagger-ui-express GitHub](https://github.com/scottie1984/swagger-ui-express)

---

**업데이트**: 2025-11-07  
**버전**: 1.0.0  
**Swagger 버전**: OpenAPI 3.0.0
