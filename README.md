# EduForge Platform

**Build. Play. Understand.**

A modular, gamified education platform that transforms traditional learning into interactive, game-based experiences across multiple academic disciplines.

---

## 🎯 Overview

EduForge is a comprehensive educational platform that enables:
- **Students** to learn through interactive games
- **Teachers** to create engaging assessments
- **Institutions** to deploy scalable learning solutions

### Key Features

- 🎮 **Modular Game System** - Plugin architecture for easy module addition
- 👥 **Multiplayer Rooms** - Real-time collaborative learning
- 🏆 **Leaderboards & Scoring** - Competitive learning environment
- 📊 **Analytics Dashboard** - Track student progress and performance
- 🔐 **Role-Based Access** - Student, Teacher, and Admin roles
- ⚡ **Real-Time Updates** - WebSocket-powered live interactions

---

## 🏗️ Architecture

```
EduForge/
├── frontend/          # React + TypeScript + Vite
├── backend/           # Node.js + Express + Socket.IO
├── database/          # PostgreSQL + Redis
└── docs/              # Documentation
```

### Technology Stack

**Frontend:**
- React 18 + TypeScript
- Vite (build tool)
- Tailwind CSS + shadcn/ui
- Socket.IO Client
- Axios

**Backend:**
- Node.js + TypeScript
- Express.js
- Socket.IO
- PostgreSQL (database)
- Redis (caching & real-time)
- JWT (authentication)

**DevOps:**
- Docker & Docker Compose
- Git

---

## 🚀 Quick Start

### Prerequisites

- Node.js >= 18.0.0
- npm >= 9.0.0
- Docker & Docker Compose (for databases)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd EduForge
   ```

2. **Install dependencies**
   ```bash
   npm run install:all
   ```

3. **Set up environment variables**
   ```bash
   # Frontend
   cp frontend/.env.example frontend/.env
   # Edit frontend/.env and add your VITE_GEMINI_API_KEY

   # Backend
   cp backend/.env.example backend/.env
   # Edit backend/.env if needed
   ```

4. **Start databases**
   ```bash
   npm run db:up
   ```

5. **Start development servers**
   ```bash
   npm run dev
   ```

   This will start:
   - Frontend: http://localhost:5173
   - Backend: http://localhost:3000

---

## 📚 Available Modules

### Phase 1 (MVP)
- ✅ **DSA Module** - Data Structures & Algorithms
- 🚧 **Legal Quest** - Law & Legal Scenarios

### Planned Modules
- Circuit Builder (Electrical Engineering)
- Chemistry Lab (Chemistry/Pharmacy)
- Medical Triage (Medical/Nursing)
- Business Strategy (Business & Management)
- And more...

See [MODULE_GUIDE.md](MODULE_GUIDE.md) for creating new modules.

---

## 🎮 How It Works

### For Students
1. **Join a Room** - Enter room code provided by teacher
2. **Play the Game** - Solve problems interactively
3. **Get Instant Feedback** - Real-time validation and scoring
4. **Compete** - View leaderboard and track progress

### For Teachers
1. **Create a Room** - Select module and configure game
2. **Share Room Code** - Students join using the code
3. **Monitor Progress** - Watch live as students play
4. **View Analytics** - Analyze performance and identify gaps

### For Admins
1. **Manage Users** - Add/remove students and teachers
2. **View Analytics** - Platform-wide performance metrics
3. **Configure Modules** - Enable/disable game modules

---

## 🛠️ Development

### Project Structure

```
frontend/src/
├── modules/          # Game modules (plugin system)
├── pages/            # Page components (auth, student, teacher, admin)
├── components/       # Shared UI components
├── services/         # API clients
├── store/            # State management
├── types/            # TypeScript types
└── utils/            # Utility functions

backend/src/
├── auth/             # Authentication logic
├── rooms/            # Room management
├── validation/       # Game validation engine
├── scoring/          # Scoring engine
├── analytics/        # Analytics engine
├── modules/          # Module plugin system
├── realtime/         # Socket.IO server
├── database/         # Database connections
├── models/           # Database models
└── middleware/       # Express middleware
```

### Available Scripts

```bash
# Development
npm run dev              # Start both frontend and backend
npm run dev:frontend     # Start only frontend
npm run dev:backend      # Start only backend

# Database
npm run db:up            # Start PostgreSQL and Redis
npm run db:down          # Stop databases
npm run db:logs          # View database logs

# Build
npm run build            # Build both frontend and backend
```

---

## 📖 Documentation

- [Module Development Guide](MODULE_GUIDE.md) - Create new game modules
- [Official Technical Documentation](edu_forge_official_product_technical_documentation.md) - Platform specifications
- [API Documentation](#) - Backend API reference (coming soon)

---

## 🤝 Contributing

We welcome contributions! Please see our contributing guidelines (coming soon).

---

## 📄 License

This project is proprietary software. All rights reserved.

---

## 🙏 Acknowledgments

Built with ❤️ for revolutionizing education through gamification.

---

## 📞 Support

For questions or support, please contact the development team.

---

**EduForge** - Build. Play. Understand.