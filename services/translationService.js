// 무료 번역 서비스 메인 모듈
const whisperService = require('./whisperService');
const libreTranslateService = require('./libreTranslateService');

class FreeTranslationService {
  constructor() {
    this.whisper = whisperService;
    this.libreTranslate = libreTranslateService;
  }

  // 음성 인식 및 번역 통합 처리
  async processAudioTranslation(audioFile, targetLang, sourceLang = 'auto') {
    try {
      console.log('음성 번역 처리 시작...');
      
      // 1단계: 음성 인식
      console.log('1단계: 음성 인식 중...');
      const transcription = await this.whisper.speechToText(audioFile);
      console.log('음성 인식 완료:', transcription);

      // 2단계: 번역
      console.log('2단계: 번역 중...');
      const translation = await this.libreTranslate.translate(transcription, targetLang);
      console.log('번역 완료:', translation);

      return {
        success: true,
        original: transcription,
        translated: translation,
        sourceLang: sourceLang,
        targetLang: targetLang,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('음성 번역 처리 오류:', error);
      throw error;
    }
  }

  // 실시간 음성 번역 처리
  async processRealTimeTranslation(audioData, targetLang, sourceLang = 'auto') {
    try {
      console.log('실시간 음성 번역 처리 시작...');
      
      // 1단계: 실시간 음성 인식
      const transcription = await this.whisper.speechToTextFromBuffer(audioData);
      
      // 2단계: 실시간 번역
      const translation = await this.libreTranslate.translate(transcription, targetLang);
      
      return {
        success: true,
        original: transcription,
        translated: translation,
        sourceLang: sourceLang,
        targetLang: targetLang,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('실시간 음성 번역 오류:', error);
      throw error;
    }
  }

  // 지원 언어 목록 가져오기
  getSupportedLanguages() {
    return [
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
  }

  // 언어 코드 검증
  isValidLanguageCode(langCode) {
    const supportedLanguages = this.getSupportedLanguages();
    return supportedLanguages.some(lang => lang.code === langCode);
  }

  // 언어 이름으로 코드 찾기
  getLanguageCode(languageName) {
    const supportedLanguages = this.getSupportedLanguages();
    const language = supportedLanguages.find(lang => 
      lang.name.toLowerCase().includes(languageName.toLowerCase()) ||
      lang.code.toLowerCase() === languageName.toLowerCase()
    );
    return language ? language.code : null;
  }
}

module.exports = new FreeTranslationService();
