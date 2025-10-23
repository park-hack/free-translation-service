-- 무료 번역자막 서비스 데이터베이스 스키마
-- PostgreSQL/Supabase용

-- 번역 히스토리 테이블
CREATE TABLE IF NOT EXISTS translation_history (
    id SERIAL PRIMARY KEY,
    user_id VARCHAR(255),
    original_text TEXT NOT NULL,
    translated_text TEXT NOT NULL,
    source_language VARCHAR(10) NOT NULL,
    target_language VARCHAR(10) NOT NULL,
    confidence_score DECIMAL(3,2),
    processing_time INTEGER, -- 밀리초
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 사용자 설정 테이블
CREATE TABLE IF NOT EXISTS user_settings (
    id SERIAL PRIMARY KEY,
    user_id VARCHAR(255) UNIQUE NOT NULL,
    preferred_languages JSONB,
    default_source_language VARCHAR(10) DEFAULT 'auto',
    default_target_language VARCHAR(10) DEFAULT 'en',
    audio_quality VARCHAR(20) DEFAULT 'standard',
    translation_engine VARCHAR(50) DEFAULT 'libretranslate',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 번역 품질 피드백 테이블
CREATE TABLE IF NOT EXISTS translation_feedback (
    id SERIAL PRIMARY KEY,
    translation_id INTEGER REFERENCES translation_history(id),
    user_id VARCHAR(255),
    rating INTEGER CHECK (rating >= 1 AND rating <= 5),
    feedback_text TEXT,
    is_helpful BOOLEAN,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 언어 지원 테이블
CREATE TABLE IF NOT EXISTS supported_languages (
    id SERIAL PRIMARY KEY,
    language_code VARCHAR(10) UNIQUE NOT NULL,
    language_name VARCHAR(100) NOT NULL,
    flag_emoji VARCHAR(10),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 기본 언어 데이터 삽입
INSERT INTO supported_languages (language_code, language_name, flag_emoji) VALUES
('ko', '한국어', '🇰🇷'),
('en', 'English', '🇺🇸'),
('zh', '中文', '🇨🇳'),
('ja', '日本語', '🇯🇵'),
('es', 'Español', '🇪🇸'),
('fr', 'Français', '🇫🇷'),
('de', 'Deutsch', '🇩🇪'),
('it', 'Italiano', '🇮🇹'),
('pt', 'Português', '🇵🇹'),
('ru', 'Русский', '🇷🇺'),
('ar', 'العربية', '🇸🇦'),
('hi', 'हिन्दी', '🇮🇳'),
('th', 'ไทย', '🇹🇭'),
('vi', 'Tiếng Việt', '🇻🇳'),
('id', 'Bahasa Indonesia', '🇮🇩'),
('ms', 'Bahasa Melayu', '🇲🇾'),
('tr', 'Türkçe', '🇹🇷'),
('pl', 'Polski', '🇵🇱'),
('nl', 'Nederlands', '🇳🇱'),
('sv', 'Svenska', '🇸🇪')
ON CONFLICT (language_code) DO NOTHING;

-- 인덱스 생성
CREATE INDEX IF NOT EXISTS idx_translation_history_user_id ON translation_history(user_id);
CREATE INDEX IF NOT EXISTS idx_translation_history_created_at ON translation_history(created_at);
CREATE INDEX IF NOT EXISTS idx_translation_history_languages ON translation_history(source_language, target_language);
CREATE INDEX IF NOT EXISTS idx_user_settings_user_id ON user_settings(user_id);
CREATE INDEX IF NOT EXISTS idx_translation_feedback_translation_id ON translation_feedback(translation_id);
CREATE INDEX IF NOT EXISTS idx_supported_languages_active ON supported_languages(is_active);

-- 트리거 함수: updated_at 자동 업데이트
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 트리거 생성
CREATE TRIGGER update_translation_history_updated_at 
    BEFORE UPDATE ON translation_history 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_settings_updated_at 
    BEFORE UPDATE ON user_settings 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
