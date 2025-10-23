const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

// 무료 번역 서비스 모듈
const freeTranslationService = require('./services/translationService');
const whisperService = require('./services/whisperService');
const libreTranslateService = require('./services/libreTranslateService');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// 미들웨어 설정
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// 파일 업로드 설정
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB 제한
  }
});

// 라우트 설정
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 음성 인식 및 번역 API
app.post('/api/translate', upload.single('audio'), async (req, res) => {
  try {
    const { targetLang, sourceLang } = req.body;
    
    if (!req.file) {
      return res.status(400).json({ error: '음성 파일이 필요합니다.' });
    }

    console.log('음성 파일 업로드됨:', req.file.filename);
    console.log('번역 대상 언어:', targetLang);
    console.log('원본 언어:', sourceLang);

    // 음성 인식
    const transcription = await whisperService.speechToText(req.file.path);
    console.log('음성 인식 결과:', transcription);

    // 번역
    const translation = await libreTranslateService.translate(transcription, targetLang);
    console.log('번역 결과:', translation);

    // 임시 파일 삭제
    fs.unlinkSync(req.file.path);

    res.json({
      success: true,
      original: transcription,
      translated: translation,
      sourceLang: sourceLang || 'auto',
      targetLang: targetLang,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('번역 처리 오류:', error);
    
    // 임시 파일 삭제
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// 지원 언어 목록 API
app.get('/api/languages', (req, res) => {
  const languages = [
    { code: 'ko', name: '한국어', flag: '🇰🇷' },
    { code: 'en', name: 'English', flag: '🇺🇸' },
    { code: 'zh', name: '中文', flag: '🇨🇳' },
    { code: 'ja', name: '日本語', flag: '🇯🇵' },
    { code: 'es', name: 'Español', flag: '🇪🇸' },
    { code: 'fr', name: 'Français', flag: '🇫🇷' },
    { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
    { code: 'it', name: 'Italiano', flag: '🇮🇹' },
    { code: 'pt', name: 'Português', flag: '🇵🇹' },
    { code: 'ru', name: 'Русский', flag: '🇷🇺' },
    { code: 'ar', name: 'العربية', flag: '🇸🇦' },
    { code: 'hi', name: 'हिन्दी', flag: '🇮🇳' },
    { code: 'th', name: 'ไทย', flag: '🇹🇭' },
    { code: 'vi', name: 'Tiếng Việt', flag: '🇻🇳' },
    { code: 'id', name: 'Bahasa Indonesia', flag: '🇮🇩' },
    { code: 'ms', name: 'Bahasa Melayu', flag: '🇲🇾' },
    { code: 'tr', name: 'Türkçe', flag: '🇹🇷' },
    { code: 'pl', name: 'Polski', flag: '🇵🇱' },
    { code: 'nl', name: 'Nederlands', flag: '🇳🇱' },
    { code: 'sv', name: 'Svenska', flag: '🇸🇪' }
  ];

  res.json({ languages });
});

// 실시간 번역 (WebSocket)
io.on('connection', (socket) => {
  console.log('사용자 연결됨:', socket.id);

  socket.on('audio-stream', async (data) => {
    try {
      const { audioData, targetLang, sourceLang } = data;
      
      // 실시간 음성 인식
      const transcription = await whisperService.speechToTextFromBuffer(audioData);
      
      // 실시간 번역
      const translation = await libreTranslateService.translate(transcription, targetLang);
      
      // 클라이언트에 결과 전송
      socket.emit('translation-result', {
        original: transcription,
        translated: translation,
        sourceLang: sourceLang || 'auto',
        targetLang: targetLang,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('실시간 번역 오류:', error);
      socket.emit('translation-error', { 
        error: error.message,
        timestamp: new Date().toISOString()
      });
    }
  });

  socket.on('disconnect', () => {
    console.log('사용자 연결 해제됨:', socket.id);
  });
});

// 에러 핸들링
app.use((err, req, res, next) => {
  console.error('서버 오류:', err);
  res.status(500).json({ 
    success: false,
    error: '서버 내부 오류가 발생했습니다.' 
  });
});

// 404 핸들링
app.use((req, res) => {
  res.status(404).json({ 
    success: false,
    error: '요청한 리소스를 찾을 수 없습니다.' 
  });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`🚀 무료 번역 서비스가 포트 ${PORT}에서 실행 중입니다.`);
  console.log(`📱 브라우저에서 http://localhost:${PORT} 접속하세요.`);
  console.log(`🌍 지원 언어: 20개 언어`);
  console.log(`💰 비용: 완전 무료`);
});
