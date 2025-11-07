# API 응답 구조 가이드

## 📌 최신 개선 사항 (2025-11-07)

### v2.1 - Success/Error 표시 방식 변경
- **변경 전**: `"success": true/false` (boolean)
- **변경 후**: `"result": "S"/"E"` (string)
- **이유**: SAP 표준 메시지 타입 규약과 일치 (S=Success, E=Error)

### v2.0 - 응답 구조 단순화
- 중첩된 `exportParameters`, `tableParameters` 제거
- 모든 필드가 `data` 레벨에 평평하게 배치

---

## 🎯 현재 응답 구조 (v2.1)

### ✅ 성공 응답
```javascript
{
  "result": "S",                    // 성공: "S", 실패: "E"
  "functionName": "STFC_CONNECTION",
  "data": {
    // Export 파라미터가 최상위 레벨에 바로 나옴
    "ECHOTEXT": "한글테스트",
    "RESPTEXT": "SAP R/3...",
    
    // 테이블도 최상위 레벨에 바로 나옴
    "MY_TABLE": {
      "columns": [
        {"name": "FUNCNAME", "type": "CHAR", "length": "30", "description": "Function name"},
        {"name": "GROUPNAME", "type": "CHAR", "length": "26", "description": "Group name"}
      ],
      "rows": [
        {"FUNCNAME": "STFC_CONNECTION", "GROUPNAME": "STFC"},
        {"FUNCNAME": "STFC_STRUCTURE", "GROUPNAME": "STFC"}
      ]
    }
  },
  "timestamp": "2025-11-07T06:47:50.435Z",
  "connector": "jco",
  "duration": "5842ms"  // 일부 엔드포인트에서 제공
}
```

### ❌ 에러 응답
```javascript
{
  "result": "E",              // 에러: "E"
  "functionName": "UNKNOWN_FUNCTION",
  "data": {
    "message": "Function UNKNOWN_FUNCTION not found",
    "type": "RuntimeException"
  }
}
```

## 🎯 사용 예제

### 성공/에러 체크
```javascript
// JavaScript / Node.js
const response = await callSapFunction('STFC_CONNECTION', {...});

if (response.result === 'S') {
  console.log('성공:', response.data);
} else if (response.result === 'E') {
  console.error('에러:', response.data.message);
}
```

```powershell
# PowerShell
$response = Invoke-RestMethod -Uri "..." -Method POST -Body $body

if ($response.result -eq 'S') {
  Write-Host "성공: $($response.data)"
} elseif ($response.result -eq 'E') {
  Write-Error "에러: $($response.data.message)"
}
```

```python
# Python
response = requests.post('...', json={...}).json()

if response['result'] == 'S':
    print('성공:', response['data'])
elif response['result'] == 'E':
    print('에러:', response['data']['message'])
```

### 데이터 접근
```javascript
// 간단한 필드 접근
const echoText = response.data.ECHOTEXT;
const table = response.data.MY_TABLE;
```

## 📊 테이블 구조

테이블은 `columns`와 `rows` 두 가지 키를 가집니다:

```javascript
{
  "MY_TABLE": {
    "columns": [
      {
        "name": "FUNCNAME",       // 컬럼 이름
        "type": "CHAR",           // 데이터 타입
        "length": "30",           // 길이
        "description": "..."      // 설명
      }
    ],
    "rows": [
      {
        "FUNCNAME": "STFC_CONNECTION",
        "GROUPNAME": "STFC"
      }
    ]
  }
}
```

### 테이블 컬럼 정보 접근
```javascript
// 컬럼 목록
const columns = response.result.data.MY_TABLE.columns;

// 컬럼 이름 배열
const columnNames = columns.map(col => col.name);
// ["FUNCNAME", "GROUPNAME", ...]

// 특정 컬럼 정보
const funcnameColumn = columns.find(col => col.name === 'FUNCNAME');
console.log(funcnameColumn.type);    // "CHAR"
console.log(funcnameColumn.length);  // "30"
```

### 테이블 데이터 접근
```javascript
// 모든 행
const rows = response.result.data.MY_TABLE.rows;

// 첫 번째 행
const firstRow = rows[0];
console.log(firstRow.FUNCNAME);  // "STFC_CONNECTION"

// 행 개수
const rowCount = rows.length;

// 반복 처리
rows.forEach(row => {
  console.log(row.FUNCNAME, row.GROUPNAME);
});
```

## 🔍 실전 예제

### 1. Echo 테스트 (간단한 Export 파라미터)
```javascript
const response = await fetch('http://localhost:3000/api/rfc/call', {
  method: 'POST',
  headers: {'Content-Type': 'application/json; charset=utf-8'},
  body: JSON.stringify({
    functionName: 'STFC_CONNECTION',
    parameters: {REQUTEXT: '안녕하세요'}
  })
});

const data = await response.json();

if (data.result === 'S') {
  console.log(data.data.ECHOTEXT);    // "안녕하세요"
  console.log(data.data.RESPTEXT);    // "SAP R/3 Rel. 753..."
} else {
  console.error('에러:', data.data.message);
}
```

### 2. 함수 검색 (테이블 포함)
```javascript
const response = await fetch('http://localhost:3000/api/rfc/call', {
  method: 'POST',
  headers: {'Content-Type': 'application/json; charset=utf-8'},
  body: JSON.stringify({
    functionName: 'RFC_FUNCTION_SEARCH',
    parameters: {FUNCNAME: 'STFC*'}
  })
});

const data = await response.json();

if (data.result === 'S') {
  const funcList = data.data.FUNCTIONS;
  
  // 컬럼 정보
  console.log('컬럼:', funcList.columns.map(c => c.name));
  
  // 데이터
  funcList.rows.forEach(row => {
    console.log(`${row.FUNCNAME}: ${row.STEXT}`);
  });
} else {
  console.error('검색 실패:', data.data.message);
}
```

### 3. HTML 테이블 생성
```javascript
if (data.result === 'S') {
  const table = data.data.MY_TABLE;
  
  // 컬럼 헤더
  const headers = table.columns.map(col => col.name);
  
  // HTML 생성
  let html = '<table><thead><tr>';
  headers.forEach(h => html += `<th>${h}</th>`);
  html += '</tr></thead><tbody>';
  
  table.rows.forEach(row => {
    html += '<tr>';
    headers.forEach(h => html += `<td>${row[h] || ''}</td>`);
    html += '</tr>';
  });
  
  html += '</tbody></table>';
}

## 💡 핵심 개선점

1. **SAP 표준 준수**: `result: "S"/"E"` 형식으로 SAP MESSAGE-TYPE 규약과 일치
2. **중첩 제거**: `exportParameters`, `tableParameters` 같은 중간 레벨 제거
3. **직관적 접근**: 모든 필드가 `data` 아래에 평평하게 배치
4. **일관성**: Export 파라미터든 테이블이든 동일한 레벨에서 접근
5. **간결한 메타데이터**: 필수 정보만 포함 (name, type, length, description)

## 🎉 마이그레이션 가이드

### v2.0 → v2.1 (Success/Error 표시 변경)

```javascript
// 변경 전 (v2.0)
if (response.success === true) {
  // 성공 처리
}

// 변경 후 (v2.1)
if (response.result === 'S') {
  // 성공 처리
}
```

### v1.x → v2.x (구조 평면화)

```javascript
// 변경 전 (v1.x)
const value = response.result.data.exportParameters.FIELD_NAME;
const table = response.result.data.tableParameters.TABLE_NAME;

// 변경 후 (v2.x)
const value = response.data.FIELD_NAME;
const table = response.data.TABLE_NAME;
```

테이블 구조:
```javascript
// 변경 전
table.metadata  // 복잡한 메타데이터
table.rows      // 행 데이터
table.rowCount  // 행 개수

// 변경 후
table.columns   // 간단한 컬럼 정보
table.rows      // 행 데이터 (동일)
// rowCount는 table.rows.length로 계산
```

---
**업데이트**: 2025-11-07  
**버전**: 2.1.0  
**상태**: ✅ 적용 완료
