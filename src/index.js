import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';

// Import các routes (đã xóa comment)
import healthRouter from './routes/health.js';
import marketsRouter from './routes/markets.js';
import tradesRouter from './routes/trades.js';

// Tải biến môi trường từ file .env
dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

// --- Middlewares (Phần mềm trung gian) ---
app.use(cors({ origin: '*' }));
app.use(express.json());
app.use(morgan('dev'));

// --- API Routes (Đường dẫn API) ---
// (Đã xóa comment)
app.use('/health', healthRouter);
app.use('/markets', marketsRouter);
app.use('/trades', tradesRouter);

// Route gốc (để kiểm tra nhanh)
app.get('/', (req, res) => {
  res.send('Chào mừng đến với Polymarket Demo Backend!');
});

// Khởi động server
app.listen(PORT, () => {
  console.log(`🚀 Server đang chạy tại http://localhost:${PORT}`);
});