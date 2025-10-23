// 데이터베이스 모델 (선택사항 - 무료 서비스에서는 필요 없음)
const { createClient } = require('@supabase/supabase-js');

class DatabaseService {
    constructor() {
        // Supabase 클라이언트 초기화 (선택사항)
        if (process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY) {
            this.supabase = createClient(
                process.env.SUPABASE_URL,
                process.env.SUPABASE_ANON_KEY
            );
        } else {
            console.log('데이터베이스 설정이 없습니다. 로컬 스토리지만 사용합니다.');
            this.supabase = null;
        }
    }

    // 번역 히스토리 저장
    async saveTranslationHistory(data) {
        try {
            if (this.supabase) {
                const { data: result, error } = await this.supabase
                    .from('translation_history')
                    .insert([{
                        user_id: data.userId || 'anonymous',
                        original_text: data.original,
                        translated_text: data.translated,
                        source_language: data.sourceLang,
                        target_language: data.targetLang,
                        confidence_score: data.confidence || null,
                        processing_time: data.processingTime || null
                    }]);

                if (error) throw error;
                return result;
            } else {
                // 로컬 스토리지에 저장
                this.saveToLocalStorage('translation_history', data);
                return { success: true };
            }
        } catch (error) {
            console.error('번역 히스토리 저장 오류:', error);
            // 오류가 발생해도 서비스는 계속 동작
            return { success: false, error: error.message };
        }
    }

    // 번역 히스토리 조회
    async getTranslationHistory(userId = 'anonymous', limit = 50) {
        try {
            if (this.supabase) {
                const { data, error } = await this.supabase
                    .from('translation_history')
                    .select('*')
                    .eq('user_id', userId)
                    .order('created_at', { ascending: false })
                    .limit(limit);

                if (error) throw error;
                return data;
            } else {
                // 로컬 스토리지에서 조회
                return this.getFromLocalStorage('translation_history', limit);
            }
        } catch (error) {
            console.error('번역 히스토리 조회 오류:', error);
            return [];
        }
    }

    // 사용자 설정 저장
    async saveUserSettings(userId, settings) {
        try {
            if (this.supabase) {
                const { data, error } = await this.supabase
                    .from('user_settings')
                    .upsert([{
                        user_id: userId,
                        preferred_languages: settings.preferredLanguages,
                        default_source_language: settings.defaultSourceLanguage,
                        default_target_language: settings.defaultTargetLanguage,
                        audio_quality: settings.audioQuality,
                        translation_engine: settings.translationEngine
                    }]);

                if (error) throw error;
                return data;
            } else {
                // 로컬 스토리지에 저장
                this.saveToLocalStorage(`user_settings_${userId}`, settings);
                return { success: true };
            }
        } catch (error) {
            console.error('사용자 설정 저장 오류:', error);
            return { success: false, error: error.message };
        }
    }

    // 사용자 설정 조회
    async getUserSettings(userId) {
        try {
            if (this.supabase) {
                const { data, error } = await this.supabase
                    .from('user_settings')
                    .select('*')
                    .eq('user_id', userId)
                    .single();

                if (error && error.code !== 'PGRST116') throw error;
                return data;
            } else {
                // 로컬 스토리지에서 조회
                return this.getFromLocalStorage(`user_settings_${userId}`);
            }
        } catch (error) {
            console.error('사용자 설정 조회 오류:', error);
            return null;
        }
    }

    // 번역 품질 피드백 저장
    async saveTranslationFeedback(translationId, userId, feedback) {
        try {
            if (this.supabase) {
                const { data, error } = await this.supabase
                    .from('translation_feedback')
                    .insert([{
                        translation_id: translationId,
                        user_id: userId,
                        rating: feedback.rating,
                        feedback_text: feedback.feedbackText,
                        is_helpful: feedback.isHelpful
                    }]);

                if (error) throw error;
                return data;
            } else {
                // 로컬 스토리지에 저장
                this.saveToLocalStorage(`feedback_${translationId}`, feedback);
                return { success: true };
            }
        } catch (error) {
            console.error('번역 피드백 저장 오류:', error);
            return { success: false, error: error.message };
        }
    }

    // 지원 언어 목록 조회
    async getSupportedLanguages() {
        try {
            if (this.supabase) {
                const { data, error } = await this.supabase
                    .from('supported_languages')
                    .select('*')
                    .eq('is_active', true)
                    .order('language_name');

                if (error) throw error;
                return data;
            } else {
                // 기본 언어 목록 반환
                return [
                    { language_code: 'ko', language_name: '한국어', flag_emoji: '🇰🇷' },
                    { language_code: 'en', language_name: 'English', flag_emoji: '🇺🇸' },
                    { language_code: 'zh', language_name: '中文', flag_emoji: '🇨🇳' },
                    { language_code: 'ja', language_name: '日本語', flag_emoji: '🇯🇵' },
                    { language_code: 'es', language_name: 'Español', flag_emoji: '🇪🇸' },
                    { language_code: 'fr', language_name: 'Français', flag_emoji: '🇫🇷' },
                    { language_code: 'de', language_name: 'Deutsch', flag_emoji: '🇩🇪' },
                    { language_code: 'it', language_name: 'Italiano', flag_emoji: '🇮🇹' },
                    { language_code: 'pt', language_name: 'Português', flag_emoji: '🇵🇹' },
                    { language_code: 'ru', language_name: 'Русский', flag_emoji: '🇷🇺' }
                ];
            }
        } catch (error) {
            console.error('지원 언어 목록 조회 오류:', error);
            return [];
        }
    }

    // 로컬 스토리지 헬퍼 메서드
    saveToLocalStorage(key, data) {
        try {
            const existingData = this.getFromLocalStorage(key) || [];
            if (Array.isArray(existingData)) {
                existingData.unshift(data);
                localStorage.setItem(key, JSON.stringify(existingData.slice(0, 100))); // 최대 100개 저장
            } else {
                localStorage.setItem(key, JSON.stringify(data));
            }
        } catch (error) {
            console.error('로컬 스토리지 저장 오류:', error);
        }
    }

    getFromLocalStorage(key, limit = 50) {
        try {
            const data = localStorage.getItem(key);
            if (data) {
                const parsed = JSON.parse(data);
                return Array.isArray(parsed) ? parsed.slice(0, limit) : parsed;
            }
            return null;
        } catch (error) {
            console.error('로컬 스토리지 조회 오류:', error);
            return null;
        }
    }

    // 통계 데이터 조회
    async getTranslationStats(userId = 'anonymous') {
        try {
            if (this.supabase) {
                const { data, error } = await this.supabase
                    .from('translation_history')
                    .select('source_language, target_language, created_at')
                    .eq('user_id', userId);

                if (error) throw error;

                // 통계 계산
                const stats = {
                    totalTranslations: data.length,
                    languagesUsed: [...new Set(data.map(item => item.source_language))],
                    mostUsedTargetLanguage: this.getMostUsedLanguage(data, 'target_language'),
                    mostUsedSourceLanguage: this.getMostUsedLanguage(data, 'source_language'),
                    translationsToday: data.filter(item => 
                        new Date(item.created_at).toDateString() === new Date().toDateString()
                    ).length
                };

                return stats;
            } else {
                // 로컬 스토리지에서 통계 계산
                const history = this.getFromLocalStorage('translation_history', 1000);
                return {
                    totalTranslations: history ? history.length : 0,
                    languagesUsed: [],
                    mostUsedTargetLanguage: null,
                    mostUsedSourceLanguage: null,
                    translationsToday: 0
                };
            }
        } catch (error) {
            console.error('통계 데이터 조회 오류:', error);
            return null;
        }
    }

    // 가장 많이 사용된 언어 계산
    getMostUsedLanguage(data, field) {
        const languageCount = {};
        data.forEach(item => {
            const lang = item[field];
            languageCount[lang] = (languageCount[lang] || 0) + 1;
        });

        return Object.keys(languageCount).reduce((a, b) => 
            languageCount[a] > languageCount[b] ? a : b, null);
    }
}

module.exports = new DatabaseService();
