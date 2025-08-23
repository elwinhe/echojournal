# Echo Journal

**Your thoughts echo into personality insights.**

Echo Journal is a modern, AI-powered mental health application that helps users track their mood, stressors, sleep, triggers, and coping mechanisms over time. It builds a longitudinal user profile and provides clinician-friendly summaries to help therapists start with richer context.

## 🌟 Features

### Core Functionality
- **AI Chat Interface**: Natural conversation with an AI agent that understands and tracks your mental health journey
- **Mood Tracking**: Daily mood check-ins with detailed notes and patterns
- **Insights Dashboard**: Visual analytics showing mood trends, key themes, and recommendations
- **Therapist Matching**: AI-powered therapist recommendations based on your profile
- **Journal Entries**: Private journaling with mood tagging and search functionality
- **Voice Support**: Voice input capabilities for hands-free interaction

### Modern UI/UX
- **Futuristic Design**: Dark theme with glass morphism effects and smooth animations
- **Responsive Layout**: Works seamlessly on desktop, tablet, and mobile devices
- **Interactive Components**: Hover effects, loading states, and micro-interactions
- **Accessibility**: Built with accessibility best practices in mind

### Technical Features
- **Real-time Chat**: Live conversation with AI responses
- **Data Visualization**: Charts and graphs for mood trends and patterns
- **Search & Filter**: Advanced filtering for journal entries and check-ins
- **Export Capabilities**: Download reports and data for therapy sessions

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/echo-journal.git
   cd echo-journal
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```

4. **Open your browser**
   Navigate to `http://localhost:3000`

### Building for Production

```bash
npm run build
npm run preview
```

## 🏗️ Architecture

### Frontend Stack
- **React 18** with TypeScript
- **Vite** for fast development and building
- **Tailwind CSS** for styling
- **Framer Motion** for animations
- **React Router** for navigation
- **Lucide React** for icons

### Key Components
- **App Context**: Global state management
- **API Service**: Backend communication layer
- **UI Components**: Reusable design system
- **Feature Components**: Main application features
- **Page Components**: Route-specific pages

### Data Flow
1. User interacts with chat interface
2. Messages are sent to AI backend
3. AI processes and responds with insights
4. User profile is updated based on conversation
5. Data is stored for longitudinal analysis
6. Insights are generated for therapy sessions

## 📱 Pages & Features

### Chat Interface (`/`)
- Real-time conversation with AI
- Voice input support
- Quick action buttons
- Message history with mood classification

### Insights Dashboard (`/insights`)
- Mood trend visualization
- Key themes analysis
- Stress and sleep tracking
- Triggers and coping mechanisms
- Personalized recommendations

### Therapist Matching (`/therapists`)
- AI-powered therapist recommendations
- Match scoring and explanations
- Filtering by specialty and availability
- Contact and scheduling options

### Journal (`/journal`)
- Private journal entries
- Mood tagging and categorization
- Search and filter functionality
- Export capabilities

### Check-ins (`/checkins`)
- Daily mood tracking
- Streak counting
- Mood distribution analytics
- Historical data visualization

## 🎨 Design System

### Color Palette
- **Primary**: Blue gradient (`#0ea5e9` to `#0284c7`)
- **Secondary**: Purple gradient (`#d946ef` to `#c026d3`)
- **Accent**: Teal gradient (`#14b8a6` to `#0d9488`)
- **Dark**: Rich dark theme (`#0f172a` to `#1e293b`)

### Typography
- **Primary Font**: Inter (Google Fonts)
- **Monospace**: JetBrains Mono
- **Weights**: 300, 400, 500, 600, 700

### Components
- **Cards**: Glass morphism with hover effects
- **Buttons**: Gradient backgrounds with animations
- **Inputs**: Dark theme with focus states
- **Icons**: Lucide React icon set

## 🔧 Configuration

### Environment Variables
Create a `.env` file in the root directory:

```env
VITE_API_URL=http://localhost:8000
VITE_APP_NAME=Echo Journal
```

### Tailwind Configuration
Custom animations and color schemes are defined in `tailwind.config.js`.

### Vite Configuration
Development server settings and build configuration in `vite.config.ts`.

## 📊 API Integration

The application is designed to work with a backend API that provides:

### Endpoints
- `POST /chat` - Send messages and get AI responses
- `POST /extract` - Extract user profile from chat
- `POST /match` - Get therapist recommendations
- `GET /insights` - Get session insights and analysis
- `POST /checkin` - Create mood check-ins
- `GET /checkin` - Retrieve check-in history

### Data Models
- **ChatMessage**: Conversation messages with mood classification
- **MoodEntry**: Daily mood check-ins with notes
- **AttributeProfile**: User personality and preference attributes
- **TherapistMatch**: Therapist recommendations with scoring
- **ChatInsights**: Analysis and recommendations

## 🚀 Deployment

### Vercel (Recommended)
1. Connect your GitHub repository to Vercel
2. Configure environment variables
3. Deploy automatically on push

### Netlify
1. Build the project: `npm run build`
2. Upload the `dist` folder to Netlify
3. Configure redirects for SPA routing

### Docker
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "run", "preview"]
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Design Inspiration**: Modern mental health apps and therapy platforms
- **Icons**: [Lucide React](https://lucide.dev/)
- **Animations**: [Framer Motion](https://www.framer.com/motion/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)

## 📞 Support

For support, email support@echojournal.com or join our Discord community.

---

**Echo Journal** - Making mental health tracking beautiful and insightful. 💙
