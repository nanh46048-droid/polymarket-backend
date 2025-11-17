import { Router } from 'express';
import { pool } from '../db.js'; // Import pool kết nối từ file db.js

const router = Router();

/**
 * [GET] /health
 * Kiểm tra xem server có đang chạy và kết nối được database không.
 */
router.get('/', async (req, res) => {
  try {
    // Thử gửi một câu lệnh đơn giản đến DB (SELECT 1 là lệnh nhanh nhất)
    await pool.query('SELECT 1');
    
    // Nếu lệnh trên thành công, trả về status OK
    res.status(200).json({
      status: 'OK',
      message: 'Backend đang chạy và kết nối Database thành công.',
    });
  } catch (error) {
    // Nếu lệnh trên thất bại (ví dụ: sai mật khẩu, DB bị tắt)
    res.status(500).json({
      status: 'Error',
      message: 'Backend đang chạy, nhưng không thể kết nối Database.',
      error: error.message,
    });
  }
});

export default router;