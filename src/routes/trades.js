import { Router } from 'express';
import { pool } from '../db.js'; // Import pool kết nối

const router = Router();

/**
 * [POST] /trades
 * Ghi lại một giao dịch (log a trade)
 * Body: { txHash, walletAddress, marketId, outcomeId, tradeType, amount, shares, pricePerShare }
 */
router.post('/', async (req, res) => {
  const { 
    txHash, 
    walletAddress, 
    marketId, 
    outcomeId, 
    tradeType, 
    amount, 
    shares, 
    pricePerShare 
  } = req.body;

  // Kiểm tra dữ liệu cơ bản
  if (!txHash || !walletAddress || !marketId || !outcomeId || !tradeType) {
    return res.status(400).json({ error: 'Thiếu các trường thông tin bắt buộc.' });
  }

  const conn = await pool.getConnection();
  try {
    // Bắt đầu transaction
    await conn.beginTransaction();

    // 1. Tìm hoặc tạo user (Upsert)
    // ON DUPLICATE KEY UPDATE: Nếu ví đã tồn tại, tự động bỏ qua lỗi
    const [userResult] = await conn.query(
      `INSERT INTO users (wallet_address) VALUES (?)
       ON DUPLICATE KEY UPDATE wallet_address = VALUES(wallet_address)`,
      [walletAddress.toLowerCase()]
    );
    
    let userId;
    if (userResult.insertId) {
      userId = userResult.insertId; // ID của user mới
    } else {
      // Lấy ID của user đã tồn tại
      const [rows] = await conn.query('SELECT id FROM users WHERE wallet_address = ?', [walletAddress.toLowerCase()]);
      userId = rows[0].id;
    }

    // 2. Ghi giao dịch vào bảng 'trades'
    await conn.query(
      `INSERT INTO trades (tx_hash, user_id, market_id, outcome_id, trade_type, amount, shares, price_per_share)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [txHash, userId, marketId, outcomeId, tradeType, amount, shares, pricePerShare]
    );

    // Commit transaction
    await conn.commit();
    res.status(201).json({ message: 'Giao dịch đã được ghi lại thành công.' });

  } catch (e) {
    // Hủy bỏ transaction nếu có lỗi
    await conn.rollback();
    
    // Nếu lỗi là do trùng txHash (đã ghi rồi)
    if (e.code === 'ER_DUP_ENTRY') {
      return res.status(200).json({ message: 'Giao dịch này đã được ghi lại từ trước.' });
    }

    console.error('Lỗi khi ghi trade:', e.message);
    res.status(500).json({ error: 'Lỗi máy chủ nội bộ' });
  } finally {
    // Luôn trả kết nối về pool
    conn.release();
  }
});

/**
 * [GET] /trades
 * Lấy lịch sử giao dịch (cho 1 thị trường hoặc tất cả)
 * Ví dụ: /trades?marketId=1
 */
router.get('/', async (req, res) => {
  const { marketId } = req.query;

  try {
    let sqlQuery = `
      SELECT t.*, u.wallet_address, o.type AS outcome_type
      FROM trades t
      JOIN users u ON t.user_id = u.id
      JOIN outcomes o ON t.outcome_id = o.id
    `;
    const params = [];

    // Nếu có query param marketId, thì lọc theo market đó
    if (marketId) {
      sqlQuery += ' WHERE t.market_id = ?';
      params.push(marketId);
    }

    sqlQuery += ' ORDER BY t.timestamp DESC LIMIT 200';
    
    const [rows] = await pool.query(sqlQuery, params);
    res.status(200).json(rows);

  } catch (e) {
    console.error('Lỗi khi lấy trades:', e.message);
    res.status(500).json({ error: 'Lỗi máy chủ nội bộ' });
  }
});

export default router;