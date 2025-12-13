import express, { Express, Request, Response } from 'express';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const app: Express = express();
const httpServer = createServer(app);
const io = new SocketIOServer(httpServer, {
    cors: {
        origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
        methods: ['GET', 'POST']
    }
});

const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173'
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (req: Request, res: Response) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        service: 'eduforge-backend'
    });
});

// API Routes (to be implemented)
app.get('/api', (req: Request, res: Response) => {
    res.json({
        message: 'EduForge API v1.0',
        endpoints: {
            auth: '/api/auth',
            rooms: '/api/rooms',
            games: '/api/games',
            scores: '/api/scores',
            analytics: '/api/analytics'
        }
    });
});

// Socket.IO connection handling
io.on('connection', (socket) => {
    console.log(`Client connected: ${socket.id}`);

    socket.on('disconnect', () => {
        console.log(`Client disconnected: ${socket.id}`);
    });

    // Room events (to be implemented)
    socket.on('join-room', (roomCode: string) => {
        console.log(`Socket ${socket.id} joining room: ${roomCode}`);
        socket.join(roomCode);
    });

    socket.on('leave-room', (roomCode: string) => {
        console.log(`Socket ${socket.id} leaving room: ${roomCode}`);
        socket.leave(roomCode);
    });
});

// Start server
httpServer.listen(PORT, () => {
    console.log(`🚀 EduForge Backend running on port ${PORT}`);
    console.log(`📡 Socket.IO server ready`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
});

export { app, io };
