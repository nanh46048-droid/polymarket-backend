import { Router } from 'express';
import { pool } from '../db.js'; // Import pool kết nối

const router = Router();

/**
 * [GET] /markets
 * Lấy TẤT CẢ thị trường (kèm theo outcomes của chúng)
 */
router.get('/', async (req, res) => {
  try {
    // Câu lệnh SQL này join bảng markets và outcomes
    // và gom các outcomes lại thành một mảng JSON (yêu cầu MySQL 8+)
    const [rows] = await pool.query(`
      SELECT 
        m.*, 
        JSON_ARRAYAGG(
          JSON_OBJECT('id', o.id, 'type', o.type, 'current_price', o.current_price)
        ) AS outcomes
      FROM markets m
      LEFT JOIN outcomes o ON o.market_id = m.id
      GROUP BY m.id
      ORDER BY m.created_at DESC
    `);
    res.status(200).json(rows);
  } catch (e) {
    console.error('Lỗi khi lấy markets:', e.message);
    res.status(500).json({ error: 'Lỗi máy chủ nội bộ' });
  }
});

/**
 * [POST] /markets
 * Tạo một thị trường MỚI
 * Body: { "question": "...", "description": "...", "category": "..." }
 */
router.post('/', async (req, res) => {
  const { question, description, imageUrl, category } = req.body;

  // Kiểm tra trường bắt buộc
  if (!question) {
    return res.status(400).json({ error: 'Trường "question" là bắt buộc.' });
  }

  const conn = await pool.getConnection(); // Lấy 1 kết nối từ pool
  try {
    // Bắt đầu một Transaction (để đảm bảo cả 2 lệnh cùng thành công)
    await conn.beginTransaction();

    // 1. Thêm vào bảng 'markets'
    const [marketResult] = await conn.query(
      'INSERT INTO markets (question, description, image_url, category) VALUES (?, ?, ?, ?)',
      [question, description, imageUrl, category]
    );
    
    const marketId = marketResult.insertId; // Lấy ID vừa được tạo

    // 2. Tự động tạo 2 outcomes (YES/NO) tương ứng
    await conn.query(
      'INSERT INTO outcomes (market_id, type) VALUES (?, "YES"), (?, "NO")',
      [marketId, marketId]
    );

    // 3. Commit (xác nhận) transaction
    await conn.commit();
    
    // Trả về dữ liệu market vừa tạo
    res.status(201).json({ 
      id: marketId, 
      question, 
      status: 'OPEN'
    });

  } catch (e) {
    // 4. Nếu có lỗi, Rollback (hủy bỏ) transaction
    await conn.rollback();
    console.error('Lỗi khi tạo market:', e.message);
    res.status(500).json({ error: 'Lỗi máy chủ nội bộ' });
  } finally {
    // 5. Luôn luôn trả kết nối về pool dù thành công hay thất bại
    conn.release();
  }
});

/**
 * [PATCH] /markets/:id/resolve
 * Chốt kết quả (Resolve) một thị trường
 * Body: { "outcome": "YES" } hoặc { "outcome": "NO" }
 */
router.patch('/:id/resolve', async (req, res) => {
  const { id } = req.params;
  const { outcome } = req.body; // "YES" hoặc "NO"

  // Kiểm tra đầu vào
  if (!outcome || (outcome !== 'YES' && outcome !== 'NO')) {
    return res.status(400).json({ error: 'Trường "outcome" phải là "YES" hoặc "NO".' });
  }

  try {
    const [result] = await pool.query(
      "UPDATE markets SET status = 'RESOLVED', resolved_outcome = ? WHERE id = ?",
      [outcome, id]
    );

    // Kiểm tra xem có dòng nào được cập nhật không
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Không tìm thấy thị trường này.' });
    }

    res.status(200).json({ message: `Thị trường ${id} đã được chốt kết quả: ${outcome}` });
  } catch (e) {
    console.error('Lỗi khi resolve market:', e.message);
    res.status(500).json({ error: 'Lỗi máy chủ nội bộ' });
  }
});

export default router;