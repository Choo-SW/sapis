# 프로젝트 구조

## 📁 전체 디렉토리 구조

```
sapis/
├── src/                          # 소스 코드
│   ├── app.js                    # Express 애플리케이션 메인
│   ├── routes/                   # API 라우트
│   │   └── rfc.js                # SAP RFC API 엔드포인트
│   ├── services/                 # 비즈니스 로직
│   │   ├── sapManager.js         # SAP 관리자 (고수준 API)
│   │   └── jcoConnector.js       # JCo 커넥터 (저수준 API)
│   └── utils/                    # 유틸리티
│       └── logger.js             # 로깅 시스템
│
├── public/                       # 정적 파일
│   ├── index.html                # 웹 UI 메인 페이지
│   └── js/                       # 프론트엔드 JavaScript
│       └── app.js                # UI 로직
│
├── java-bridge/                  # Java JCo 브리지
│   ├── src/main/java/            # Java 소스 코드
│   │   └── com/company/
│   │       └── JCoBridge.java    # SAP JCo 브리지 구현
│   ├── pom.xml                   # Maven 빌드 설정
│   └── target/                   # Maven 빌드 출력 (생성됨)
│
├── lib/                          # 라이브러리
│   ├── sapjco3.jar               # SAP JCo 라이브러리
│   ├── sapjco3.dll               # JCo 네이티브 라이브러리 (Windows)
│   ├── libsapjco3.so             # JCo 네이티브 라이브러리 (Linux)
│   ├── jco-bridge.jar            # 빌드된 Java 브리지
│   └── gson.jar                  # JSON 라이브러리
│
├── test/                         # 테스트 파일
│   └── rfc-test.js               # API 테스트
│
├── scripts/                      # 유틸리티 스크립트
│   └── setup.ps1                 # 초기 설정 스크립트
│
├── logs/                         # 로그 파일 (자동 생성)
│   └── app.log                   # 애플리케이션 로그
│
├── .env                          # 환경 변수 (Git에서 제외)
├── .env.example                  # 환경 변수 템플릿
├── .gitignore                    # Git 제외 파일 목록
├── package.json                  # Node.js 의존성
├── package-lock.json             # Node.js 의존성 잠금 파일
└── README.md                     # 프로젝트 문서
```

## 🔑 핵심 파일 설명

### 백엔드 (Node.js)

#### `src/app.js`
- Express 서버 메인 진입점
- 미들웨어 설정 (CORS, Helmet, Morgan)
- 라우트 등록
- SAP Manager 초기화

#### `src/routes/rfc.js`
- RFC 함수 호출 API: `POST /api/rfc/call`
- SAP 상태 확인 API: `GET /api/rfc/status`
- 시스템 정보 API: `GET /api/rfc/system-info`
- BAPI 호출 API: `POST /api/rfc/bapi`
- 테이블 조회 API: `POST /api/rfc/table`

#### `src/services/sapManager.js`
- 고수준 SAP 인터페이스
- 응답 정규화
- 에러 처리
- 비즈니스 로직

#### `src/services/jcoConnector.js`
- Java 프로세스 실행
- JCo 라이브러리 통신
- 연결 풀 관리
- 개발 모드 Mock 데이터

#### `src/utils/logger.js`
- Winston 기반 로깅
- 파일 및 콘솔 출력
- 로그 레벨 관리

### 프론트엔드

#### `public/index.html`
- 웹 UI 메인 페이지
- 반응형 디자인
- 테스트 인터페이스

#### `public/js/app.js`
- SAP 함수 호출 로직
- API 통신
- UI 상태 관리
- 디버그 기능

### Java 브리지

#### `java-bridge/src/main/java/com/company/JCoBridge.java`
- SAP JCo API 래퍼
- JSON 입출력 처리
- 연결 관리
- 파라미터 변환

#### `java-bridge/pom.xml`
- Maven 프로젝트 설정
- Java 21 컴파일러 설정
- 의존성 관리
- 패키징 설정

### 라이브러리

#### `lib/sapjco3.jar`
- SAP 공식 Java Connector
- RFC 함수 호출 기능
- 버전: 3.1.0

#### `lib/jco-bridge.jar`
- 컴파일된 Java 브리지
- Maven으로 빌드됨
- Node.js와 JCo 간 통신

#### `lib/gson.jar`
- Google JSON 라이브러리
- Java 객체 <-> JSON 변환

### 설정 파일

#### `.env`
- 환경 변수 설정
- SAP 연결 정보
- Java 경로
- 포트 설정

#### `package.json`
- Node.js 프로젝트 메타데이터
- 의존성 목록
- npm 스크립트

#### `.gitignore`
- Git 버전 관리 제외 파일
- 민감한 정보 보호
- 빌드 출력물 제외

## 🚀 빌드 프로세스

### Java 브리지 빌드
```bash
cd java-bridge
mvn clean package
```

**출력**: `lib/jco-bridge.jar`

### Node.js 의존성 설치
```bash
npm install
```

## 📦 배포 파일

프로덕션 환경에 배포할 때 필요한 파일들:

```
sapis/
├── src/                    # ✅ 필수
├── public/                 # ✅ 필수
├── lib/                    # ✅ 필수
│   ├── sapjco3.jar
│   ├── sapjco3.dll / libsapjco3.so
│   ├── jco-bridge.jar
│   └── gson.jar
├── node_modules/           # ✅ npm install로 생성
├── .env                    # ✅ 환경별로 설정
├── package.json            # ✅ 필수
└── package-lock.json       # ✅ 권장
```

**제외할 파일**:
- `java-bridge/` (이미 빌드됨)
- `test/` (프로덕션 불필요)
- `logs/` (자동 생성)
- `.git/` (버전 관리)

## 🔐 보안 주의사항

### `.env` 파일
- **절대 Git에 커밋하지 마세요**
- SAP 자격 증명 포함
- 서버별로 다른 설정 사용

### `lib/` 디렉토리
- SAP 라이선스 준수
- JCo 라이브러리 배포 제한
- 공식 채널에서만 다운로드

## 📊 로그 파일

### `logs/app.log`
- 애플리케이션 모든 활동 기록
- RFC 호출 이력
- 에러 추적
- 일일 로테이션 권장

## 🧪 테스트 파일

### `test/rfc-test.js`
- API 엔드포인트 테스트
- 연결 테스트
- 샘플 RFC 호출

실행:
```bash
npm test
```

## 📝 개발 워크플로우

1. **환경 설정**: `.env` 파일 생성
2. **의존성 설치**: `npm install`
3. **Java 빌드**: `npm run build:java`
4. **개발 서버 시작**: `npm run dev`
5. **테스트**: `npm test`
6. **프로덕션 빌드**: `npm start`

## 🔧 유지보수

### Java 버전 업그레이드
1. `java-bridge/pom.xml`에서 버전 변경
2. `npm run build:java` 실행
3. `.env`의 `JAVA_HOME` 업데이트

### Node.js 의존성 업데이트
```bash
npm update
npm audit fix
```

### SAP JCo 라이브러리 업데이트
1. SAP Service Marketplace에서 다운로드
2. `lib/` 디렉토리의 파일 교체
3. `java-bridge/pom.xml`에서 버전 업데이트
4. Java 브리지 재빌드

---

**마지막 업데이트**: 2025-11-07  
**프로젝트 버전**: 2.0.0  
**Java 버전**: 21.0.8 LTS
