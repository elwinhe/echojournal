# Echo Journal - Full Stack Application

A comprehensive mental health journaling application with AI-powered insights, mood tracking, and therapist matching capabilities.

## 🏗️ Architecture

This is a monorepo containing:
- **Frontend**: React + TypeScript + Vite + Tailwind CSS
- **Backend**: Express.js + TypeScript + Prisma + OpenAI

## 📁 Project Structure

```
Echo_Journal/
├── frontend/          # React frontend application
├── backend/           # Express.js backend API
├── package.json       # Root package.json for monorepo scripts
└── README.md         # This file
```

## 🚀 Quick Start

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn
- PostgreSQL (for production) or SQLite (for development)

### Installation

1. **Install all dependencies:**
   ```bash
   npm run install:all
   ```

2. **Set up environment variables:**
   Create a `.env` file in the `backend/` directory:
   ```env
   NODE_ENV=development
   PORT=8787
   OPENAI_API_KEY=your_openai_api_key_here
   DATABASE_URL=your_database_url_here
   ```

3. **Set up the database:**
   ```bash
   cd backend
   npx prisma generate
   npx prisma db push
   ```

### Development

**Run both frontend and backend simultaneously:**
```bash
npm run dev
```

This will start:
- Frontend: http://localhost:5173 (Vite dev server)
- Backend: http://localhost:8787 (Express API)

**Run individually:**
```bash
# Frontend only
npm run dev:frontend

# Backend only
npm run dev:backend
```

### Production Build

```bash
npm run build
```

This builds both frontend and backend for production.

## 🔧 Available Scripts

### Root Level (Monorepo)
- `npm run dev` - Start both frontend and backend in development mode
- `npm run build` - Build both applications for production
- `npm run install:all` - Install dependencies for all packages

### Frontend
- `npm run dev:frontend` - Start Vite dev server
- `npm run build:frontend` - Build for production
- `npm run preview` - Preview production build

### Backend
- `npm run dev:backend` - Start Express server in development
- `npm run build:backend` - Build TypeScript
- `npm run start:backend` - Start production server

## 🌐 API Endpoints

The backend provides the following endpoints:

- `GET /healthz` - Health check
- `POST /chat` - Send chat message
- `POST /extract` - Extract user profile
- `POST /match` - Match therapists
- `GET /insights` - Get chat insights
- `POST /checkin` - Create mood check-in
- `GET /checkin` - Get check-ins
- `DELETE /checkin` - Delete check-in
- `GET /profile` - Get user profile
- `PUT /profile` - Update user profile

## 🎨 Frontend Features

- **Chat Interface**: AI-powered conversation with mood tracking
- **Mood Tracker**: Daily mood check-ins with streak tracking
- **Insights Dashboard**: AI-generated insights from journal entries
- **Therapist Matching**: Find therapists based on your profile
- **Responsive Design**: Works on desktop and mobile

## 🔒 Environment Variables

### Backend (.env in backend/ directory)
- `NODE_ENV` - Environment (development/production)
- `PORT` - Server port (default: 8787)
- `OPENAI_API_KEY` - OpenAI API key for AI features
- `DATABASE_URL` - Database connection string
- `QDRANT_URL` - Vector database URL (optional)
- `QDRANT_API_KEY` - Vector database API key (optional)
- `REDIS_URL` - Redis URL (optional)

### Frontend (.env in frontend/ directory)
- `VITE_API_URL` - Backend API URL (default: http://localhost:8787)

## 🐳 Docker Support

The backend includes Docker support:

```bash
# Build and run with Docker Compose
cd backend
docker-compose up --build
```

## 📝 Development Notes

- The frontend uses Vite for fast development builds
- The backend uses Prisma for database management
- CORS is configured to allow frontend-backend communication
- TypeScript is used throughout for type safety
- Tailwind CSS provides utility-first styling

## 🤝 Contributing

1. Create a feature branch from `main`
2. Make your changes
3. Test both frontend and backend
4. Submit a pull request

## 📄 License

This project is licensed under the MIT License.
