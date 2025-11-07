# Release Notes - v2.1.0

**릴리스 날짜**: 2025년 11월 7일

## 🎉 주요 기능

### Swagger UI 통합
- **인터랙티브 API 문서**: 브라우저에서 직접 API를 테스트할 수 있는 Swagger UI 추가
- **OpenAPI 3.0 스펙**: 표준 API 명세 제공
- **접속 URL**: http://localhost:3000/api-docs

### 완전한 API 문서화
- **모든 엔드포인트 문서화**: RFC API 및 시스템 API 전체 문서화
- **요청/응답 예제**: 실제 사용 가능한 예제 제공
- **한글 지원 예제**: UTF-8/Base64 인코딩 예제 포함
- **테이블 메타데이터 예제**: SAP 테이블 구조 예제 포함

## 📝 새로운 파일

1. **config/swagger.js** (289 lines)
   - OpenAPI 3.0.0 스펙 정의
   - 8개 스키마 정의
   - 보안 설정 (BasicAuth)
   - 상세한 API 설명

2. **SWAGGER_GUIDE.md** (450+ lines)
   - Swagger UI 사용 가이드
   - API 테스트 방법
   - 인증 설정 방법
   - 문제 해결 가이드

## 🔧 수정된 파일

### src/app.js
- Swagger UI 미들웨어 추가
- `/api-docs` 엔드포인트 추가
- `/api-docs.json` 엔드포인트 추가
- Helmet CSP 제거 (Swagger UI 호환성)
- JSDoc 주석 추가

### src/routes/rfc.js
- 모든 RFC 엔드포인트에 JSDoc 추가
- 상세한 요청/응답 예제 추가
- 3가지 RFC 호출 시나리오 예제

### src/middleware/auth.js
- Swagger UI 경로를 인증 제외 목록에 추가
- `/api-docs`, `/api-docs.json` 인증 불필요

### package.json
- `swagger-ui-express` 패키지 추가
- `swagger-jsdoc` 패키지 추가

## ✨ 기능 개선

### Swagger UI
- **인터랙티브 테스트**: "Try it out" 버튼으로 실시간 API 테스트
- **인증 통합**: Authorize 버튼으로 간편한 인증 설정
- **예제 제공**: 
  - 간단한 Echo 테스트 (STFC_CONNECTION)
  - 테이블 조회 (RFC_FUNCTION_SEARCH)
  - 파라미터 없는 호출 (RFC_SYSTEM_INFO)
- **응답 스키마**: 성공/오류 응답 구조 명확히 표시

### 보안
- Swagger UI는 인증 없이 접근 가능 (문서 열람)
- API 호출은 여전히 Basic Authentication 필요
- 인증 방법이 Swagger UI에 명확히 표시됨

### 개발자 경험
- API 문서와 테스트를 한 곳에서 해결
- 코드 변경 없이 브라우저에서 API 테스트 가능
- 자동 생성된 문서로 유지보수 용이

## 📊 통계

- **새로운 파일**: 2개
- **수정된 파일**: 4개
- **추가된 코드**: 997줄
- **삭제된 코드**: 33줄
- **총 스키마**: 8개
- **문서화된 엔드포인트**: 5개

## 🔗 링크

- **GitHub 저장소**: https://github.com/Choo-SW/sapis
- **태그**: v2.1.0
- **이전 버전**: v2.0.0

## 📖 문서

### 새로운 문서
- [SWAGGER_GUIDE.md](SWAGGER_GUIDE.md) - Swagger UI 사용 가이드

### 기존 문서 (여전히 유효)
- [README.md](README.md) - 프로젝트 개요 및 설치 가이드
- [SETUP_GUIDE.md](SETUP_GUIDE.md) - SAP JCo 설정 가이드
- [SAP_INTEGRATION_GUIDE.md](SAP_INTEGRATION_GUIDE.md) - SAP 통합 가이드
- [LINUX_DEPLOYMENT.md](LINUX_DEPLOYMENT.md) - Linux 배포 가이드
- [GITHUB_UPLOAD.md](GITHUB_UPLOAD.md) - GitHub 업로드 가이드
- [RESPONSE_FORMAT_V21.md](RESPONSE_FORMAT_V21.md) - 응답 포맷 변경사항

## 🚀 시작하기

### Swagger UI 접속
```bash
# 서버 시작
npm start

# 브라우저에서 접속
http://localhost:3000/api-docs
```

### API 테스트
1. 브라우저에서 http://localhost:3000/api-docs 접속
2. 우측 상단 **Authorize** 버튼 클릭
3. Username과 Password 입력
4. 원하는 API 선택 → **Try it out** 클릭
5. 요청 데이터 수정 → **Execute** 클릭

## ⚠️ Breaking Changes

**없음** - 이번 릴리스는 기존 API와 완전히 호환됩니다.

## 🐛 버그 수정

- Helmet CSP가 Swagger UI 리소스를 차단하던 문제 해결
- MIME 타입 오류로 Swagger UI가 로드되지 않던 문제 해결

## 🔮 다음 버전 계획 (v2.2.0)

- [ ] Swagger UI 테마 커스터마이징
- [ ] API 응답 시간 메트릭 추가
- [ ] Postman Collection 자동 생성
- [ ] API 버전 관리 문서화
- [ ] 더 많은 RFC 호출 예제 추가

## 👥 기여자

- **Choo-SW** - 프로젝트 메인테이너

## 📄 라이선스

이 프로젝트는 MIT 라이선스를 따릅니다.

---

**전체 변경사항**: [v2.0.0...v2.1.0](https://github.com/Choo-SW/sapis/compare/v2.0.0...v2.1.0)
