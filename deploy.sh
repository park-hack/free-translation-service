#!/bin/bash

# 무료 번역자막 서비스 배포 스크립트

echo "🚀 무료 번역자막 서비스 배포 시작..."

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 함수 정의
print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

# 1. 의존성 설치
print_info "의존성 설치 중..."
if npm install; then
    print_success "의존성 설치 완료"
else
    print_error "의존성 설치 실패"
    exit 1
fi

# 2. Whisper 설치 확인
print_info "Whisper 설치 확인 중..."
if command -v whisper &> /dev/null; then
    print_success "Whisper가 이미 설치되어 있습니다"
else
    print_warning "Whisper가 설치되지 않았습니다. 설치를 시작합니다..."
    if pip3 install openai-whisper; then
        print_success "Whisper 설치 완료"
    else
        print_error "Whisper 설치 실패"
        print_info "수동으로 설치해주세요: pip3 install openai-whisper"
    fi
fi

# 3. 환경 변수 확인
print_info "환경 변수 확인 중..."
if [ ! -f .env ]; then
    print_warning ".env 파일이 없습니다. 예제 파일을 복사합니다..."
    cp env.example .env
    print_info "환경 변수를 설정해주세요: nano .env"
fi

# 4. 업로드 디렉토리 생성
print_info "업로드 디렉토리 생성 중..."
mkdir -p uploads
print_success "업로드 디렉토리 생성 완료"

# 5. 서비스 시작
print_info "서비스 시작 중..."
if [ "$1" = "production" ]; then
    print_info "프로덕션 모드로 시작합니다..."
    NODE_ENV=production npm start
else
    print_info "개발 모드로 시작합니다..."
    npm run dev
fi

print_success "배포 완료! 🎉"
print_info "서비스 URL: http://localhost:3000"
print_info "문서: README.md 참조"
