import express from 'express';
import cors from 'cors';
import { Server } from 'http';
import emailRoutes from './routes/email';
import { emailService } from './services/email.service';

const app = express();
const PORT = process.env.PORT || 3001;

let server: Server;

// Middleware
app.use(cors({
  origin: (origin, callback) => {
    // 개발 환경: localhost 모든 포트 허용
    if (!origin || origin.startsWith('http://localhost:')) {
      callback(null, true);
    } else {
      callback(new Error('CORS not allowed'));
    }
  },
  credentials: true,
}));
app.use(express.json({ limit: '50mb' }));

// 요청 로깅
app.use((req, _res, next) => {
  console.log(`📨 ${req.method} ${req.path}`, req.body ? JSON.stringify(req.body).slice(0, 200) : '');
  next();
});

// Routes
app.use('/api/email', emailRoutes);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Server Error:', err);
  res.status(500).json({
    success: false,
    error: { code: 'SERVER_ERROR', message: err.message },
  });
});

// Graceful shutdown
const gracefulShutdown = async (signal: string) => {
  console.log(`\n⚠️  ${signal} 시그널 수신. 서버를 종료합니다...`);

  // 새로운 연결 거부
  server.close(async () => {
    console.log('📡 HTTP 서버 종료됨');

    try {
      // 이메일 서비스 자원 정리
      await emailService.cleanup();
      console.log('📧 이메일 서비스 자원 정리 완료');

      console.log('✅ 모든 자원이 정리되었습니다. 안녕히!');
      process.exit(0);
    } catch (error) {
      console.error('❌ 자원 정리 중 오류:', error);
      process.exit(1);
    }
  });

  // 10초 후 강제 종료
  setTimeout(() => {
    console.error('⏰ 타임아웃! 강제 종료합니다.');
    process.exit(1);
  }, 10000);
};

// 시그널 핸들러 등록
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Uncaught exception handler
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  gracefulShutdown('uncaughtException');
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});

// Start server
server = app.listen(PORT, () => {
  console.log(`🚀 Email Autour Server running on http://localhost:${PORT}`);
  console.log(`📋 Press Ctrl+C to stop`);
});
