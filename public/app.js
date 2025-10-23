// 무료 구글 미트 번역자막 서비스 - 프론트엔드 JavaScript

class TranslationApp {
    constructor() {
        this.socket = io();
        this.mediaRecorder = null;
        this.audioChunks = [];
        this.isRecording = false;
        this.translationHistory = [];
        
        this.initializeElements();
        this.attachEventListeners();
        this.initializeSocket();
    }

    // DOM 요소 초기화
    initializeElements() {
        this.startButton = document.getElementById('start-recording');
        this.stopButton = document.getElementById('stop-recording');
        this.clearButton = document.getElementById('clear-results');
        this.sourceLanguageSelect = document.getElementById('source-language');
        this.targetLanguageSelect = document.getElementById('target-language');
        this.recordingStatus = document.getElementById('recording-status');
        this.originalText = document.getElementById('original-text');
        this.translatedText = document.getElementById('translated-text');
        this.resultMeta = document.getElementById('result-meta');
        this.historyContainer = document.getElementById('history-container');
        this.loadingOverlay = document.getElementById('loading-overlay');
    }

    // 이벤트 리스너 연결
    attachEventListeners() {
        this.startButton.addEventListener('click', () => this.startRecording());
        this.stopButton.addEventListener('click', () => this.stopRecording());
        this.clearButton.addEventListener('click', () => this.clearResults());
        
        // 언어 변경 시 히스토리 업데이트
        this.targetLanguageSelect.addEventListener('change', () => {
            this.updateLanguageInfo();
        });
    }

    // Socket.io 초기화
    initializeSocket() {
        this.socket.on('translation-result', (data) => {
            this.handleTranslationResult(data);
        });

        this.socket.on('translation-error', (error) => {
            this.handleTranslationError(error);
        });

        this.socket.on('connect', () => {
            console.log('서버에 연결되었습니다.');
            this.updateRecordingStatus('서버에 연결되었습니다. 녹음을 시작할 수 있습니다.');
        });

        this.socket.on('disconnect', () => {
            console.log('서버 연결이 끊어졌습니다.');
            this.updateRecordingStatus('서버 연결이 끊어졌습니다. 페이지를 새로고침해주세요.');
        });
    }

    // 녹음 시작
    async startRecording() {
        try {
            console.log('녹음 시작...');
            
            // 마이크 권한 요청
            const stream = await navigator.mediaDevices.getUserMedia({ 
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    sampleRate: 16000
                } 
            });

            this.mediaRecorder = new MediaRecorder(stream, {
                mimeType: 'audio/webm;codecs=opus'
            });

            this.audioChunks = [];

            this.mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    this.audioChunks.push(event.data);
                }
            };

            this.mediaRecorder.onstop = () => {
                this.processRecording();
                stream.getTracks().forEach(track => track.stop());
            };

            this.mediaRecorder.start(1000); // 1초마다 데이터 수집
            this.isRecording = true;
            
            this.updateRecordingStatus('🎤 녹음 중... 마이크에 말씀해주세요.');
            this.startButton.disabled = true;
            this.stopButton.disabled = false;

        } catch (error) {
            console.error('녹음 시작 오류:', error);
            this.updateRecordingStatus('❌ 마이크 접근 권한이 필요합니다. 브라우저 설정을 확인해주세요.');
            this.showError('마이크 접근 권한이 필요합니다.');
        }
    }

    // 녹음 중지
    stopRecording() {
        if (this.mediaRecorder && this.isRecording) {
            console.log('녹음 중지...');
            this.mediaRecorder.stop();
            this.isRecording = false;
            
            this.updateRecordingStatus('⏳ 음성을 처리하고 있습니다...');
            this.startButton.disabled = false;
            this.stopButton.disabled = true;
        }
    }

    // 녹음 데이터 처리
    async processRecording() {
        try {
            this.showLoading(true);
            
            const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
            const formData = new FormData();
            formData.append('audio', audioBlob);
            formData.append('targetLang', this.targetLanguageSelect.value);
            formData.append('sourceLang', this.sourceLanguageSelect.value);

            console.log('번역 요청 전송...');
            
            const response = await fetch('/api/translate', {
                method: 'POST',
                body: formData
            });

            const result = await response.json();
            
            if (result.success) {
                this.handleTranslationResult(result);
            } else {
                throw new Error(result.error || '번역 처리 중 오류가 발생했습니다.');
            }

        } catch (error) {
            console.error('번역 처리 오류:', error);
            this.handleTranslationError({ error: error.message });
        } finally {
            this.showLoading(false);
        }
    }

    // 번역 결과 처리
    handleTranslationResult(data) {
        console.log('번역 결과:', data);
        
        // 결과 표시
        this.originalText.textContent = data.original || '음성 인식 결과가 없습니다.';
        this.translatedText.textContent = data.translated || '번역 결과가 없습니다.';
        
        // 메타 정보 업데이트
        this.updateResultMeta(data);
        
        // 히스토리에 추가
        this.addToHistory(data);
        
        // 상태 업데이트
        this.updateRecordingStatus('✅ 번역이 완료되었습니다. 다시 녹음하려면 "녹음 시작" 버튼을 클릭하세요.');
        
        // 결과 섹션에 애니메이션 추가
        this.animateResult();
    }

    // 번역 오류 처리
    handleTranslationError(error) {
        console.error('번역 오류:', error);
        
        this.originalText.textContent = '❌ 오류가 발생했습니다.';
        this.translatedText.textContent = error.error || '알 수 없는 오류가 발생했습니다.';
        
        this.updateRecordingStatus('❌ 번역 처리 중 오류가 발생했습니다. 다시 시도해주세요.');
        this.showError(error.error || '번역 처리 중 오류가 발생했습니다.');
    }

    // 결과 메타 정보 업데이트
    updateResultMeta(data) {
        const timestamp = new Date(data.timestamp).toLocaleString('ko-KR');
        const languageInfo = `${data.sourceLang} → ${data.targetLang}`;
        
        this.resultMeta.innerHTML = `
            <span class="timestamp">${timestamp}</span>
            <span class="language-info">${languageInfo}</span>
        `;
    }

    // 히스토리에 추가
    addToHistory(data) {
        const historyItem = {
            id: Date.now(),
            original: data.original,
            translated: data.translated,
            sourceLang: data.sourceLang,
            targetLang: data.targetLang,
            timestamp: data.timestamp
        };

        this.translationHistory.unshift(historyItem);
        this.renderHistory();
    }

    // 히스토리 렌더링
    renderHistory() {
        if (this.translationHistory.length === 0) {
            this.historyContainer.innerHTML = '<div class="history-empty">아직 번역 기록이 없습니다.</div>';
            return;
        }

        const historyHTML = this.translationHistory.map(item => `
            <div class="history-item fade-in">
                <div class="original-text">${item.original}</div>
                <div class="translated-text">${item.translated}</div>
                <div class="timestamp">${new Date(item.timestamp).toLocaleString('ko-KR')} | ${item.sourceLang} → ${item.targetLang}</div>
            </div>
        `).join('');

        this.historyContainer.innerHTML = historyHTML;
    }

    // 결과 지우기
    clearResults() {
        this.originalText.textContent = '번역 결과가 여기에 표시됩니다...';
        this.translatedText.textContent = 'Translation results will appear here...';
        this.resultMeta.innerHTML = '';
        this.translationHistory = [];
        this.renderHistory();
        this.updateRecordingStatus('결과가 지워졌습니다. 녹음을 시작하려면 "녹음 시작" 버튼을 클릭하세요.');
    }

    // 녹음 상태 업데이트
    updateRecordingStatus(message) {
        this.recordingStatus.textContent = message;
        
        // 상태에 따른 스타일 변경
        if (message.includes('녹음 중')) {
            this.recordingStatus.className = 'recording-status recording';
        } else if (message.includes('처리')) {
            this.recordingStatus.className = 'recording-status processing';
        } else {
            this.recordingStatus.className = 'recording-status';
        }
    }

    // 언어 정보 업데이트
    updateLanguageInfo() {
        const sourceLang = this.sourceLanguageSelect.value;
        const targetLang = this.targetLanguageSelect.value;
        
        console.log(`언어 설정: ${sourceLang} → ${targetLang}`);
    }

    // 로딩 표시
    showLoading(show) {
        if (show) {
            this.loadingOverlay.classList.add('show');
        } else {
            this.loadingOverlay.classList.remove('show');
        }
    }

    // 오류 메시지 표시
    showError(message) {
        // 간단한 알림 (실제 프로덕션에서는 더 나은 알림 시스템 사용)
        alert(`오류: ${message}`);
    }

    // 결과 애니메이션
    animateResult() {
        const resultItem = document.querySelector('.result-item');
        if (resultItem) {
            resultItem.classList.add('fade-in');
        }
    }

    // 실시간 번역 (WebSocket)
    sendRealTimeAudio(audioData) {
        if (this.socket && this.socket.connected) {
            this.socket.emit('audio-stream', {
                audioData: audioData,
                targetLang: this.targetLanguageSelect.value,
                sourceLang: this.sourceLanguageSelect.value
            });
        }
    }
}

// 앱 초기화
document.addEventListener('DOMContentLoaded', () => {
    console.log('무료 번역자막 서비스 시작...');
    new TranslationApp();
});

// 페이지 언로드 시 정리
window.addEventListener('beforeunload', () => {
    if (window.translationApp && window.translationApp.isRecording) {
        window.translationApp.stopRecording();
    }
});

// 서비스 워커 등록 (PWA 지원)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                console.log('SW 등록 성공:', registration);
            })
            .catch(registrationError => {
                console.log('SW 등록 실패:', registrationError);
            });
    });
}
