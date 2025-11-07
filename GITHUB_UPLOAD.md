# GitHub 업로드 가이드

## 📋 준비사항

### 1. Git 설치 확인

```bash
git --version
```

### 2. GitHub 계정 설정

```bash
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
```

---

## 🚀 저장소 생성 및 업로드

### 1. GitHub에서 저장소 생성

1. https://github.com 접속
2. 우측 상단 `+` → `New repository` 클릭
3. 저장소 설정:
   - **Repository name**: `sapis`
   - **Description**: `SAP JCo Bridge Server - REST API for SAP RFC calls`
   - **Visibility**: Private 또는 Public 선택
   - **Initialize**: README, .gitignore, license 체크 해제 (이미 있음)
4. `Create repository` 클릭

### 2. 로컬 저장소 초기화

```powershell
# 프로젝트 디렉토리로 이동
cd d:\ws\kbws\sapis

# Git 저장소 초기화 (아직 안 했다면)
git init

# 현재 상태 확인
git status
```

### 3. 민감한 파일 제외 확인

`.gitignore` 파일이 다음 항목을 포함하는지 확인:

```
# Environment variables
.env
.env.local
.env.development
.env.production

# JCo Destination files (sensitive)
*.jcoDestination

# Logs
logs/
*.log

# PM2
.pm2/
```

### 4. 파일 추가 및 커밋

```powershell
# 모든 파일 추가
git add .

# 커밋
git commit -m "Initial commit: SAP JCo Bridge Server v2.1

Features:
- Java 21 LTS support
- SAP JCo 3.1 integration
- UTF-8 Korean character support (Base64 encoding)
- Flattened response structure
- SAP-style result codes (S/E)
- Table column metadata
- Basic Authentication
- PM2 process management
- Linux compatibility
- Comprehensive documentation"
```

### 5. 원격 저장소 연결

```powershell
# GitHub 저장소 URL로 연결
git remote add origin https://github.com/Choo-SW/sapis.git

# 연결 확인
git remote -v
```

### 6. Push

```powershell
# main 브랜치로 push
git branch -M main
git push -u origin main
```

---

## 🔐 인증 방법

### Personal Access Token (권장)

1. GitHub 설정: https://github.com/settings/tokens
2. `Generate new token (classic)` 클릭
3. 권한 설정:
   - `repo` (전체 선택)
   - `workflow`
4. 토큰 복사 (한 번만 표시됨!)
5. Push 시 비밀번호 대신 토큰 사용

```powershell
# Username: Choo-SW
# Password: ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx (토큰)
```

### SSH 키 (대안)

```powershell
# SSH 키 생성
ssh-keygen -t ed25519 -C "your.email@example.com"

# 공개 키 확인
cat ~/.ssh/id_ed25519.pub

# GitHub에 공개 키 등록
# https://github.com/settings/keys

# SSH URL로 변경
git remote set-url origin git@github.com:Choo-SW/sapis.git
```

---

## 📝 업데이트 푸시

### 변경사항 푸시

```powershell
# 변경된 파일 확인
git status

# 변경사항 추가
git add .

# 커밋
git commit -m "Add PM2 configuration and Linux deployment guide"

# 푸시
git push origin main
```

### 특정 파일만 푸시

```powershell
# 특정 파일만 추가
git add ecosystem.config.json
git add LINUX_DEPLOYMENT.md

# 커밋
git commit -m "Update PM2 and deployment documentation"

# 푸시
git push origin main
```

---

## 🏷️ 태그 및 릴리스

### 버전 태그 생성

```powershell
# 태그 생성
git tag -a v2.1.0 -m "Release v2.1.0

Features:
- SAP-style result codes (S/E)
- Basic Authentication
- PM2 process management
- Linux deployment support
- Enhanced documentation"

# 태그 푸시
git push origin v2.1.0

# 모든 태그 푸시
git push origin --tags
```

### GitHub Release 생성

1. GitHub 저장소 페이지 → `Releases` 탭
2. `Create a new release` 클릭
3. Tag 선택: `v2.1.0`
4. Release title: `SAP JCo Bridge v2.1.0`
5. Description 작성:

```markdown
## 🎉 Release v2.1.0

### ✨ New Features
- **SAP-style Result Codes**: Changed from `success: true/false` to `result: "S"/"E"`
- **Basic Authentication**: Optional API authentication with username/password
- **PM2 Support**: Production-ready process management
- **Linux Compatibility**: Full support for Ubuntu, RHEL, CentOS

### 📊 Improvements
- Flattened response structure for easier data access
- Table column metadata (name, type, length, description)
- Enhanced Korean (UTF-8) character support via Base64 encoding
- Comprehensive Linux deployment documentation

### 📚 Documentation
- Added `LINUX_DEPLOYMENT.md` - Complete Linux installation guide
- Added `RESPONSE_FORMAT_V21.md` - Response format migration guide
- Updated `README.md` with PM2 usage examples
- Updated `API_RESPONSE_GUIDE.md` with new format

### 🔧 Technical Details
- Java 21 LTS
- SAP JCo 3.1
- Node.js 18+
- PM2 process manager
- Express 4.x

### 📦 Installation
See [LINUX_DEPLOYMENT.md](./LINUX_DEPLOYMENT.md) for detailed installation instructions.

### 🔐 Security
- Basic Authentication support
- Environment variable protection
- Secure credential management
```

6. `Publish release` 클릭

---

## 🌿 브랜치 전략

### Feature 브랜치

```powershell
# 새 기능 브랜치 생성
git checkout -b feature/new-feature

# 작업 후 커밋
git add .
git commit -m "Add new feature"

# 푸시
git push origin feature/new-feature

# GitHub에서 Pull Request 생성
```

### Hotfix 브랜치

```powershell
# Hotfix 브랜치 생성
git checkout -b hotfix/critical-bug

# 수정 후 커밋
git add .
git commit -m "Fix critical bug"

# 푸시
git push origin hotfix/critical-bug

# Pull Request 생성 후 main으로 병합
```

---

## 📊 저장소 현황

### 파일 구조

```
sapis/
├── .github/              # GitHub Actions (미래)
├── config/               # 설정 파일
├── java-bridge/          # Java JCo 브리지
├── lib/                  # JCo 라이브러리 (제외)
├── logs/                 # 로그 (제외)
├── public/               # 웹 UI
├── scripts/              # 유틸리티 스크립트
├── src/                  # Node.js 소스
├── test/                 # 테스트
├── .env.example          # 환경 변수 템플릿
├── .gitignore            # Git 제외 파일
├── ecosystem.config.json # PM2 설정
├── package.json          # Node.js 의존성
├── LINUX_DEPLOYMENT.md   # Linux 배포 가이드
├── API_RESPONSE_GUIDE.md # API 응답 가이드
├── RESPONSE_FORMAT_V21.md # 응답 형식 v2.1
└── README.md             # 프로젝트 README
```

### 제외된 파일 (보안)

- `.env` - SAP 인증 정보
- `*.jcoDestination` - SAP 연결 설정
- `logs/` - 로그 파일
- `node_modules/` - npm 의존성
- `lib/*.jar` - JCo 라이브러리 (용량 큼)

---

## ✅ 업로드 완료 체크리스트

- [ ] `.gitignore` 파일 확인
- [ ] `.env` 파일이 Git에 포함되지 않았는지 확인
- [ ] `README.md` 작성 완료
- [ ] 라이센스 파일 추가 (선택)
- [ ] GitHub 저장소 생성
- [ ] 로컬 Git 저장소 초기화
- [ ] 원격 저장소 연결
- [ ] 초기 커밋 및 푸시
- [ ] 저장소 설명 (Description) 추가
- [ ] 토픽 (Topics) 추가: `sap`, `jco`, `java`, `nodejs`, `rest-api`
- [ ] README 배지 추가 (선택)

---

## 🎯 다음 단계

### 1. GitHub Actions CI/CD (선택)

`.github/workflows/ci.yml`:
```yaml
name: CI

on: [push, pull_request]

jobs:
  build:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '20'
    
    - name: Setup Java
      uses: actions/setup-java@v3
      with:
        java-version: '21'
        distribution: 'temurin'
    
    - name: Install dependencies
      run: npm install
    
    - name: Build Java bridge
      run: cd java-bridge && mvn clean package
    
    - name: Run tests
      run: npm test
```

### 2. Docker 지원 (선택)

`Dockerfile`:
```dockerfile
FROM node:20-alpine

# Java 21 설치
RUN apk add --no-cache openjdk21

WORKDIR /app

COPY package*.json ./
RUN npm install --production

COPY . .

EXPOSE 3000

CMD ["npm", "start"]
```

---

**작성일**: 2025-11-07  
**작성자**: GitHub Copilot
