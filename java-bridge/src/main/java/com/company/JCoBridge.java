package com.company;

import com.sap.conn.jco.*;
import com.sap.conn.jco.ext.DestinationDataProvider;
import com.sap.conn.jco.ext.DestinationDataEventListener;
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import java.util.*;
import java.io.*;
import java.nio.charset.Charset;

public class JCoBridge {
    private static JCoDestination destination;
    private static Gson gson = new Gson();
    private static PrintWriter debugLog;
    private static volatile CustomDestinationDataProvider customProvider;
    private static final Object PROVIDER_LOCK = new Object();
    
    static {
        try {
            debugLog = new PrintWriter(new FileWriter("encoding-debug.log", true), true);
            debugLog.println("=== JCoBridge Started at " + new Date() + " ===");
            debugLog.println("Default Charset: " + Charset.defaultCharset());
            debugLog.println("File Encoding: " + System.getProperty("file.encoding"));
        } catch (IOException e) {
            e.printStackTrace();
        }
    }

    public static void main(String[] args) {
        if (args.length < 2) {
            System.err.println("Usage: java JCoBridge <operation> <base64-json-data>");
            System.exit(1);
        }

        String operation = args[0];
        String base64Data = args[1];
        String jsonData;

        try {
            // Base64 디코딩하여 UTF-8 문자열로 변환
            byte[] decodedBytes = Base64.getDecoder().decode(base64Data);
            jsonData = new String(decodedBytes, "UTF-8");
            
            debugLog.println("=== Received Data ===");
            debugLog.println("Base64 length: " + base64Data.length());
            debugLog.println("Decoded JSON length: " + jsonData.length());
            debugLog.println("Decoded JSON: " + jsonData);
            
        } catch (Exception e) {
            System.err.println("Failed to decode Base64 data: " + e.getMessage());
            System.exit(1);
            return;
        }

        try {
            switch (operation) {
                case "test-connection":
                    testConnection(jsonData);
                    break;
                case "call-function":
                    callFunction(jsonData);
                    break;
                default:
                    System.err.println("Unknown operation: " + operation);
                    System.exit(1);
            }
        } catch (Exception e) {
            // 에러도 동일한 구조로 반환
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("result", "E");  // Error
            errorResponse.put("functionName", extractFunctionName(jsonData));
            
            Map<String, Object> errorData = new HashMap<>();
            errorData.put("message", e.getMessage());
            errorData.put("type", e.getClass().getSimpleName());
            
            errorResponse.put("data", errorData);
            
            String errorJson = gson.toJson(errorResponse);
            System.err.println("Error: " + e.getMessage());
            e.printStackTrace();
            System.out.println(errorJson);
            System.exit(1);
        }
    }
    
    private static String extractFunctionName(String jsonData) {
        try {
            JsonObject data = JsonParser.parseString(jsonData).getAsJsonObject();
            if (data.has("functionName")) {
                return data.get("functionName").getAsString();
            }
        } catch (Exception e) {
            // Ignore
        }
        return "";
    }

    private static void testConnection(String jsonData) throws JCoException {
        JsonObject params = JsonParser.parseString(jsonData).getAsJsonObject();
        
        // JCo Destination 생성
        createDestination(params);
        
        // 연결 테스트
        destination.ping();
        try {
            System.err.println("[JCo] Ping OK. DestAttributes=" + destination.getAttributes());
        } catch (Exception ignore) {}
        
        // 통일된 응답 구조 사용
        Map<String, Object> response = new HashMap<>();
        response.put("result", "S");  // Success
        response.put("functionName", "TEST_CONNECTION");
        
        Map<String, Object> data = new HashMap<>();
        data.put("message", "Connection successful");
        data.put("systemInfo", getSystemInfo());
        
        response.put("data", data);
        System.out.println(gson.toJson(response));
    }

    private static void callFunction(String jsonData) throws JCoException {
        JsonObject data = JsonParser.parseString(jsonData).getAsJsonObject();
        String functionName = data.get("functionName").getAsString();
        JsonObject parameters = data.getAsJsonObject("parameters");
        JsonObject connectionParams = data.getAsJsonObject("connectionParams");
        
        // JCo Destination 생성
        createDestination(connectionParams);
        
        // 함수 호출
        JCoFunction function = destination.getRepository().getFunction(functionName);
        if (function == null) {
            throw new RuntimeException("Function " + functionName + " not found");
        }
        
        // 입력 파라미터 설정 + 콘솔 로깅(stderr)
        if (parameters != null) {
            System.err.println("[JCo] Calling " + functionName + " with params: " + parameters.toString());
            setParameters(function.getImportParameterList(), parameters);
        } else {
            System.err.println("[JCo] Calling " + functionName + " with no params");
        }
        
        // 함수 실행
        function.execute(destination);
        
        // 최상위 결과 구조 생성
        Map<String, Object> response = new HashMap<>();
        response.put("result", "S");  // Success
        response.put("functionName", functionName);
        
        // data 객체 생성
        Map<String, Object> dataMap = new HashMap<>();
        
        // Export 파라미터를 data에 추가
        JCoParameterList exportParams = function.getExportParameterList();
        if (exportParams != null && exportParams.getFieldCount() > 0) {
            Map<String, Object> exports = convertParameterList(exportParams);
            for (Map.Entry<String, Object> entry : exports.entrySet()) {
                dataMap.put(entry.getKey(), entry.getValue());
            }
        }
        
        // Table 파라미터를 data에 추가
        JCoParameterList tableParams = function.getTableParameterList();
        if (tableParams != null && tableParams.getFieldCount() > 0) {
            Map<String, Object> tables = convertTableParameters(tableParams);
            for (Map.Entry<String, Object> entry : tables.entrySet()) {
                dataMap.put(entry.getKey(), entry.getValue());
            }
        }
        
        response.put("data", dataMap);
        
        // 콘솔 로깅(stderr) + 기존 stdout JSON 유지
        String resultJson = gson.toJson(response);
        if (debugLog != null) debugLog.println("Result JSON: " + resultJson);
        System.err.println("[JCo] Result: " + resultJson);
        System.out.println(resultJson);
    }

    private static void ensureCustomProvider() {
        synchronized (PROVIDER_LOCK) {
            if (customProvider == null) {
                customProvider = new CustomDestinationDataProvider();
                if (!com.sap.conn.jco.ext.Environment.isDestinationDataProviderRegistered()) {
                    com.sap.conn.jco.ext.Environment.registerDestinationDataProvider(customProvider);
                }
            }
        }
    }

    private static void createDestination(JsonObject params) throws JCoException {
        // 파일 기반 우선 (값이 비어있지 않을 때만)
        if (params != null) {
            String dn = null;
            if (params.has("destinationName") && !params.get("destinationName").isJsonNull()) {
                dn = params.get("destinationName").getAsString();
            } else if (params.has("destName") && !params.get("destName").isJsonNull()) {
                dn = params.get("destName").getAsString();
            }
            if (dn != null && !dn.trim().isEmpty()) {
                createDestinationFromFile(params);
                return;
            }
        }
        String destinationName = "BRIDGE_DEST";
        try {
            destination = JCoDestinationManager.getDestination(destinationName);
        } catch (JCoException e) {
            Properties connectProperties = new Properties();
            connectProperties.setProperty("jco.client.client", params.get("client").getAsString());
            connectProperties.setProperty("jco.client.user", params.get("user").getAsString());
            connectProperties.setProperty("jco.client.passwd", params.get("passwd").getAsString());
            connectProperties.setProperty("jco.client.lang", params.get("lang").getAsString());

            boolean useMsgServer = params.has("mshost") && !params.get("mshost").isJsonNull()
                    && params.get("mshost").getAsString().trim().length() > 0
                    && params.has("r3name") && !params.get("r3name").isJsonNull()
                    && params.get("r3name").getAsString().trim().length() > 0
                    && params.has("group") && !params.get("group").isJsonNull()
                    && params.get("group").getAsString().trim().length() > 0;

            if (useMsgServer) {
                connectProperties.setProperty("jco.client.mshost", params.get("mshost").getAsString());
                connectProperties.setProperty("jco.client.r3name", params.get("r3name").getAsString());
                connectProperties.setProperty("jco.client.group", params.get("group").getAsString());
                if (params.has("msserv") && !params.get("msserv").isJsonNull()) {
                    connectProperties.setProperty("jco.client.msserv", params.get("msserv").getAsString());
                }
                if (debugLog != null) debugLog.println("Connection mode: Message Server (LB). mshost=" + params.get("mshost").getAsString());
            } else {
                connectProperties.setProperty("jco.client.ashost", params.get("ashost").getAsString());
                connectProperties.setProperty("jco.client.sysnr", params.get("sysnr").getAsString());
                if (debugLog != null) debugLog.println("Connection mode: Direct App Server. ashost=" + params.get("ashost").getAsString() + ", sysnr=" + params.get("sysnr").getAsString());
            }

            if (params.has("codepage") && !params.get("codepage").isJsonNull()) {
                String cp = params.get("codepage").getAsString();
                if (cp != null && !cp.isBlank()) {
                    connectProperties.setProperty("jco.client.codepage", cp);
                    if (debugLog != null) debugLog.println("Applied jco.client.codepage=" + cp);
                }
            }

            connectProperties.setProperty("jco.destination.pool_capacity", "3");
            connectProperties.setProperty("jco.destination.peak_limit", "10");

            if (debugLog != null) {
                debugLog.println("Creating destination with SAP standard properties");
                debugLog.println("Lang: " + params.get("lang").getAsString());
                debugLog.println("JVM file.encoding: " + System.getProperty("file.encoding"));
            }

            // 등록 및 적용
            ensureCustomProvider();
            customProvider.setDestinationProperties(destinationName, connectProperties);
            destination = JCoDestinationManager.getDestination(destinationName);
            try {
                if (debugLog != null && destination != null) {
                    debugLog.println("Destination Attributes: " + destination.getAttributes());
                }
            } catch (Exception ignore) {}
        }
    }

    // jcoDestination 파일 기반 Destination 생성
    private static void createDestinationFromFile(JsonObject params) throws JCoException {
        String destName = null;
        if (params.has("destinationName") && !params.get("destinationName").isJsonNull()) {
            destName = params.get("destinationName").getAsString();
        } else if (params.has("destName") && !params.get("destName").isJsonNull()) {
            destName = params.get("destName").getAsString();
        }
        if (destName == null || destName.isBlank()) {
            throw new JCoException(JCoException.JCO_ERROR_CONFIGURATION, "destinationName is required for file-based destination");
        }
        String baseDir = null;
        if (params.has("destDir") && !params.get("destDir").isJsonNull()) {
            baseDir = params.get("destDir").getAsString();
        }
        if (baseDir == null || baseDir.isBlank()) {
            baseDir = System.getProperty("user.dir");
        }
        File f = new File(baseDir, destName + ".jcoDestination");
        if (!f.exists()) {
            throw new JCoException(JCoException.JCO_ERROR_CONFIGURATION, "Destination file not found: " + f.getAbsolutePath());
        }
        Properties props = new Properties();
        try (InputStream is = new FileInputStream(f)) {
            props.load(is);
        } catch (IOException ioe) {
            throw new JCoException(JCoException.JCO_ERROR_CONFIGURATION, "Failed to read destination file: " + f.getAbsolutePath());
        }
        if (debugLog != null) {
            debugLog.println("Loading destination from file: name=" + destName + ", dir=" + baseDir);
        }
        ensureCustomProvider();
        customProvider.setDestinationProperties(destName, props);
        destination = JCoDestinationManager.getDestination(destName);
        try {
            if (debugLog != null && destination != null) {
                debugLog.println("Destination Attributes: " + destination.getAttributes());
            }
        } catch (Exception ignore) {}
    }

    private static void setParameters(JCoParameterList paramList, JsonObject params) {
        if (paramList == null || params == null) return;
        
        for (String key : params.keySet()) {
            try {
                JCoField field = null;
                try {
                    field = paramList.getField(key);
                } catch (JCoRuntimeException e) {
                    // Field not found, skip
                    continue;
                }
                
                if (field != null) {
                    com.google.gson.JsonElement element = params.get(key);
                    
                    // JsonNull 체크
                    if (element.isJsonNull()) {
                        continue;
                    }
                    
                    // Structure 타입 확인
                    if (field.isStructure() && element.isJsonObject()) {
                        JCoStructure structure = paramList.getStructure(key);
                        setStructureFields(structure, element.getAsJsonObject());
                    } 
                    // Primitive 타입 처리
                    else if (element.isJsonPrimitive()) {
                        com.google.gson.JsonPrimitive primitive = element.getAsJsonPrimitive();
                        if (primitive.isString()) {
                            String strValue = primitive.getAsString();
                            
                            // 한글 바이트 레벨 로깅
                            if (debugLog != null) {
                                debugLog.println("=== Setting parameter: " + key + " ===");
                                debugLog.println("Original string: " + strValue);
                                debugLog.println("String length: " + strValue.length());
                                try {
                                    byte[] utf8Bytes = strValue.getBytes("UTF-8");
                                    debugLog.println("UTF-8 bytes: " + Arrays.toString(utf8Bytes));
                                    debugLog.println("UTF-8 hex: " + bytesToHex(utf8Bytes));
                                } catch (Exception e) {
                                    debugLog.println("Error encoding to UTF-8: " + e.getMessage());
                                }
                            }
                            
                            paramList.setValue(key, strValue);
                            System.err.println("[JCo] Set param " + key + " = '" + strValue + "'");
                            
                            // 설정 후 값 확인
                            try {
                                String readBack = paramList.getString(key);
                                if (debugLog != null) {
                                    debugLog.println("Value read back: " + readBack);
                                    byte[] readBackBytes = readBack.getBytes("UTF-8");
                                    debugLog.println("Read back UTF-8 bytes: " + Arrays.toString(readBackBytes));
                                    debugLog.println("Read back UTF-8 hex: " + bytesToHex(readBackBytes));
                                    debugLog.println("Match: " + strValue.equals(readBack));
                                }
                            } catch (Exception e) {
                                if (debugLog != null) debugLog.println("Error reading back: " + e.getMessage());
                            }
                        } else if (primitive.isNumber()) {
                            paramList.setValue(key, primitive.getAsNumber());
                            System.err.println("[JCo] Set param " + key + " = " + primitive.getAsNumber());
                        } else if (primitive.isBoolean()) {
                            // SAP에서 불리언은 보통 'X' 또는 '' 로 처리
                            String boolValue = primitive.getAsBoolean() ? "X" : "";
                            paramList.setValue(key, boolValue);
                            System.err.println("[JCo] Set param " + key + " = '" + boolValue + "'");
                        }
                    }
                    // Array 타입 (Table) 처리
                    else if (element.isJsonArray() && field.isTable()) {
                        JCoTable table = paramList.getTable(key);
                        for (com.google.gson.JsonElement item : element.getAsJsonArray()) {
                            if (item.isJsonObject()) {
                                table.appendRow();
                                setStructureFields(table, item.getAsJsonObject());
                            }
                        }
                    }
                }
            } catch (Exception e) {
                System.err.println("Error setting parameter " + key + ": " + e.getMessage());
                e.printStackTrace();
            }
        }
    }
    
    // 바이트를 16진수 문자열로 변환
    private static String bytesToHex(byte[] bytes) {
        StringBuilder result = new StringBuilder();
        for (byte b : bytes) {
            result.append(String.format("%02X ", b));
        }
        return result.toString().trim();
    }

    private static void setStructureFields(JCoRecord record, JsonObject obj) {
        for (String key : obj.keySet()) {
            try {
                JCoField field = null;
                try {
                    field = record.getField(key);
                } catch (JCoRuntimeException e) {
                    // Field not found, skip
                    continue;
                }
                
                if (field != null) {
                    com.google.gson.JsonElement element = obj.get(key);
                    if (element.isJsonPrimitive()) {
                        com.google.gson.JsonPrimitive primitive = element.getAsJsonPrimitive();
                        if (primitive.isString()) {
                            record.setValue(key, primitive.getAsString());
                        } else if (primitive.isNumber()) {
                            record.setValue(key, primitive.getAsNumber());
                        } else if (primitive.isBoolean()) {
                            record.setValue(key, primitive.getAsBoolean() ? "X" : "");
                        }
                    }
                }
            } catch (Exception e) {
                System.err.println("Error setting structure field " + key + ": " + e.getMessage());
            }
        }
    }

    private static Map<String, Object> convertParameterList(JCoParameterList paramList) {
        Map<String, Object> result = new HashMap<>();
        
        if (paramList != null) {
            try {
                // JCo의 내장 JSON 변환 사용 (인코딩 자동 처리)
                String jsonString = paramList.toJSON();
                if (debugLog != null) {
                    debugLog.println("Parameter List JSON: " + jsonString);
                }
                
                // Gson으로 파싱
                JsonObject jsonObject = JsonParser.parseString(jsonString).getAsJsonObject();
                
                // JsonObject를 Map으로 변환
                for (String key : jsonObject.keySet()) {
                    result.put(key, jsonElementToObject(jsonObject.get(key)));
                }
            } catch (Exception e) {
                if (debugLog != null) {
                    debugLog.println("Failed to use toJSON, falling back to manual conversion");
                }
                // 실패시 기존 방식 사용
                for (JCoField field : paramList) {
                    try {
                        String name = field.getName();
                        if (field.isTable()) {
                            result.put(name, convertTable(field.getTable()));
                        } else if (field.isStructure()) {
                            result.put(name, convertStructure(field.getStructure()));
                        } else {
                            result.put(name, field.getValue());
                        }
                    } catch (Exception ex) {
                        System.err.println("Error converting parameter " + field.getName() + ": " + ex.getMessage());
                    }
                }
            }
        }
        
        return result;
    }
    
    // JsonElement를 Java Object로 변환
    private static Object jsonElementToObject(com.google.gson.JsonElement element) {
        if (element.isJsonNull()) {
            return null;
        } else if (element.isJsonPrimitive()) {
            com.google.gson.JsonPrimitive primitive = element.getAsJsonPrimitive();
            if (primitive.isString()) {
                return primitive.getAsString();
            } else if (primitive.isNumber()) {
                return primitive.getAsNumber();
            } else if (primitive.isBoolean()) {
                return primitive.getAsBoolean();
            }
        } else if (element.isJsonObject()) {
            Map<String, Object> map = new HashMap<>();
            JsonObject obj = element.getAsJsonObject();
            for (String key : obj.keySet()) {
                map.put(key, jsonElementToObject(obj.get(key)));
            }
            return map;
        } else if (element.isJsonArray()) {
            List<Object> list = new ArrayList<>();
            for (com.google.gson.JsonElement e : element.getAsJsonArray()) {
                list.add(jsonElementToObject(e));
            }
            return list;
        }
        return null;
    }
    
    private static Object convertFieldValue(JCoField field) {
        try {
            Object value = field.getValue();
            if (value instanceof String) {
                String strValue = (String) value;
                
                if (debugLog != null) {
                    debugLog.println("=== Converting field: " + field.getName() + " ===");
                    debugLog.println("Original value: " + strValue);
                    debugLog.println("String length: " + strValue.length());
                    try {
                        byte[] utf8Bytes = strValue.getBytes("UTF-8");
                        byte[] iso88591Bytes = strValue.getBytes("ISO-8859-1");
                        debugLog.println("UTF-8 bytes: " + Arrays.toString(utf8Bytes));
                        debugLog.println("UTF-8 hex: " + bytesToHex(utf8Bytes));
                        debugLog.println("ISO-8859-1 bytes: " + Arrays.toString(iso88591Bytes));
                        debugLog.println("ISO-8859-1 hex: " + bytesToHex(iso88591Bytes));
                    } catch (Exception e) {
                        debugLog.println("Error in byte conversion: " + e.getMessage());
                    }
                }
                
                // SAP에서 한글 처리 - 바이트 레벨에서 재인코딩
                if (strValue != null && !strValue.isEmpty()) {
                    // 한글이 깨져있는지 확인
                    boolean hasGarbage = false;
                    for (char c : strValue.toCharArray()) {
                        // 물음표, 사각형, 제어문자 등이 있으면 깨진 것으로 판단
                        if (c == '?' || c == '�' || c == '□' || 
                            (c >= 0x00 && c <= 0x1F) || (c >= 0x7F && c <= 0x9F)) {
                            hasGarbage = true;
                            break;
                        }
                    }
                    
                    if (hasGarbage) {
                        if (debugLog != null) {
                            debugLog.println("Detected garbage characters, attempting conversion...");
                        }
                        
                        // SAP JCo는 기본적으로 ISO-8859-1로 읽어옴
                        // 이를 원래 바이트로 되돌린 후 적절한 인코딩으로 재변환
                        try {
                            byte[] rawBytes = strValue.getBytes("ISO-8859-1");
                            
                            // 1차 시도: EUC-KR (한국 SAP 서버의 기본 인코딩)
                            try {
                                String euckrResult = new String(rawBytes, "EUC-KR");
                                // 한글 범위 확인 (가-힣: U+AC00 ~ U+D7A3)
                                boolean hasKorean = false;
                                for (char c : euckrResult.toCharArray()) {
                                    if (c >= 0xAC00 && c <= 0xD7A3) {
                                        hasKorean = true;
                                        break;
                                    }
                                }
                                if (hasKorean) {
                                    if (debugLog != null) {
                                        debugLog.println("✓ Converted with EUC-KR: " + euckrResult);
                                    }
                                    return euckrResult;
                                }
                            } catch (Exception e) {
                                if (debugLog != null) {
                                    debugLog.println("✗ EUC-KR failed: " + e.getMessage());
                                }
                            }
                            
                            // 2차 시도: UTF-8
                            try {
                                String utf8Result = new String(rawBytes, "UTF-8");
                                if (!utf8Result.contains("�")) {
                                    if (debugLog != null) {
                                        debugLog.println("✓ Converted with UTF-8: " + utf8Result);
                                    }
                                    return utf8Result;
                                }
                            } catch (Exception e) {
                                if (debugLog != null) {
                                    debugLog.println("✗ UTF-8 failed: " + e.getMessage());
                                }
                            }
                            
                            // 3차 시도: CP949 (Windows 한국어)
                            try {
                                String cp949Result = new String(rawBytes, "MS949");
                                if (debugLog != null) {
                                    debugLog.println("✓ Converted with CP949: " + cp949Result);
                                }
                                return cp949Result;
                            } catch (Exception e) {
                                if (debugLog != null) {
                                    debugLog.println("✗ CP949 failed: " + e.getMessage());
                                }
                            }
                            
                        } catch (Exception e) {
                            if (debugLog != null) {
                                debugLog.println("Encoding conversion failed: " + e.getMessage());
                            }
                        }
                    }
                }
            }
            return value;
        } catch (Exception e) {
            if (debugLog != null) {
                debugLog.println("Error in convertFieldValue: " + e.getMessage());
                e.printStackTrace(debugLog);
            }
            return field.getValue();
        }
    }

    private static Map<String, Object> convertStructure(JCoStructure structure) {
        Map<String, Object> result = new HashMap<>();
        
        for (JCoField field : structure) {
            try {
                result.put(field.getName(), convertFieldValue(field));
            } catch (Exception e) {
                System.err.println("Error converting structure field " + field.getName() + ": " + e.getMessage());
            }
        }
        
        return result;
    }

    private static List<Map<String, Object>> convertTable(JCoTable table) {
        List<Map<String, Object>> result = new ArrayList<>();
        
        for (int i = 0; i < table.getNumRows(); i++) {
            table.setRow(i);
            Map<String, Object> row = new HashMap<>();
            
            for (JCoField field : table) {
                try {
                    row.put(field.getName(), convertFieldValue(field));
                } catch (Exception e) {
                    System.err.println("Error converting table field " + field.getName() + ": " + e.getMessage());
                }
            }
            
            result.add(row);
        }
        
        return result;
    }

    private static Map<String, Object> convertTableParameters(JCoParameterList paramList) {
        Map<String, Object> result = new HashMap<>();
        
        if (paramList != null) {
            for (JCoField field : paramList) {
                if (field.isTable()) {
                    JCoTable table = field.getTable();
                    
                    // 단순한 구조: 테이블 이름을 키로, 값은 rows와 columns
                    Map<String, Object> tableData = new HashMap<>();
                    
                    // 1. 컬럼 정보 (메타데이터를 간단하게)
                    List<Map<String, String>> columns = new ArrayList<>();
                    JCoRecordMetaData tableMeta = table.getRecordMetaData();
                    
                    for (int i = 0; i < tableMeta.getFieldCount(); i++) {
                        Map<String, String> col = new HashMap<>();
                        col.put("name", tableMeta.getName(i));
                        col.put("type", tableMeta.getTypeAsString(i));
                        col.put("length", String.valueOf(tableMeta.getLength(i)));
                        col.put("description", tableMeta.getDescription(i));
                        columns.add(col);
                    }
                    
                    tableData.put("columns", columns);
                    
                    // 2. 행 데이터
                    List<Map<String, Object>> rows = new ArrayList<>();
                    for (int i = 0; i < table.getNumRows(); i++) {
                        table.setRow(i);
                        Map<String, Object> row = new HashMap<>();
                        
                        for (JCoField rowField : table) {
                            try {
                                row.put(rowField.getName(), convertFieldValue(rowField));
                            } catch (Exception e) {
                                System.err.println("Error converting table field " + rowField.getName() + ": " + e.getMessage());
                            }
                        }
                        
                        rows.add(row);
                    }
                    
                    tableData.put("rows", rows);
                    
                    result.put(field.getName(), tableData);
                }
            }
        }
        
        return result;
    }

    private static Map<String, Object> getSystemInfo() {
        Map<String, Object> info = new HashMap<>();
        info.put("jcoVersion", JCo.getVersion());
        info.put("javaVersion", System.getProperty("java.version"));
        info.put("timestamp", System.currentTimeMillis());
        return info;
    }

    // Custom DestinationDataProvider 구현
    private static class CustomDestinationDataProvider implements DestinationDataProvider {
        private Map<String, Properties> destinationProperties = new HashMap<>();
        
        public void setDestinationProperties(String destinationName, Properties properties) {
            destinationProperties.put(destinationName, properties);
        }
        
        @Override
        public Properties getDestinationProperties(String destinationName) {
            return destinationProperties.get(destinationName);
        }
        
        @Override
        public void setDestinationDataEventListener(DestinationDataEventListener listener) {
            // Not implemented
        }
        
        @Override
        public boolean supportsEvents() {
            return false;
        }
    }
}
