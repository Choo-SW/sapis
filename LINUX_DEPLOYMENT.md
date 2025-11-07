# Linux 배포 가이드

## 📋 시스템 요구사항

### 운영체제
- **Ubuntu**: 20.04 LTS, 22.04 LTS, 24.04 LTS
- **RHEL/CentOS**: 8.x, 9.x
- **기타**: Debian 11+, Amazon Linux 2023+

### 소프트웨어
- **Node.js**: 18.x 또는 20.x LTS
- **Java**: OpenJDK 21 LTS
- **Maven**: 3.9.x (빌드용)
- **PM2**: 최신 버전 (프로세스 관리)

### 하드웨어
- **CPU**: 2코어 이상
- **RAM**: 2GB 이상 (권장 4GB)
- **디스크**: 5GB 이상 여유 공간

---

## 🚀 설치 가이드

### 1. Java 21 LTS 설치

#### Ubuntu/Debian
```bash
# OpenJDK 21 설치
sudo apt update
sudo apt install -y openjdk-21-jdk

# 설치 확인
java -version

# JAVA_HOME 설정
echo 'export JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64' >> ~/.bashrc
echo 'export PATH=$JAVA_HOME/bin:$PATH' >> ~/.bashrc
source ~/.bashrc
```

#### RHEL/CentOS
```bash
# OpenJDK 21 설치
sudo dnf install -y java-21-openjdk java-21-openjdk-devel

# 설치 확인
java -version

# JAVA_HOME 설정
echo 'export JAVA_HOME=/usr/lib/jvm/java-21-openjdk' >> ~/.bashrc
echo 'export PATH=$JAVA_HOME/bin:$PATH' >> ~/.bashrc
source ~/.bashrc
```

### 2. Node.js 20 LTS 설치

#### Ubuntu/Debian
```bash
# NodeSource 저장소 추가
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -

# Node.js 설치
sudo apt install -y nodejs

# 설치 확인
node -v
npm -v
```

#### RHEL/CentOS
```bash
# NodeSource 저장소 추가
curl -fsSL https://rpm.nodesource.com/setup_20.x | sudo bash -

# Node.js 설치
sudo dnf install -y nodejs

# 설치 확인
node -v
npm -v
```

### 3. Maven 설치 (빌드용)

```bash
# Ubuntu/Debian
sudo apt install -y maven

# RHEL/CentOS
sudo dnf install -y maven

# 설치 확인
mvn -version
```

### 4. PM2 설치

```bash
# 전역 설치
sudo npm install -g pm2

# 설치 확인
pm2 -v

# 시스템 부팅 시 자동 시작 설정
pm2 startup
# 출력된 명령어를 복사하여 실행 (예: sudo env PATH=... )

# PM2 저장
pm2 save
```

---

## 📦 애플리케이션 설치

### 1. 프로젝트 클론

```bash
# Git 설치 (필요시)
sudo apt install -y git  # Ubuntu/Debian
sudo dnf install -y git  # RHEL/CentOS

# 프로젝트 클론
git clone https://github.com/Choo-SW/sapis.git
cd sapis
```

### 2. SAP JCo 라이브러리 설치

SAP Service Marketplace에서 **Linux x86_64용 SAP JCo 3.1** 다운로드:
- `sapjco3.jar`
- `libsapjco3.so`

```bash
# lib 디렉토리로 복사
cp /path/to/sapjco3.jar ./lib/
cp /path/to/libsapjco3.so ./lib/

# 실행 권한 부여
chmod +x ./lib/libsapjco3.so
```

### 3. Gson 라이브러리 다운로드

```bash
# Gson JAR 다운로드
cd lib
wget https://repo1.maven.org/maven2/com/google/code/gson/gson/2.10.1/gson-2.10.1.jar -O gson.jar
cd ..
```

### 4. Java 브리지 빌드

```bash
# 빌드
cd java-bridge
mvn clean package

# JAR 복사
cp target/jco-bridge-1.0.0.jar ../lib/bridge.jar
cd ..
```

### 5. Node.js 의존성 설치

```bash
npm install
```

### 6. 환경 설정

```bash
# .env 파일 생성
cp .env.example .env

# .env 파일 편집
nano .env
```

**.env 파일 예제**:
```properties
# Server Configuration
PORT=3000
NODE_ENV=production

# SAP Connection
SAP_ASHOST=10.10.20.105
SAP_SYSNR=00
SAP_CLIENT=100
SAP_USER=your_user
SAP_PASSWD=your_password
SAP_LANG=KO
SAP_CODEPAGE=4103

# Java Environment
JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64

# JCo Library Paths
JCO_JAR_PATH=./lib/sapjco3.jar
JCO_BRIDGE_PATH=./lib/bridge.jar
GSON_JAR_PATH=./lib/gson.jar
JCO_LIB_PATH=./lib

# Authentication (Basic Auth)
ENABLE_AUTH=true
AUTH_USERNAME=admin
AUTH_PASSWORD=your_secure_password_here

# Logging
LOG_LEVEL=info
LOG_FILE=logs/app.log
```

---

## 🎯 PM2로 실행

### 기본 실행

```bash
# 실행 스크립트에 권한 부여
chmod +x scripts/start-pm2.sh
chmod +x scripts/stop-pm2.sh

# PM2로 시작
./scripts/start-pm2.sh
```

### 수동 실행 (ecosystem.config.json 사용)

```bash
# 프로덕션 모드로 시작
pm2 start ecosystem.config.json --env production

# 개발 모드로 시작
pm2 start ecosystem.config.json --env development

# 상태 확인
pm2 status

# 로그 보기
pm2 logs sap-jco-bridge

# 실시간 모니터링
pm2 monit

# 재시작
pm2 restart sap-jco-bridge

# 중지
pm2 stop sap-jco-bridge

# 삭제
pm2 delete sap-jco-bridge
```

### 시스템 부팅 시 자동 시작

```bash
# PM2 startup 스크립트 생성
pm2 startup

# 출력된 명령어 실행 (예시)
sudo env PATH=$PATH:/usr/bin /usr/lib/node_modules/pm2/bin/pm2 startup systemd -u your_user --hp /home/your_user

# 현재 프로세스 목록 저장
pm2 save

# 부팅 후 자동 시작 확인
sudo systemctl status pm2-your_user
```

---

## 🔧 방화벽 설정

### Ubuntu/Debian (UFW)

```bash
# UFW 활성화
sudo ufw enable

# 포트 3000 허용
sudo ufw allow 3000/tcp

# 상태 확인
sudo ufw status
```

### RHEL/CentOS (firewalld)

```bash
# firewalld 시작
sudo systemctl start firewalld
sudo systemctl enable firewalld

# 포트 3000 허용
sudo firewall-cmd --permanent --add-port=3000/tcp
sudo firewall-cmd --reload

# 상태 확인
sudo firewall-cmd --list-ports
```

---

## 🔒 보안 설정

### 1. 전용 사용자 생성

```bash
# sapuser 생성
sudo useradd -m -s /bin/bash sapuser

# 프로젝트 소유권 변경
sudo chown -R sapuser:sapuser /path/to/sapis

# sapuser로 전환
sudo su - sapuser
```

### 2. 파일 권한 설정

```bash
# .env 파일 보호
chmod 600 .env

# 스크립트 실행 권한
chmod +x scripts/*.sh

# lib 디렉토리 권한
chmod 755 lib
chmod 644 lib/*.jar
chmod 755 lib/*.so
```

### 3. Nginx 리버스 프록시 (선택사항)

```bash
# Nginx 설치
sudo apt install -y nginx  # Ubuntu/Debian
sudo dnf install -y nginx  # RHEL/CentOS

# 설정 파일 생성
sudo nano /etc/nginx/sites-available/sap-jco-bridge
```

**/etc/nginx/sites-available/sap-jco-bridge**:
```nginx
server {
    listen 80;
    server_name your-domain.com;

    # HTTPS 리다이렉트
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    # SSL 인증서 (Let's Encrypt 사용)
    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;

    # 프록시 설정
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # Basic Auth 헤더 전달
        proxy_set_header Authorization $http_authorization;
        proxy_pass_header Authorization;
    }

    # 로그 설정
    access_log /var/log/nginx/sap-jco-bridge-access.log;
    error_log /var/log/nginx/sap-jco-bridge-error.log;
}
```

```bash
# 설정 활성화
sudo ln -s /etc/nginx/sites-available/sap-jco-bridge /etc/nginx/sites-enabled/

# Nginx 설정 테스트
sudo nginx -t

# Nginx 재시작
sudo systemctl restart nginx
sudo systemctl enable nginx
```

---

## 📊 모니터링

### PM2 모니터링

```bash
# 실시간 모니터링
pm2 monit

# 로그 확인
pm2 logs sap-jco-bridge --lines 100

# 메모리/CPU 사용량
pm2 status
```

### 시스템 로그

```bash
# PM2 systemd 로그
sudo journalctl -u pm2-your_user -f

# 애플리케이션 로그
tail -f logs/app.log
tail -f logs/pm2-out.log
tail -f logs/pm2-error.log
```

---

## 🛠️ 트러블슈팅

### libsapjco3.so 로드 실패

```bash
# LD_LIBRARY_PATH 확인
echo $LD_LIBRARY_PATH

# 수동 설정
export LD_LIBRARY_PATH=/path/to/sapis/lib:$LD_LIBRARY_PATH

# ecosystem.config.json에 추가
{
  "apps": [{
    "env": {
      "LD_LIBRARY_PATH": "/path/to/sapis/lib"
    }
  }]
}
```

### Java OutOfMemoryError

```bash
# ecosystem.config.json에서 메모리 제한 증가
{
  "apps": [{
    "max_memory_restart": "2G"
  }]
}
```

### SAP 연결 실패

```bash
# 네트워크 연결 확인
telnet 10.10.20.105 3300

# 방화벽 확인
sudo ufw status
sudo firewall-cmd --list-all

# SAP RFC 포트 확인 (33NN, NN = SYSNR)
# 예: SYSNR=00 → 포트 3300
```

---

## 📚 추가 리소스

- [PM2 공식 문서](https://pm2.keymetrics.io/)
- [SAP JCo 다운로드](https://support.sap.com/en/product/connectors/jco.html)
- [Node.js 공식 사이트](https://nodejs.org/)
- [OpenJDK 21](https://openjdk.org/projects/jdk/21/)

---

**업데이트**: 2025-11-07  
**버전**: 1.0.0
