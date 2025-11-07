require('dotenv').config();
const axios = require('axios');

// SAP HTTP 연결 테스트
async function testSapConnection() {
  console.log('SAP HTTP 연결 테스트 시작...');

  const config = {
    baseURL: process.env.SAP_BASE_URL,
    timeout: parseInt(process.env.SAP_TIMEOUT) || 30000,
    auth: {
      username: process.env.SAP_USER,
      password: process.env.SAP_PASSWD
    },
    headers: {
      'sap-client': process.env.SAP_CLIENT || '100',
      'Accept': 'application/json'
    }
  };

  console.log('연결 설정:', {
    baseURL: config.baseURL,
    client: process.env.SAP_CLIENT,
    user: process.env.SAP_USER,
    timeout: config.timeout
  });

  const client = axios.create(config);

  try {
    console.log('SAP 시스템 연결 중...');
    
    // 기본 연결 테스트
    try {
      const response = await client.get('/ping');
      console.log('✅ SAP 연결 성공!');
      console.log('응답:', response.data);
    } catch (error) {
      if (error.response?.status === 404) {
        console.log('✅ SAP 연결 성공! (ping 엔드포인트 없음)');
      } else {
        throw error;
      }
    }

    // 시스템 정보 조회 테스트 (예시)
    console.log('\n시스템 정보 조회 테스트...');
    try {
      const systemInfo = await client.post('/rfc/call', {
        functionName: 'RFC_SYSTEM_INFO',
        parameters: {}
      });
      console.log('시스템 정보:', systemInfo.data);
    } catch (error) {
      console.log('⚠️ 시스템 정보 조회는 SAP 설정에 따라 다를 수 있습니다.');
      console.log('에러:', error.response?.status, error.message);
    }

  } catch (error) {
    console.error('❌ SAP 연결 실패:', error.message);
    if (error.response) {
      console.error('상태 코드:', error.response.status);
      console.error('응답 데이터:', error.response.data);
    }
    process.exit(1);
  }
}

// REST API 테스트
async function testRestApi() {
  console.log('\n=== REST API 테스트 ===');
  
  const baseUrl = `http://localhost:${process.env.PORT || 3000}`;
  
  try {
    // 헬스체크 테스트
    console.log('헬스체크 테스트...');
    const healthResponse = await fetch(`${baseUrl}/health`);
    const healthData = await healthResponse.json();
    console.log('✅ 헬스체크:', healthData.status);

    // SAP 커넥터 상태 테스트
    console.log('SAP 커넥터 상태 테스트...');
    const statusResponse = await fetch(`${baseUrl}/api/rfc/status`);
    const statusData = await statusResponse.json();
    console.log('✅ SAP 커넥터 상태:', statusData.poolStatus);

    // SAP 함수 호출 테스트
    console.log('SAP 함수 호출 테스트...');
    const rfcResponse = await fetch(`${baseUrl}/api/rfc/call`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        functionName: 'RFC_SYSTEM_INFO',
        parameters: {}
      })
    });

    const rfcData = await rfcResponse.json();
    if (rfcData.success) {
      console.log('✅ SAP 호출 성공');
      console.log('응답 시간:', rfcData.duration);
    } else {
      console.log('❌ SAP 호출 실패:', rfcData.message);
    }

  } catch (error) {
    console.error('❌ REST API 테스트 실패:', error.message);
    console.log('💡 서버가 실행 중인지 확인하세요: npm start');
  }
}

// SOAP 서비스 테스트 (선택적)
async function testSoapService() {
  console.log('\n=== SOAP 서비스 테스트 ===');
  
  if (!process.env.SAP_BASE_URL) {
    console.log('⚠️ SAP_BASE_URL이 설정되지 않아 SOAP 테스트를 건너뜁니다.');
    return;
  }

  try {
    const client = axios.create({
      baseURL: process.env.SAP_BASE_URL,
      timeout: 30000,
      auth: {
        username: process.env.SAP_USER,
        password: process.env.SAP_PASSWD
      }
    });

    const soapEnvelope = `<?xml version="1.0" encoding="utf-8"?>
      <soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
        <soap:Body>
          <GetSystemInfo>
          </GetSystemInfo>
        </soap:Body>
      </soap:Envelope>`;

    const response = await client.post('/soap/SystemService', soapEnvelope, {
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        'SOAPAction': '"GetSystemInfo"'
      }
    });

    console.log('✅ SOAP 서비스 호출 성공');
    console.log('응답 길이:', response.data.length);

  } catch (error) {
    console.log('⚠️ SOAP 서비스 테스트는 선택사항입니다.');
    console.log('에러:', error.response?.status || error.message);
  }
}

// 메인 테스트 실행
async function runTests() {
  console.log('🚀 SAP HTTP Bridge Server 테스트 시작\n');

  // 환경 변수 확인
  if (!process.env.SAP_BASE_URL || !process.env.SAP_USER || !process.env.SAP_PASSWD) {
    console.error('❌ 필수 환경 변수가 설정되지 않았습니다:');
    console.log('- SAP_BASE_URL: SAP REST API 기본 URL');
    console.log('- SAP_USER: SAP 사용자 ID');
    console.log('- SAP_PASSWD: SAP 비밀번호');
    console.log('\n.env 파일을 확인하고 올바른 값을 설정하세요.');
    console.log('\n예시:');
    console.log('SAP_BASE_URL=http://your-sap-server:8000/sap/bc/rest');
    console.log('SAP_USER=your_username');
    console.log('SAP_PASSWD=your_password');
    return;
  }

  // SAP HTTP 직접 연결 테스트
  await testSapConnection();

  // REST API 테스트 (서버가 실행 중인 경우)
  await testRestApi();

  // SOAP 서비스 테스트 (선택적)
  await testSoapService();

  console.log('\n🎉 테스트 완료!');
  console.log('\n📝 참고사항:');
  console.log('- SAP 시스템 설정에 따라 일부 테스트가 실패할 수 있습니다.');
  console.log('- 실제 SAP RFC 함수명과 파라미터는 시스템마다 다를 수 있습니다.');
  console.log('- SOAP 서비스는 선택적 기능입니다.');
}

// 스크립트가 직접 실행될 때만 테스트 실행
if (require.main === module) {
  runTests().catch(error => {
    console.error('테스트 실행 중 오류:', error);
    process.exit(1);
  });
}

module.exports = {
  testSapConnection,
  testRestApi,
  testSoapService
};
