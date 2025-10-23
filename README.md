# 무료 구글 미트 번역자막 서비스

구글 미트의 번역자막 기능을 활용한 무료 번역 서비스입니다.

## 🚀 기능

- 실시간 음성 인식 (Whisper)
- 실시간 번역 (LibreTranslate)
- 50+ 언어 지원
- 웹 기반 인터페이스
- 완전 무료

## 🛠️ 기술 스택

- **백엔드**: Node.js, Express, Socket.io
- **음성 인식**: Whisper (OpenAI)
- **번역**: LibreTranslate
- **프론트엔드**: HTML, CSS, JavaScript
- **호스팅**: Vercel, Railway

## 📦 설치 및 실행

### 1. 프로젝트 클론
```bash
git clone <repository-url>
cd free-google-meet-translation
```

### 2. 의존성 설치
```bash
npm install
```

### 3. 환경 변수 설정
```bash
cp env.example .env
# .env 파일을 편집하여 필요한 설정을 추가하세요
```

### 4. 서버 실행
```bash
# 개발 모드
npm run dev

# 프로덕션 모드
npm start
```

### 5. 브라우저에서 접속
```
http://localhost:3000
```

## 🌍 지원 언어

- 한국어 (ko)
- 영어 (en)
- 중국어 (zh)
- 일본어 (ja)
- 스페인어 (es)
- 프랑스어 (fr)
- 독일어 (de)
- 이탈리아어 (it)
- 포르투갈어 (pt)
- 러시아어 (ru)
- 기타 40+ 언어

## 📱 사용 방법

1. 웹 브라우저에서 서비스에 접속
2. 번역할 언어 선택
3. "녹음 시작" 버튼 클릭
4. 음성 입력
5. "녹음 중지" 버튼 클릭
6. 번역 결과 확인

## 🚀 배포

### Vercel 배포 (프론트엔드)
```bash
npm install -g vercel
vercel --prod
```

### Railway 배포 (백엔드)
```bash
npm install -g @railway/cli
railway login
railway init
railway up
```

## 💰 비용

- **개발 비용**: 0원
- **운영 비용**: 0원
- **API 비용**: 0원

## 📄 라이선스

MIT License

## 🤝 기여

이슈나 풀 리퀘스트를 환영합니다!

## 📞 지원

문제가 있으시면 이슈를 생성해주세요.
