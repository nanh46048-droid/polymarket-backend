import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

// Tải các biến từ file .env
dotenv.config();

// Tạo một "pool" kết nối để tái sử dụng
export const pool = mysql.createPool({
  host: process.env.MYSQL_HOST,
  user: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD,
  database: process.env.MYSQL_DATABASE,
  port: process.env.MYSQL_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Thử kết nối ngay khi file này được chạy
pool.getConnection()
  .then(connection => {
    console.log('✅ Đã kết nối thành công đến MySQL!');
    connection.release(); // Trả kết nối về pool
  })
  .catch(err => {
    console.error('❌ Không thể kết nối đến MySQL:', err.message);
  });