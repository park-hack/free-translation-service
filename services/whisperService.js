// Whisper 음성 인식 서비스 (무료)
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

class WhisperService {
  constructor() {
    this.modelPath = 'whisper-models'; // Whisper 모델 저장 경로
    this.ensureModelDirectory();
  }

  // 모델 디렉토리 생성
  ensureModelDirectory() {
    if (!fs.existsSync(this.modelPath)) {
      fs.mkdirSync(this.modelPath, { recursive: true });
    }
  }

  // 파일에서 음성 인식
  async speechToText(audioFilePath) {
    try {
      console.log('Whisper 음성 인식 시작:', audioFilePath);
      
      // Whisper 명령어 실행
      const whisperCommand = this.getWhisperCommand(audioFilePath);
      
      return new Promise((resolve, reject) => {
        const process = spawn('whisper', whisperCommand, { 
          stdio: ['pipe', 'pipe', 'pipe'] 
        });

        let output = '';
        let errorOutput = '';

        process.stdout.on('data', (data) => {
          output += data.toString();
        });

        process.stderr.on('data', (data) => {
          errorOutput += data.toString();
        });

        process.on('close', (code) => {
          if (code === 0) {
            // Whisper 출력에서 텍스트 추출
            const transcription = this.extractTextFromOutput(output);
            console.log('Whisper 음성 인식 완료:', transcription);
            resolve(transcription);
          } else {
            console.error('Whisper 실행 오류:', errorOutput);
            reject(new Error(`Whisper 실행 실패: ${errorOutput}`));
          }
        });

        process.on('error', (error) => {
          console.error('Whisper 프로세스 오류:', error);
          reject(new Error(`Whisper 프로세스 오류: ${error.message}`));
        });
      });

    } catch (error) {
      console.error('Whisper 음성 인식 오류:', error);
      throw error;
    }
  }

  // 버퍼에서 음성 인식 (실시간)
  async speechToTextFromBuffer(audioBuffer) {
    try {
      console.log('Whisper 실시간 음성 인식 시작');
      
      // 임시 파일 생성
      const tempFilePath = path.join('uploads', `temp_${Date.now()}.wav`);
      fs.writeFileSync(tempFilePath, audioBuffer);
      
      try {
        const transcription = await this.speechToText(tempFilePath);
        return transcription;
      } finally {
        // 임시 파일 삭제
        if (fs.existsSync(tempFilePath)) {
          fs.unlinkSync(tempFilePath);
        }
      }

    } catch (error) {
      console.error('Whisper 실시간 음성 인식 오류:', error);
      throw error;
    }
  }

  // Whisper 명령어 생성
  getWhisperCommand(audioFilePath) {
    return [
      audioFilePath,
      '--model', 'base', // 모델 크기 (tiny, base, small, medium, large)
      '--language', 'auto', // 자동 언어 감지
      '--task', 'transcribe', // transcribe 또는 translate
      '--output_format', 'txt', // 출력 형식
      '--fp16', 'False', // FP16 사용 여부
      '--verbose', 'False' // 상세 출력 여부
    ];
  }

  // Whisper 출력에서 텍스트 추출
  extractTextFromOutput(output) {
    try {
      // Whisper 출력에서 텍스트 부분 추출
      const lines = output.split('\n');
      const textLines = lines.filter(line => 
        line.trim() && 
        !line.includes('[') && 
        !line.includes(']') &&
        !line.includes('whisper') &&
        !line.includes('model')
      );
      
      return textLines.join(' ').trim();
    } catch (error) {
      console.error('텍스트 추출 오류:', error);
      return output.trim();
    }
  }

  // 지원 언어 목록
  getSupportedLanguages() {
    return [
      'ko', 'en', 'zh', 'ja', 'es', 'fr', 'de', 'it', 'pt', 'ru',
      'ar', 'hi', 'th', 'vi', 'id', 'ms', 'tr', 'pl', 'nl', 'sv'
    ];
  }

  // 언어 감지
  async detectLanguage(audioFilePath) {
    try {
      const whisperCommand = [
        audioFilePath,
        '--model', 'base',
        '--language', 'auto',
        '--task', 'transcribe',
        '--output_format', 'json'
      ];

      return new Promise((resolve, reject) => {
        const process = spawn('whisper', whisperCommand, { 
          stdio: ['pipe', 'pipe', 'pipe'] 
        });

        let output = '';
        let errorOutput = '';

        process.stdout.on('data', (data) => {
          output += data.toString();
        });

        process.stderr.on('data', (data) => {
          errorOutput += data.toString();
        });

        process.on('close', (code) => {
          if (code === 0) {
            try {
              const result = JSON.parse(output);
              resolve(result.language || 'auto');
            } catch (error) {
              resolve('auto');
            }
          } else {
            reject(new Error(`언어 감지 실패: ${errorOutput}`));
          }
        });
      });

    } catch (error) {
      console.error('언어 감지 오류:', error);
      return 'auto';
    }
  }
}

module.exports = new WhisperService();
