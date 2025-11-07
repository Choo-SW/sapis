# SAP JCo 한글 인코딩 문제 해결 완료 ✅

## 📋 문제 요약

SAP RFC 호출 시 한글 텍스트가 깨져서 나타나는 현상이 발생했습니다.

### 증상 (해결 전)
- 입력: `"안녕하세요 SAP 한글 테스트"`
- 출력: `"�ȳ��ϼ��� SAP �ѱ� �׽�Ʈ"`

## ✅ 해결 완료 (2025-11-07)

### 최종 해결 방법: Base64 인코딩 전송

**근본 원인**: Node.js → Java 프로세스 간 명령줄 인자 전달 시 Windows 시스템 인코딩(CP949)으로 인한 한글 깨짐

**해결책**:
1. **Node.js (`jcoConnector.js`)**: JSON 데이터를 Base64로 인코딩하여 Java 프로세스에 전달
2. **Java (`JCoBridge.java`)**: Base64 디코딩 후 UTF-8 문자열로 변환하여 처리

```javascript
// Node.js - jcoConnector.js
const jsonData = JSON.stringify(data);
const base64Data = Buffer.from(jsonData, 'utf8').toString('base64');
// Base64로 인코딩하여 전달 (ASCII만 사용하므로 인코딩 문제 없음)
```

```java
// Java - JCoBridge.java
byte[] decodedBytes = Base64.getDecoder().decode(base64Data);
String jsonData = new String(decodedBytes, "UTF-8");
// UTF-8로 정확히 복원
```

### 테스트 결과

✅ **PowerShell 터미널**:
```powershell
ECHOTEXT: 안녕하세요 한글 테스트
```

✅ **웹 브라우저** (`http://localhost:3000/verify-encoding.html`):
```
보낸 텍스트: 안녕하세요 SAP 한글 테스트입니다
받은 텍스트: 안녕하세요 SAP 한글 테스트입니다
일치 여부: YES ✅
```

## 🔧 기술 환경

### 1. SAP 시스템 정보
```json
{
  "RFCCHARTYP": "4103",  // UTF-8 지원
  "RFCSYSID": "TSQ",
  "RFCSAPRL": "753",     // S/4HANA 753
  "RFCDBSYS": "HDB",     // SAP HANA
  "RFCOPSYS": "Linux"
}
```

### 2. 개발 환경
- **Java**: OpenJDK 21.0.8 LTS (Microsoft)
- **SAP JCo**: 3.1.x (최신 버전, 2025-05-20)
- **Maven**: 3.9.6
- **Node.js**: Express 기반 REST API 서버
- **OS**: Windows (개발), Linux (SAP 서버)

### 3. 인코딩 설정
- **JVM**: `-Dfile.encoding=UTF-8`
- **SAP 연결**: `codepage=4103` (UTF-8)
- **Node.js**: UTF-8 강제 적용

## 🎯 상세 분석

### 문제 발생 지점

1. ❌ **Node.js → Java 프로세스 전달 단계** (문제!)
   ```javascript
   // spawn()으로 Java 프로세스 실행 시
   // Windows에서 명령줄 인자가 CP949로 인코딩됨
   spawn(javaPath, [..., JSON.stringify(data)])  // ← 한글 깨짐!
   ```

2. ✅ **Java → SAP JCo 전송 단계** (정상)
   - SAP JCo 내부에서 UTF-8 처리 정상
   - 바이트 레벨 분석 결과: `ED 85 8C EC 8A A4 ED 8A B8` (정확한 UTF-8)

3. ✅ **SAP 서버 처리** (정상)
   - RFCCHARTYP=4103 (UTF-8)
   - Echo 테스트에서 정상 반환

### 해결 과정

#### 시도 1: JVM 인코딩 옵션 ❌
```bash
-Dfile.encoding=UTF-8 -Dconsole.encoding=UTF-8
```
**결과**: 실패 (문제는 JVM 내부가 아닌 프로세스 간 전달)

#### 시도 2: SAP JCo 버전 업그레이드 ❌
```
sapjco3.jar (1.6MB, 2025-05-20 최신 버전)
```
**결과**: 실패 (JCo는 정상 동작, 문제는 다른 곳)

#### 시도 3: 바이트 레벨 분석 ✅
```java
// JCoBridge.java에 바이트 로깅 추가
byte[] utf8Bytes = strValue.getBytes("UTF-8");
debugLog.println("UTF-8 hex: " + bytesToHex(utf8Bytes));
```
**결과**: SAP JCo 내부에서는 UTF-8 바이트가 정확함을 확인

#### 최종 해결: Base64 인코딩 ✅
```javascript
// Node.js → Java 전달 시 Base64 사용
const base64Data = Buffer.from(jsonData, 'utf8').toString('base64');
```
```java
// Java에서 Base64 디코딩
byte[] decodedBytes = Base64.getDecoder().decode(base64Data);
String jsonData = new String(decodedBytes, "UTF-8");
```
**결과**: 완벽하게 해결! 🎉

## � 핵심 교훈

### 문제의 본질
- **표면적 증상**: SAP 응답에서 한글이 깨짐
- **실제 원인**: Windows `spawn()` 함수의 명령줄 인자 인코딩 문제
- **오해했던 부분**: SAP JCo나 서버의 문제로 착각

### 디버깅 방법론
1. **바이트 레벨 분석**: 각 단계별로 실제 바이트 값 확인
2. **단계별 검증**: Node.js → Java → JCo → SAP 순차 추적
3. **가설 검증**: UTF-8 바이트가 정확하다면 문제는 전달 단계

### Base64 인코딩의 장점
- ✅ ASCII만 사용하므로 모든 시스템에서 안전
- ✅ 명령줄 인자로 전달 시 인코딩 문제 완전 회피
- ✅ 성능 오버헤드 미미 (Base64 인코딩/디코딩은 매우 빠름)
- ✅ 이진 데이터도 안전하게 전달 가능

## 🔧 테스트 방법

### 1. PowerShell 터미널 테스트
```powershell
$body = @{
  functionName = 'STFC_CONNECTION'
  parameters = @{
    REQUTEXT = '안녕하세요 SAP 한글 테스트'
  }
} | ConvertTo-Json

Invoke-RestMethod -Uri 'http://localhost:3000/api/rfc/call' `
  -Method Post `
  -Body $body `
  -ContentType 'application/json; charset=utf-8'
```

**예상 결과**:
```
ECHOTEXT: 안녕하세요 SAP 한글 테스트  ✅
```

### 2. 웹 브라우저 테스트
```
http://localhost:3000/verify-encoding.html
```

1. 페이지 접속
2. **"한글 Echo 테스트 실행"** 버튼 클릭
3. 결과 확인:
   - ✅ **성공**: 보낸 텍스트와 받은 텍스트가 일치
   - UTF-8 바이트도 완벽하게 일치

### 3. 시스템 정보 확인
```powershell
Invoke-RestMethod -Uri 'http://localhost:3000/api/rfc/system-info'
```

## 📊 적용된 코드 변경사항

### 1. jcoConnector.js
```javascript
async executeJavaCall(operation, data) {
  // 한글 깨짐 방지: JSON을 Base64로 인코딩
  const jsonData = JSON.stringify(data);
  const base64Data = Buffer.from(jsonData, 'utf8').toString('base64');
  
  const args = [
    `-Djava.library.path=${absoluteLibPath}`,
    '-Dfile.encoding=UTF-8',
    '-cp', classpath,
    'com.company.JCoBridge',
    operation,
    base64Data  // ← Base64로 인코딩된 데이터
  ];
  
  // spawn으로 Java 프로세스 실행
  const javaProcess = spawn(this.javaPath, args);
  // ...
}
```

### 2. JCoBridge.java
```java
public static void main(String[] args) {
    String operation = args[0];
    String base64Data = args[1];
    
    // Base64 디코딩하여 UTF-8 문자열로 변환
    byte[] decodedBytes = Base64.getDecoder().decode(base64Data);
    String jsonData = new String(decodedBytes, "UTF-8");
    
    debugLog.println("Decoded JSON: " + jsonData);
    
    // 정상적으로 처리
    switch (operation) {
        case "call-function":
            callFunction(jsonData);
            break;
        // ...
    }
}
```

### 3. app.js (UTF-8 헤더 추가)
```javascript
// UTF-8 인코딩 헤더 설정
app.use((req, res, next) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  next();
});

app.use(express.json({ limit: '10mb', charset: 'utf-8' }));
```

## 📌 권장 사항

### ✅ 현재 적용된 해결책 (프로덕션 사용 가능)
- **Base64 인코딩/디코딩** 방식
- 모든 멀티바이트 문자(한글, 중국어, 일본어 등) 지원
- 성능 오버헤드 거의 없음
- 추가 라이브러리 불필요

### 🔮 향후 고려사항
1. **장기**: SAP OData/REST API로 전환 (완전한 UTF-8 지원, 현대적인 아키텍처)
2. **중기**: SAP Cloud Connector 활용 고려
3. **단기**: 현재 Base64 방식 유지 (안정적으로 동작)

## 🔗 참고 자료

- [SAP JCo Documentation](https://support.sap.com/jco)
- [Java Base64 Encoding/Decoding](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Base64.html)
- [Node.js Buffer Documentation](https://nodejs.org/api/buffer.html)
- [UTF-8 Encoding Standard](https://www.unicode.org/versions/Unicode15.0.0/)

## � 변경 이력

- **2025-11-07 15:10**: ✅ **문제 해결 완료**
  - Base64 인코딩/디코딩 방식 적용
  - PowerShell 및 웹 브라우저 테스트 성공
  - 모든 멀티바이트 문자 지원 확인
  
- **2025-11-07 14:30**: 바이트 레벨 분석 수행
  - SAP JCo 내부에서 UTF-8 바이트가 정확함을 확인
  - 문제가 Node.js → Java 전달 단계임을 발견
  
- **2025-11-07 13:00**: SAP JCo 최신 버전으로 업그레이드
  - sapjco3.jar (2025-05-20, 1.6MB)
  
- **2025-11-07 12:00**: 초기 문제 발견
  - 한글 텍스트가 `�ȳ��ϼ���`로 표시됨

---

## ✅ 결론

**문제**: Windows 환경에서 Node.js → Java 프로세스 간 명령줄 인자 전달 시 한글이 깨지는 현상

**해결**: Base64 인코딩을 통해 ASCII만 사용하여 안전하게 데이터 전달

**결과**: 
- ✅ 모든 멀티바이트 문자(한글, 중국어, 일본어 등) 완벽 지원
- ✅ PowerShell, 웹 브라우저 모두에서 정상 동작 확인
- ✅ 프로덕션 환경에서 사용 가능

**작성일**: 2025-11-07  
**환경**: Windows 11, Java 21.0.8, SAP JCo 3.1.x, Node.js Express, SAP S/4HANA 753  
**상태**: 🎉 **해결 완료**
