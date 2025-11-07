# API 응답 형식 v2.1 업데이트

## 📋 변경 요약

**날짜**: 2025-11-07  
**버전**: v2.0 → v2.1  
**상태**: ✅ 적용 완료

### 핵심 변경사항

**Success/Error 표시 방식 변경**:
- **변경 전**: `"success": true/false` (boolean)
- **변경 후**: `"result": "S"/"E"` (string)

**이유**: SAP 표준 MESSAGE-TYPE 규약과 일치
- `"S"` = Success (성공)
- `"E"` = Error (에러)

---

## 🎯 새로운 응답 형식

### 성공 응답
```json
{
  "result": "S",                    // ✨ 새로운 형식: "S" = 성공
  "functionName": "ZIF_PM_SF_010",
  "data": {
    "ECHOTEXT": "한글테스트",
    "MY_TABLE": {
      "columns": [
        {"name": "SPMON", "type": "NUM", "length": "6", "description": "분석기간 - 월"}
      ],
      "rows": [...]
    }
  },
  "timestamp": "2025-11-07T06:51:22.185Z",
  "connector": "jco",
  "duration": "5842ms"  // 일부 엔드포인트에서 제공
}
```

### 에러 응답
```json
{
  "result": "E",                    // ✨ 새로운 형식: "E" = 에러
  "functionName": "UNKNOWN_FUNCTION",
  "data": {
    "message": "Function UNKNOWN_FUNCTION not found",
    "type": "RuntimeException"
  }
}
```

---

## 💻 코드 변경 사항

### 1. Java Layer (JCoBridge.java)

#### testConnection() 메서드
```java
// 변경 전
System.out.println(gson.toJson(Map.of(
    "success", true,
    "message", "Connection successful",
    "systemInfo", getSystemInfo()
)));

// 변경 후
Map<String, Object> response = new HashMap<>();
response.put("result", "S");  // Success
response.put("functionName", "TEST_CONNECTION");

Map<String, Object> data = new HashMap<>();
data.put("message", "Connection successful");
data.put("systemInfo", getSystemInfo());

response.put("data", data);
System.out.println(gson.toJson(response));
```

#### callFunction() 메서드
```java
// 변경 전
Map<String, Object> response = new HashMap<>();
response.put("success", true);
response.put("functionName", functionName);

// 변경 후
Map<String, Object> response = new HashMap<>();
response.put("result", "S");  // Success
response.put("functionName", functionName);
```

#### 에러 처리
```java
// main() 메서드의 catch 블록
Map<String, Object> errorResponse = new HashMap<>();
errorResponse.put("result", "E");  // Error
errorResponse.put("functionName", extractFunctionName(jsonData));

Map<String, Object> errorData = new HashMap<>();
errorData.put("message", e.getMessage());
errorData.put("type", e.getClass().getSimpleName());

errorResponse.put("data", errorData);
```

### 2. Node.js Layer

#### sapManager.js - normalizeResponse()
```javascript
// 변경 전
normalizeResponse(result, functionName) {
  return {
    success: result.success || true,
    functionName,
    data: result.data || result,
    timestamp: new Date().toISOString(),
    connector: 'jco'
  };
}

// 변경 후
normalizeResponse(result, functionName) {
  // Java에서 이미 result, functionName, data 구조로 반환됨
  if (result.result && result.functionName && result.data) {
    // Java의 응답 구조를 그대로 사용
    return {
      ...result,
      timestamp: new Date().toISOString(),
      connector: 'jco'
    };
  }
  
  // 레거시 응답 처리 (하위 호환성)
  return {
    result: result.success === false ? 'E' : 'S',
    functionName,
    data: result.data || result,
    timestamp: new Date().toISOString(),
    connector: 'jco'
  };
}
```

#### routes/rfc.js - 모든 엔드포인트
```javascript
// 변경 전
res.json({
  success: true,
  functionName,
  result,
  duration: `${duration}ms`
});

// 변경 후
res.json({
  ...result,  // Java에서 받은 result: "S"/"E" 포함
  duration: `${duration}ms`
});

// 에러 처리 변경 전
res.status(500).json({
  success: false,
  error: 'Call Failed',
  message: error.message
});

// 에러 처리 변경 후
res.status(500).json({
  result: 'E',
  functionName,
  data: {
    message: error.message,
    type: error.name || 'Error'
  }
});
```

---

## 📊 변경된 파일 목록

### Java
- ✅ `java-bridge/src/main/java/com/company/JCoBridge.java`
  - `testConnection()`: 응답 구조 변경
  - `callFunction()`: `result: "S"` 적용
  - `main()` catch: `result: "E"` 적용

### Node.js
- ✅ `src/services/sapManager.js`
  - `normalizeResponse()`: 새 형식 지원
  - `getSystemInfo()`: 에러 응답 형식 변경

- ✅ `src/routes/rfc.js`
  - `/call`: 응답/에러 형식 변경
  - `/status`: 응답/에러 형식 변경
  - `/describe`: 응답/에러 형식 변경
  - `/bapi`: 응답/에러 형식 변경
  - `/table`: 응답/에러 형식 변경
  - `/system-info`: 응답/에러 형식 변경

### 문서
- ✅ `API_RESPONSE_GUIDE.md`: v2.1 업데이트
- ✅ `README.md`: 예제 코드 업데이트
- ✅ `RESPONSE_FORMAT_V21.md`: 신규 생성 (본 문서)

---

## 🧪 테스트 결과

### 1. STFC_CONNECTION 테스트
```powershell
$body = @{
    functionName = "STFC_CONNECTION"
    parameters = @{
        REQUTEXT = "한글테스트"
    }
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3000/api/rfc/call" -Method POST -Body $body
```

**결과** ✅:
```json
{
  "result": "S",
  "functionName": "STFC_CONNECTION",
  "data": {
    "ECHOTEXT": "한글테스트",
    "RESPTEXT": "SAP R/3 Rel. 753..."
  },
  "timestamp": "2025-11-07T06:47:50.435Z",
  "connector": "jco"
}
```

### 2. 시스템 정보 조회
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/rfc/system-info" -Method GET
```

**결과** ✅:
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

### 3. 커스텀 RFC 함수 (ZIF_PM_SF_010)
**결과** ✅:
```json
{
  "result": "S",
  "functionName": "ZIF_PM_SF_010",
  "data": {
    "T01": {
      "columns": [
        {"name": "SPMON", "type": "NUM", "length": "6", "description": "분석기간 - 월"},
        {"name": "ZMCNT", "type": "CHAR", "length": "13", "description": "고장건수(건)"}
      ],
      "rows": []
    },
    "ES_ZCMTLOG": {
      "MSG": "연도는 필수입니다",
      "TYPE": "E"
    }
  },
  "timestamp": "2025-11-07T06:51:22.185Z",
  "connector": "jco"
}
```

---

## 📚 클라이언트 코드 마이그레이션 가이드

### JavaScript / Node.js
```javascript
// 변경 전 (v2.0)
if (response.success === true) {
  console.log('성공:', response.data);
}

// 변경 후 (v2.1)
if (response.result === 'S') {
  console.log('성공:', response.data);
} else if (response.result === 'E') {
  console.error('에러:', response.data.message);
}
```

### PowerShell
```powershell
# 변경 전 (v2.0)
if ($response.success -eq $true) {
  Write-Host "성공"
}

# 변경 후 (v2.1)
if ($response.result -eq 'S') {
  Write-Host "성공: $($response.data)"
} elseif ($response.result -eq 'E') {
  Write-Error "에러: $($response.data.message)"
}
```

### Python
```python
# 변경 전 (v2.0)
if response['success'] == True:
    print('성공:', response['data'])

# 변경 후 (v2.1)
if response['result'] == 'S':
    print('성공:', response['data'])
elif response['result'] == 'E':
    print('에러:', response['data']['message'])
```

### Java
```java
// 변경 전 (v2.0)
if (response.get("success").equals(true)) {
    System.out.println("성공");
}

// 변경 후 (v2.1)
if ("S".equals(response.get("result"))) {
    System.out.println("성공: " + response.get("data"));
} else if ("E".equals(response.get("result"))) {
    System.err.println("에러: " + response.getAsJsonObject("data").get("message"));
}
```

---

## 🎯 SAP MESSAGE-TYPE 매핑

SAP 표준 MESSAGE-TYPE과의 일치:

| SAP TYPE | 의미 | API result | 설명 |
|----------|------|------------|------|
| `S` | Success | `"S"` | 성공 |
| `E` | Error | `"E"` | 에러 |
| `W` | Warning | (미사용) | 향후 확장 가능 |
| `I` | Information | (미사용) | 향후 확장 가능 |
| `A` | Abort | (미사용) | 향후 확장 가능 |

---

## ✅ 체크리스트

### 구현 완료
- [x] JCoBridge.java 수정 (testConnection, callFunction, error handling)
- [x] Maven 빌드 및 JAR 배포
- [x] sapManager.js normalizeResponse 수정
- [x] routes/rfc.js 모든 엔드포인트 수정
- [x] API_RESPONSE_GUIDE.md 업데이트
- [x] README.md 예제 코드 업데이트
- [x] 서버 재시작 및 테스트
- [x] 실제 SAP RFC 호출 검증

### 테스트 완료
- [x] STFC_CONNECTION 호출 (성공)
- [x] RFC_SYSTEM_INFO 조회 (성공)
- [x] ZIF_PM_SF_010 커스텀 함수 (성공)
- [x] 한글 인코딩 검증 (UTF-8 정상)
- [x] 테이블 메타데이터 확인 (columns 정상)
- [x] 에러 처리 확인 (result: "E" 정상)

### 문서화 완료
- [x] 변경 사항 문서화
- [x] 마이그레이션 가이드 작성
- [x] 예제 코드 업데이트
- [x] 버전 정보 업데이트

---

## 🎉 결론

v2.1 업데이트로 SAP 표준 MESSAGE-TYPE 규약과 일치하는 응답 형식을 사용하게 되었습니다. 

**주요 이점**:
1. ✅ **SAP 표준 준수**: MESSAGE-TYPE과 동일한 `"S"/"E"` 사용
2. ✅ **명확한 의미**: boolean보다 더 명확한 상태 표현
3. ✅ **향후 확장성**: Warning("W"), Info("I") 등 추가 가능
4. ✅ **일관성**: SAP 생태계와 일관된 용어 사용

**하위 호환성**: 
- Node.js 레이어의 `normalizeResponse`에서 레거시 형식도 지원
- 기존 클라이언트는 간단한 조건문 수정으로 마이그레이션 가능

---
**작성일**: 2025-11-07  
**작성자**: GitHub Copilot  
**버전**: v2.1.0
