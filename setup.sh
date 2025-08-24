#!/bin/bash

echo "🚀 Setting up Echo Journal Full Stack Application..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js v18 or higher."
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js version 18 or higher is required. Current version: $(node -v)"
    exit 1
fi

echo "✅ Node.js version: $(node -v)"

# Install root dependencies
echo "📦 Installing root dependencies..."
npm install

# Install backend dependencies
echo "🔧 Installing backend dependencies..."
cd backend
npm install

# Check if .env file exists in backend
if [ ! -f .env ]; then
    echo "📝 Creating backend .env file..."
    cat > .env << EOF
NODE_ENV=development
PORT=8787
OPENAI_API_KEY=your_openai_api_key_here
DATABASE_URL=file:./dev.db
EOF
    echo "⚠️  Please update backend/.env with your actual API keys"
fi

# Install frontend dependencies
echo "🎨 Installing frontend dependencies..."
cd ../frontend
npm install

# Check if .env file exists in frontend
if [ ! -f .env ]; then
    echo "📝 Creating frontend .env file..."
    cat > .env << EOF
VITE_API_URL=http://localhost:8787
EOF
fi

cd ..

echo ""
echo "🎉 Setup complete!"
echo ""
echo "📋 Next steps:"
echo "1. Update backend/.env with your OpenAI API key"
echo "2. Run 'npm run dev' to start both frontend and backend"
echo "3. Frontend will be available at: http://localhost:5173"
echo "4. Backend API will be available at: http://localhost:8787"
echo ""
echo "🔧 Available commands:"
echo "  npm run dev          - Start both frontend and backend"
echo "  npm run dev:frontend - Start frontend only"
echo "  npm run dev:backend  - Start backend only"
echo "  npm run build        - Build both for production"
echo ""
