# SAP JCo Bridge Server

REST API 서버로 SAP RFC 함수를 호출할 수 있는 브리지 서버입니다. Java 21 LTS와 SAP JCo (Java Connector) 3.1을 사용합니다.

## 🚀 주요 기능

- **REST API**: HTTP POST를 통한 SAP RFC 함수 호출
- **Java 21 LTS**: 최신 Java 21 LTS 런타임 지원
- **SAP JCo 3.1**: SAP 공식 Java Connector 사용
- **한글 완벽 지원**: UTF-8 멀티바이트 문자 완벽 처리 ✅
- **웹 인터페이스**: 브라우저에서 직접 테스트 가능한 UI 제공
- **실시간 로깅**: 모든 SAP 호출에 대한 상세 로그
- **Base64 인코딩**: 안전한 프로세스 간 데이터 전달

## 📋 필수 요구사항

### 소프트웨어
- **Node.js**: 18.0.0 이상
- **Java**: 21.0.0 이상 (OpenJDK 또는 Oracle JDK)
- **Maven**: 3.9.0 이상 (Java 빌드용)

### SAP JCo 라이브러리
SAP Service Marketplace에서 다운로드:
- `sapjco3.jar` - Java 클래스 라이브러리
- `sapjco3.dll` (Windows) 또는 `libsapjco3.so` (Linux) - 네이티브 라이브러리

## 📦 설치

### 1. 저장소 클론
```bash
git clone <repository-url>
cd sapis
```

### 2. Node.js 의존성 설치
```bash
npm install
```

### 3. SAP JCo 라이브러리 설치
다운로드한 SAP JCo 파일들을 `lib/` 폴더에 복사:
```
lib/
├── sapjco3.jar
├── sapjco3.dll (Windows)
├── libsapjco3.so (Linux)
└── gson.jar
```

### 4. Java 브리지 빌드
```bash
npm run build:java
```

또는 수동 빌드:
```bash
cd java-bridge
mvn clean package
```

빌드 완료 후 `lib/jco-bridge.jar` 파일이 생성됩니다.

### 5. 환경 변수 설정
`.env` 파일을 생성하고 SAP 연결 정보를 설정:

```properties
# Server Configuration
PORT=3000
NODE_ENV=development

# SAP JCo Configuration
SAP_ASHOST=your-sap-server
SAP_SYSNR=00
SAP_CLIENT=100
SAP_USER=your-username
SAP_PASSWD=your-password
SAP_LANG=KO

# Java Environment
JAVA_HOME=C:\Program Files\Microsoft\jdk-21.0.8.9-hotspot

# JCo Library Paths
JCO_JAR_PATH=./lib/sapjco3.jar
JCO_BRIDGE_PATH=./lib/jco-bridge.jar
GSON_JAR_PATH=./lib/gson.jar
JCO_LIB_PATH=./lib

# Logging
LOG_LEVEL=info
LOG_FILE=logs/app.log
```

## 🎯 사용법

### 서버 시작

#### 개발 모드 (nodemon 자동 재시작)
```bash
npm run dev
```

#### 프로덕션 모드 (일반 실행)
```bash
npm start
```

#### PM2로 프로덕션 실행 (권장)
```bash
# PM2 전역 설치 (한 번만)
npm install -g pm2

# Windows
pm2 start ecosystem.config.json --env production

# Linux
chmod +x scripts/start-pm2.sh
./scripts/start-pm2.sh

# PM2 명령어
pm2 status              # 상태 확인
pm2 logs sap-jco-bridge # 로그 보기
pm2 monit               # 실시간 모니터링
pm2 restart sap-jco-bridge  # 재시작
pm2 stop sap-jco-bridge     # 중지
pm2 delete sap-jco-bridge   # 삭제

# 시스템 부팅 시 자동 시작 (Linux)
pm2 startup
pm2 save
```

서버가 시작되면 다음 URL로 접속:
- 웹 인터페이스: http://localhost:3000
- 헬스체크: http://localhost:3000/health
- API 문서: http://localhost:3000/

### API 사용 예제

#### 1. RFC 함수 호출 (단순화된 응답 구조)
```bash
curl -X POST http://localhost:3000/api/rfc/call \
  -H "Content-Type: application/json; charset=utf-8" \
  -d '{
    "functionName": "STFC_CONNECTION",
    "parameters": {
      "REQUTEXT": "안녕하세요"
    }
  }'
```

**응답** (단순화된 구조):
```json
{
  "result": "S",
  "functionName": "STFC_CONNECTION",
  "data": {
    "ECHOTEXT": "안녕하세요",
    "RESPTEXT": "SAP R/3 Rel. 753..."
  },
  "timestamp": "2025-11-07T06:47:50.435Z",
  "connector": "jco"
}
```

**접근 방법**:
```javascript
// JavaScript
if (response.result === 'S') {
  const echoText = response.data.ECHOTEXT;
  console.log('성공:', echoText);
} else {
  console.error('에러:', response.data.message);
}

// PowerShell
if ($response.result -eq 'S') {
  $echoText = $response.data.ECHOTEXT
  Write-Host "성공: $echoText"
} else {
  Write-Error "에러: $($response.data.message)"
}
```

#### 2. 테이블 포함 호출
```bash
curl -X POST http://localhost:3000/api/rfc/call \
  -H "Content-Type: application/json; charset=utf-8" \
  -d '{
    "functionName": "RFC_FUNCTION_SEARCH",
    "parameters": {
      "FUNCNAME": "STFC*"
    }
  }'
```

**응답** (테이블 포함):
```json
{
  "result": "S",
  "functionName": "RFC_FUNCTION_SEARCH",
  "data": {
    "FUNCTIONS": {
      "columns": [
        {"name": "FUNCNAME", "type": "CHAR", "length": "30"},
        {"name": "GROUPNAME", "type": "CHAR", "length": "26"}
      ],
      "rows": [
        {"FUNCNAME": "STFC_CONNECTION", "GROUPNAME": "STFC"},
        {"FUNCNAME": "STFC_STRUCTURE", "GROUPNAME": "STFC"}
      ]
    }
  },
  "timestamp": "2025-11-07T06:47:50.435Z",
  "connector": "jco"
}
```

**접근 방법**:
```javascript
// 테이블 데이터
if (response.result === 'S') {
  const table = response.data.FUNCTIONS;
  const columnNames = table.columns.map(c => c.name);
  const rows = table.rows;

  // 반복 처리
  rows.forEach(row => {
    console.log(row.FUNCNAME, row.GROUPNAME);
  });
} else {
  console.error('호출 실패:', response.data.message);
}
```

자세한 내용은 [API_RESPONSE_GUIDE.md](./API_RESPONSE_GUIDE.md) 참조

#### 3. 파라미터와 함께 호출
```bash
curl -X POST http://localhost:3000/api/rfc/call \
  -H "Content-Type: application/json" \
  -d '{
    "functionName": "BAPI_USER_GET_DETAIL",
    "parameters": {
      "USERNAME": "USER01"
    }
  }'
```

#### 3. SAP 연결 상태 확인
```bash
curl http://localhost:3000/api/rfc/status
```

### 웹 인터페이스

브라우저에서 `http://localhost:3000` 접속하여:
- SAP 함수 호출 테스트
- 연결 상태 확인
- 샘플 요청 실행

## 📁 프로젝트 구조

```
sapis/
├── src/
│   ├── app.js                 # Express 서버 메인
│   ├── routes/
│   │   └── rfc.js             # RFC API 라우트
│   ├── services/
│   │   ├── sapManager.js      # SAP 매니저 (고수준 API)
│   │   └── jcoConnector.js    # JCo 커넥터 (저수준)
│   └── utils/
│       └── logger.js          # 로깅 유틸리티
├── public/
│   ├── index.html             # 웹 UI
│   └── js/
│       └── app.js             # 프론트엔드 JavaScript
├── java-bridge/
│   ├── src/main/java/
│   │   └── com/company/
│   │       └── JCoBridge.java # Java JCo 브리지
│   └── pom.xml                # Maven 빌드 설정
├── lib/
│   ├── sapjco3.jar            # SAP JCo 라이브러리
│   ├── sapjco3.dll            # 네이티브 라이브러리 (Windows)
│   ├── jco-bridge.jar         # 빌드된 Java 브리지
│   └── gson.jar               # JSON 처리 라이브러리
├── logs/                      # 로그 파일
├── .env                       # 환경 변수
├── package.json               # Node.js 의존성
└── README.md                  # 이 파일
```

## 🔧 Java 21 업그레이드 정보

이 프로젝트는 Java 21 LTS로 업그레이드되었습니다:

### 주요 변경사항
- **Java 버전**: 11 → 21
- **Maven Compiler Plugin**: 3.8.1 → 3.11.0
- **Gson 라이브러리**: 2.8.9 → 2.10.1
- **Maven Shade Plugin**: 3.2.4 → 3.5.1
- **SAP JCo**: 최신 버전 (2025-05-20, 1.6MB)

### 이점
- ✅ 최신 JVM 성능 최적화
- ✅ 향상된 보안 패치
- ✅ Virtual Threads 지원
- ✅ Pattern Matching 등 최신 Java 기능
- ✅ 장기 지원 (LTS) 보장

## 🌏 한글(멀티바이트) 지원

### 완벽한 UTF-8 지원 ✅
이 프로젝트는 한글, 중국어, 일본어 등 모든 멀티바이트 문자를 완벽하게 지원합니다.

**핵심 기술**:
- **Base64 인코딩**: Node.js → Java 프로세스 간 안전한 데이터 전달
- **UTF-8 강제 적용**: JVM 및 모든 레이어에서 UTF-8 사용
- **바이트 레벨 검증**: 각 단계에서 인코딩 정확성 보장

**테스트**:
```bash
# PowerShell 테스트
$body = @{
  functionName = 'STFC_CONNECTION'
  parameters = @{REQUTEXT = '안녕하세요 SAP 한글 테스트'}
} | ConvertTo-Json
Invoke-RestMethod -Uri 'http://localhost:3000/api/rfc/call' -Method Post -Body $body -ContentType 'application/json; charset=utf-8'
```

**웹 UI 테스트**:
```
http://localhost:3000/verify-encoding.html
```

자세한 내용은 [KOREAN_ENCODING_ISSUE.md](./KOREAN_ENCODING_ISSUE.md) 참조

## 🐛 트러블슈팅

### JCo 라이브러리를 찾을 수 없는 경우
```
Error: JCo libraries not found
```
**해결**: `lib/` 폴더에 모든 JCo 파일이 있는지 확인

### Java 버전 오류
```
Error: Unsupported class file major version
```
**해결**: Java 21 이상이 설치되어 있고 `JAVA_HOME`이 올바르게 설정되었는지 확인

### SAP 연결 실패
```
Error: JCo connection failed
```
**해결**: 
1. SAP 서버 주소와 포트 확인
2. 사용자 자격 증명 확인
3. 네트워크 연결 확인
4. SAP 시스템이 실행 중인지 확인

### 개발 모드에서 Mock 데이터 사용
`NODE_ENV=development`일 때 실제 SAP 연결 없이 Mock 데이터로 테스트 가능합니다.

## 📝 API 엔드포인트

### POST /api/rfc/call
RFC 함수 호출

**요청 본문**:
```json
{
  "functionName": "RFC_FUNCTION_NAME",
  "parameters": {
    "PARAM1": "value1",
    "PARAM2": "value2"
  }
}
```

**응답**:
```json
{
  "result": "S",
  "functionName": "RFC_FUNCTION_NAME",
  "data": {
    "FIELD1": "value1",
    "FIELD2": "value2"
  },
  "duration": "125ms",
  "timestamp": "2025-11-07T00:00:00.000Z",
  "connector": "jco"
}
```

**에러 응답**:
```json
{
  "result": "E",
  "functionName": "RFC_FUNCTION_NAME",
  "data": {
    "message": "Function not found",
    "type": "RuntimeException"
  }
}
```

### GET /api/rfc/status
SAP 커넥터 상태 조회

### GET /health
서버 헬스체크

## 🔒 보안 고려사항

1. **환경 변수**: `.env` 파일을 Git에 커밋하지 마세요
2. **HTTPS**: 프로덕션 환경에서는 HTTPS 사용
3. **인증**: API에 인증 메커니즘 추가 권장
4. **방화벽**: SAP 서버 접근 제한

## 📄 라이선스

MIT License

## 🤝 기여

이슈 리포트와 풀 리퀘스트를 환영합니다!

## 📧 지원

문제가 발생하면 이슈를 생성해주세요.

---

**버전**: 2.0.0  
**최종 업데이트**: 2025-11-07  
**Java 버전**: 21.0.8 LTS  
**SAP JCo 버전**: 3.1.x (최신)  
**한글 지원**: ✅ 완벽 지원 (Base64 인코딩 방식)
