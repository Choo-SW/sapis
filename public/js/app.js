// SAP RFC Bridge 웹 애플리케이션

// 전역 설정
const API_BASE_URL = window.location.origin;

// 디버그 모드
const DEBUG = true;

function debugLog(message, data = null) {
    if (DEBUG) {
        console.log(`[DEBUG] ${message}`, data);
    }
}

// 서버 상태 확인
async function checkServerStatus() {
    try {
        debugLog('Checking server status...');
        const response = await fetch(`${API_BASE_URL}/health`);
        const data = await response.json();
        
        debugLog('Server status response:', data);
        
        document.getElementById('serverStatus').innerHTML = `
            <div class="success">
                ✅ 서버 실행 중<br>
                버전: ${data.version}<br>
                시간: ${new Date(data.timestamp).toLocaleString()}
            </div>
        `;
    } catch (error) {
        debugLog('Server status check failed:', error);
        document.getElementById('serverStatus').innerHTML = `
            <div class="error">
                ❌ 서버 연결 실패: ${error.message}
            </div>
        `;
    }
}

// SAP 함수 호출
async function callSapFunction() {
    debugLog('SAP function call started');
    
    const functionName = document.getElementById('functionName').value;
    const parametersText = document.getElementById('parameters').value;
    
    if (!functionName) {
        alert('함수명을 입력하세요.');
        return;
    }
    
    let parameters = {};
    try {
        if (parametersText.trim()) {
            parameters = JSON.parse(parametersText);
        }
        debugLog('Parsed parameters:', parameters);
    } catch (error) {
        debugLog('Parameter parsing error:', error);
        alert('파라미터 JSON 형식이 올바르지 않습니다.');
        return;
    }
    
    showLoading('sapLoading');
    clearResults('sapResult');
    
    try {
        debugLog('Making API call...', { functionName, parameters });
        
        const response = await fetch(`${API_BASE_URL}/api/rfc/call`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({
                functionName: functionName,
                parameters: parameters
            })
        });
        
        debugLog('API response status:', response.status);
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        debugLog('API response data:', data);
        
        // 결과 표시
        document.getElementById('sapResult').textContent = JSON.stringify(data, null, 2);
        
        if (data.success) {
            showMessage('sapResult', `✅ 함수 호출 성공 (${data.duration || 'N/A'})`, 'success');
        } else {
            showMessage('sapResult', `❌ 함수 호출 실패: ${data.message || '알 수 없는 오류'}`, 'error');
        }
        
    } catch (error) {
        debugLog('API call error:', error);
        document.getElementById('sapResult').textContent = `오류: ${error.message}`;
        showMessage('sapResult', `❌ 네트워크 오류: ${error.message}`, 'error');
    } finally {
        hideLoading('sapLoading');
    }
}

// 헬스체크
async function checkHealth() {
    debugLog('Health check started');
    showLoading('statusLoading');
    clearResults('statusResult');
    
    try {
        const response = await fetch(`${API_BASE_URL}/health`);
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        debugLog('Health check response:', data);
        
        document.getElementById('statusResult').textContent = JSON.stringify(data, null, 2);
        showMessage('statusResult', '✅ 헬스체크 성공', 'success');
    } catch (error) {
        debugLog('Health check error:', error);
        document.getElementById('statusResult').textContent = `오류: ${error.message}`;
        showMessage('statusResult', `❌ 헬스체크 실패: ${error.message}`, 'error');
    } finally {
        hideLoading('statusLoading');
    }
}

// SAP 상태 확인
async function checkSapStatus() {
    debugLog('SAP status check started');
    showLoading('statusLoading');
    clearResults('statusResult');
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/rfc/status`);
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        debugLog('SAP status response:', data);
        
        document.getElementById('statusResult').textContent = JSON.stringify(data, null, 2);
        showMessage('statusResult', '✅ SAP 상태 확인 성공', 'success');
    } catch (error) {
        debugLog('SAP status check error:', error);
        document.getElementById('statusResult').textContent = `오류: ${error.message}`;
        showMessage('statusResult', `❌ SAP 상태 확인 실패: ${error.message}`, 'error');
    } finally {
        hideLoading('statusLoading');
    }
}

// 샘플 로드
function loadSample(type) {
    debugLog('Loading sample:', type);
    
    switch (type) {
        case 'system_info':
            document.getElementById('functionName').value = 'RFC_SYSTEM_INFO';
            document.getElementById('parameters').value = '{}';
            break;
        case 'user_info':
            document.getElementById('functionName').value = 'BAPI_USER_GET_DETAIL';
            document.getElementById('parameters').value = JSON.stringify({
                "USERNAME": "USER01"
            }, null, 2);
            break;
        case 'custom':
            document.getElementById('functionName').value = 'Z_CUSTOM_FUNCTION';
            document.getElementById('parameters').value = JSON.stringify({
                "INPUT_PARAM": "test_value",
                "OPTION": "X"
            }, null, 2);
            break;
    }
}

// 유틸리티 함수들
function showLoading(elementId) {
    const element = document.getElementById(elementId);
    if (element) {
        element.style.display = 'block';
        debugLog(`Loading shown for: ${elementId}`);
    }
}

function hideLoading(elementId) {
    const element = document.getElementById(elementId);
    if (element) {
        element.style.display = 'none';
        debugLog(`Loading hidden for: ${elementId}`);
    }
}

function clearResults(elementId) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = '';
        // 메시지들도 제거
        const messages = element.querySelectorAll('.success, .error');
        messages.forEach(msg => msg.remove());
        debugLog(`Results cleared for: ${elementId}`);
    }
}

function showMessage(elementId, message, type) {
    const element = document.getElementById(elementId);
    if (element) {
        const messageDiv = document.createElement('div');
        messageDiv.className = type;
        messageDiv.textContent = message;
        element.appendChild(messageDiv);
        debugLog(`Message shown: ${message} (${type})`);
    }
}

// 이벤트 리스너 등록
function setupEventListeners() {
    debugLog('Setting up event listeners...');
    
    // 함수 호출 버튼
    const callButton = document.querySelector('button[onclick="callSapFunction()"]');
    if (callButton) {
        callButton.removeAttribute('onclick');
        callButton.addEventListener('click', callSapFunction);
        debugLog('Function call button event listener added');
    }
    
    // 헬스체크 버튼
    const healthButton = document.querySelector('button[onclick="checkHealth()"]');
    if (healthButton) {
        healthButton.removeAttribute('onclick');
        healthButton.addEventListener('click', checkHealth);
        debugLog('Health check button event listener added');
    }
    
    // SAP 상태 버튼
    const sapStatusButton = document.querySelector('button[onclick="checkSapStatus()"]');
    if (sapStatusButton) {
        sapStatusButton.removeAttribute('onclick');
        sapStatusButton.addEventListener('click', checkSapStatus);
        debugLog('SAP status button event listener added');
    }
    
    // 샘플 버튼들
    const sampleButtons = document.querySelectorAll('button[onclick^="loadSample"]');
    sampleButtons.forEach(button => {
        const onclick = button.getAttribute('onclick');
        const match = onclick.match(/loadSample\('([^']+)'\)/);
        if (match) {
            const sampleType = match[1];
            button.removeAttribute('onclick');
            button.addEventListener('click', () => loadSample(sampleType));
            debugLog(`Sample button event listener added: ${sampleType}`);
        }
    });
    
    // 결과 지우기 버튼들
    const clearButtons = document.querySelectorAll('button[onclick^="clearResults"]');
    clearButtons.forEach(button => {
        const onclick = button.getAttribute('onclick');
        const match = onclick.match(/clearResults\('([^']+)'\)/);
        if (match) {
            const resultId = match[1];
            button.removeAttribute('onclick');
            button.addEventListener('click', () => clearResults(resultId));
            debugLog(`Clear button event listener added: ${resultId}`);
        }
    });
}

// 페이지 로드 시 초기화
document.addEventListener('DOMContentLoaded', function() {
    debugLog('DOM Content Loaded');
    
    // 이벤트 리스너 설정
    setupEventListeners();
    
    // 서버 상태 확인
    checkServerStatus();
    
    debugLog('Application initialized successfully');
});

// 전역 에러 핸들링
window.addEventListener('error', function(event) {
    debugLog('Global error caught:', {
        message: event.message,
        source: event.filename,
        line: event.lineno,
        column: event.colno,
        error: event.error
    });
});

// 전역 함수로 노출 (하위 호환성을 위해)
window.callSapFunction = callSapFunction;
window.checkHealth = checkHealth;
window.checkSapStatus = checkSapStatus;
window.loadSample = loadSample;
window.clearResults = clearResults;
