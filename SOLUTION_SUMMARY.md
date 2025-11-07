# 한글 인코딩 문제 해결 요약 ✅

## 📌 문제
SAP RFC 호출 시 한글 텍스트가 깨지는 현상
- 입력: `"안녕하세요"` → 출력: `"�ȳ��ϼ���"`

## 🎯 근본 원인
Windows 환경에서 Node.js의 `spawn()` 함수가 Java 프로세스에 명령줄 인자를 전달할 때 **시스템 기본 인코딩(CP949)**을 사용하여 한글이 깨짐

## ✅ 해결 방법
**Base64 인코딩/디코딩 방식 적용**

### 1. Node.js (jcoConnector.js)
```javascript
// JSON 데이터를 Base64로 인코딩하여 전달
const jsonData = JSON.stringify(data);
const base64Data = Buffer.from(jsonData, 'utf8').toString('base64');

spawn(javaPath, [..., base64Data])  // ASCII만 사용하므로 안전
```

### 2. Java (JCoBridge.java)
```java
// Base64 디코딩하여 UTF-8 문자열로 복원
byte[] decodedBytes = Base64.getDecoder().decode(base64Data);
String jsonData = new String(decodedBytes, "UTF-8");
```

## 📊 테스트 결과

### ✅ PowerShell
```powershell
ECHOTEXT: 안녕하세요 한글 테스트
```

### ✅ 웹 브라우저
```
보낸: 안녕하세요 SAP 한글 테스트입니다
받은: 안녕하세요 SAP 한글 테스트입니다
일치: YES ✅
```

## 🔧 적용된 파일
1. `src/services/jcoConnector.js` - Base64 인코딩 추가
2. `java-bridge/src/main/java/com/company/JCoBridge.java` - Base64 디코딩 추가
3. `src/app.js` - UTF-8 헤더 설정

## 💡 핵심 교훈
- **문제 지점**: Node.js → Java 프로세스 간 데이터 전달
- **해결 원리**: Base64는 ASCII만 사용하므로 모든 시스템에서 안전
- **적용 범위**: 한글뿐만 아니라 모든 멀티바이트 문자 지원

## 🎉 최종 상태
- **상태**: ✅ 완전 해결
- **지원 문자**: 한글, 중국어, 일본어 등 모든 UTF-8 문자
- **프로덕션 사용**: 가능
- **성능 영향**: 미미 (Base64 인코딩/디코딩은 매우 빠름)

---
**작성일**: 2025-11-07  
**작성자**: GitHub Copilot  
**상세 문서**: [KOREAN_ENCODING_ISSUE.md](./KOREAN_ENCODING_ISSUE.md)
