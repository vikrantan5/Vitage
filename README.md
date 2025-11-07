# Interview Platform

A comprehensive, production-ready interview platform built with React, Node.js, WebRTC, and real-time collaboration features.

## Features

### Core Functionality
- **Authentication & Authorization**: JWT-based auth with role-based access control
- **Interview Scheduling**: Create, reschedule, and cancel interviews
- **Real-time Video/Audio**: WebRTC-powered video calls with screen sharing
- **Live Collaboration**: Shared notes with real-time synchronization
- **Code Execution**: Integrated code editor with multi-language support
- **Chat System**: In-room messaging between participants
- **Audit Logging**: Complete activity tracking and playback

### Technical Features
- **Scalable Architecture**: Redis-backed Socket.IO for horizontal scaling
- **Database**: PostgreSQL with TypeORM for robust data management
- **Security**: HTTPS, CSRF protection, rate limiting, input validation
- **Email Notifications**: Automated interview invites and updates
- **Docker Support**: Complete containerization for easy deployment

## Tech Stack

### Frontend
- **React 18** with TypeScript
- **Tailwind CSS** for styling
- **Monaco Editor** for code editing
- **Socket.IO Client** for real-time communication
- **Simple Peer** for WebRTC connections
- **React Router** for navigation

### Backend
- **Node.js** with Express and TypeScript
- **Socket.IO** for WebSocket communication
- **TypeORM** with PostgreSQL
- **Redis** for session management and pub/sub
- **JWT** for authentication
- **Judge0 API** for code execution
- **Nodemailer** for email notifications

## Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 13+
- Redis 6+
- Docker & Docker Compose (optional)

### Development Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd interview-platform
   ```

2. **Install dependencies**
   ```bash
   # Frontend
   npm install
   
   # Backend
   cd server
   npm install
   ```

3. **Environment Configuration**
   ```bash
   # Copy environment files
   cp .env.example .env
   cp server/.env.example server/.env
   
   # Update the environment variables with your configuration
   ```

4. **Database Setup**
   ```bash
   # Create PostgreSQL database
   createdb interview_platform
   
   # Start Redis server
   redis-server
   ```

5. **Start Development Servers**
   ```bash
   # Terminal 1: Backend
   cd server
   npm run dev
   
   # Terminal 2: Frontend
   npm run dev
   ```

### Docker Deployment

1. **Using Docker Compose**
   ```bash
   # Build and start all services
   docker-compose up -d
   
   # View logs
   docker-compose logs -f
   ```

2. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3001
   - Database: localhost:5432
   - Redis: localhost:6379

## Configuration

### Environment Variables

#### Frontend (.env)
```env
VITE_API_URL=http://localhost:3001/api
VITE_SOCKET_URL=http://localhost:3001
```

#### Backend (server/.env)
```env
# Server
PORT=3001
NODE_ENV=development

# Database
DATABASE_URL=postgresql://username:password@localhost:5432/interview_platform
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=password
DB_DATABASE=interview_platform

# Redis
REDIS_URL=redis://localhost:6379
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT
JWT_SECRET=your-super-secret-jwt-key
JWT_REFRESH_SECRET=your-super-secret-refresh-key
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
FROM_EMAIL=noreply@interviewplatform.com

# Judge0 API
JUDGE0_API_URL=https://judge0-ce.p.rapidapi.com
JUDGE0_API_KEY=your-rapidapi-key

# WebRTC
STUN_SERVER=stun:stun.l.google.com:19302
TURN_SERVER=turn:your-turn-server.com:3478
TURN_USERNAME=username
TURN_CREDENTIAL=password

# Frontend URL
FRONTEND_URL=http://localhost:5173
```

## API Documentation

### Authentication Endpoints
- `POST /api/auth/signup` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user

### Interview Endpoints
- `POST /api/interviews` - Create interview
- `GET /api/interviews` - Get user's interviews
- `GET /api/interviews/:id` - Get interview details
- `PUT /api/interviews/:id/schedule` - Update schedule
- `DELETE /api/interviews/:id` - Cancel interview

### Room Endpoints
- `POST /api/rooms/:token/join` - Join interview room
- `GET /api/rooms/:token/status` - Get room status

### Code Execution
- `POST /api/compile` - Execute code
- `GET /api/compile/history/:interviewId` - Get execution history

## WebSocket Events

### Client to Server
- `joinRoom` - Join interview room
- `chatMessage` - Send chat message
- `sharedNoteUpdate` - Update shared notes
- `signal` - WebRTC signaling
- `screenShareStart/Stop` - Screen sharing control
- `timerUpdate` - Timer control
- `endInterview` - End interview

### Server to Client
- `roomJoined` - Room join confirmation
- `userJoined/Left` - User presence updates
- `chatMessage` - Receive chat message
- `sharedNoteUpdate` - Shared notes update
- `signal` - WebRTC signaling
- `screenShareStart/Stop` - Screen sharing events
- `timerUpdate` - Timer updates
- `interviewEnded` - Interview ended

## Testing

### Backend Tests
```bash
cd server
npm test
npm run test:watch
```

### Frontend Tests
```bash
npm test
npm run test:watch
```

### E2E Tests
```bash
npm run test:e2e
```

## Deployment

### Production Build
```bash
# Frontend
npm run build

# Backend
cd server
npm run build
```

### Docker Production
```bash
# Build production images
docker-compose -f docker-compose.prod.yml build

# Deploy
docker-compose -f docker-compose.prod.yml up -d
```

### Environment Considerations
- Use strong JWT secrets in production
- Configure proper CORS origins
- Set up SSL/TLS certificates
- Configure TURN servers for WebRTC
- Set up monitoring and logging
- Configure backup strategies for database

## Security Features

- **Authentication**: JWT with refresh tokens
- **Authorization**: Role-based access control
- **Rate Limiting**: API endpoint protection
- **Input Validation**: Comprehensive request validation
- **CSRF Protection**: Cross-site request forgery prevention
- **Helmet**: Security headers middleware
- **Code Execution**: Sandboxed environment with resource limits

## Monitoring & Logging

- **Winston**: Structured logging
- **Morgan**: HTTP request logging
- **Audit Logs**: Complete activity tracking
- **Health Checks**: Service availability monitoring

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Ensure all tests pass
6. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions:
- Create an issue in the repository
- Check the documentation
- Review the API endpoints and WebSocket events