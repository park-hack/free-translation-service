// LibreTranslate 번역 서비스 (무료)
const axios = require('axios');

class LibreTranslateService {
  constructor() {
    this.baseUrl = process.env.LIBRETRANSLATE_URL || 'https://libretranslate.com';
    this.apiKey = process.env.LIBRETRANSLATE_API_KEY || null;
  }

  // 텍스트 번역
  async translate(text, targetLang, sourceLang = 'auto') {
    try {
      console.log('LibreTranslate 번역 시작:', { text, sourceLang, targetLang });
      
      const requestData = {
        q: text,
        source: sourceLang,
        target: targetLang,
        format: 'text'
      };

      // API 키가 있으면 추가
      if (this.apiKey) {
        requestData.api_key = this.apiKey;
      }

      const response = await axios.post(`${this.baseUrl}/translate`, requestData, {
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'FreeTranslationService/1.0'
        },
        timeout: 10000 // 10초 타임아웃
      });

      if (response.data && response.data.translatedText) {
        console.log('LibreTranslate 번역 완료:', response.data.translatedText);
        return response.data.translatedText;
      } else {
        throw new Error('번역 결과를 받을 수 없습니다.');
      }

    } catch (error) {
      console.error('LibreTranslate 번역 오류:', error);
      
      // 오류가 발생하면 원본 텍스트 반환
      if (error.response && error.response.status === 429) {
        throw new Error('번역 API 사용량을 초과했습니다. 잠시 후 다시 시도해주세요.');
      } else if (error.response && error.response.status === 400) {
        throw new Error('번역 요청이 잘못되었습니다.');
      } else if (error.code === 'ECONNABORTED') {
        throw new Error('번역 서버 연결 시간이 초과되었습니다.');
      } else {
        throw new Error(`번역 오류: ${error.message}`);
      }
    }
  }

  // 지원 언어 목록 가져오기
  async getSupportedLanguages() {
    try {
      const response = await axios.get(`${this.baseUrl}/languages`, {
        timeout: 5000
      });

      if (response.data && Array.isArray(response.data)) {
        return response.data;
      } else {
        // 기본 지원 언어 반환
        return this.getDefaultLanguages();
      }

    } catch (error) {
      console.error('지원 언어 목록 가져오기 오류:', error);
      return this.getDefaultLanguages();
    }
  }

  // 기본 지원 언어 목록
  getDefaultLanguages() {
    return [
      { code: 'ko', name: 'Korean' },
      { code: 'en', name: 'English' },
      { code: 'zh', name: 'Chinese' },
      { code: 'ja', name: 'Japanese' },
      { code: 'es', name: 'Spanish' },
      { code: 'fr', name: 'French' },
      { code: 'de', name: 'German' },
      { code: 'it', name: 'Italian' },
      { code: 'pt', name: 'Portuguese' },
      { code: 'ru', name: 'Russian' },
      { code: 'ar', name: 'Arabic' },
      { code: 'hi', name: 'Hindi' },
      { code: 'th', name: 'Thai' },
      { code: 'vi', name: 'Vietnamese' },
      { code: 'id', name: 'Indonesian' },
      { code: 'ms', name: 'Malay' },
      { code: 'tr', name: 'Turkish' },
      { code: 'pl', name: 'Polish' },
      { code: 'nl', name: 'Dutch' },
      { code: 'sv', name: 'Swedish' }
    ];
  }

  // 언어 코드 검증
  isValidLanguageCode(langCode) {
    const supportedLanguages = this.getDefaultLanguages();
    return supportedLanguages.some(lang => lang.code === langCode);
  }

  // 언어 감지
  async detectLanguage(text) {
    try {
      const response = await axios.post(`${this.baseUrl}/detect`, {
        q: text
      }, {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 5000
      });

      if (response.data && response.data.language) {
        return response.data.language;
      } else {
        return 'auto';
      }

    } catch (error) {
      console.error('언어 감지 오류:', error);
      return 'auto';
    }
  }

  // 번역 품질 확인
  async checkTranslationQuality(originalText, translatedText) {
    try {
      // 간단한 품질 검사
      const quality = {
        lengthRatio: translatedText.length / originalText.length,
        hasContent: translatedText.trim().length > 0,
        isReasonable: translatedText.length > originalText.length * 0.5 && 
                     translatedText.length < originalText.length * 3
      };

      return quality;

    } catch (error) {
      console.error('번역 품질 확인 오류:', error);
      return {
        lengthRatio: 1,
        hasContent: true,
        isReasonable: true
      };
    }
  }

  // 대체 번역 서비스 (LibreTranslate 실패 시)
  async fallbackTranslate(text, targetLang, sourceLang = 'auto') {
    try {
      // Google Translate API (무료 할당량) 사용
      const { Translate } = require('@google-cloud/translate');
      const translate = new Translate({
        projectId: process.env.GOOGLE_CLOUD_PROJECT_ID
      });

      const [translation] = await translate.translate(text, {
        from: sourceLang,
        to: targetLang
      });

      return translation;

    } catch (error) {
      console.error('대체 번역 서비스 오류:', error);
      throw new Error('모든 번역 서비스가 실패했습니다.');
    }
  }
}

module.exports = new LibreTranslateService();
