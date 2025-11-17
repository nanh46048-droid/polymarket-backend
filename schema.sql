-- Tạo database nếu chưa có
CREATE DATABASE IF NOT EXISTS polymarket_demo;
USE polymarket_demo;

-- 1. Bảng người dùng (lưu ví)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  wallet_address VARCHAR(255) UNIQUE NOT NULL,
  username VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Bảng thị trường (sự kiện dự đoán)
CREATE TABLE IF NOT EXISTS markets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  question TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  category VARCHAR(100),
  status ENUM('OPEN', 'RESOLVED') DEFAULT 'OPEN',
  resolved_outcome ENUM('YES', 'NO'),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Bảng kết quả (YES/NO cho mỗi thị trường)
CREATE TABLE IF NOT EXISTS outcomes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  market_id INT NOT NULL,
  type ENUM('YES', 'NO') NOT NULL,
  current_price DECIMAL(20,6),
  total_shares DECIMAL(30,6),
  FOREIGN KEY (market_id) REFERENCES markets(id) ON DELETE CASCADE
);

-- 4. Bảng giao dịch (lịch sử)
CREATE TABLE IF NOT EXISTS trades (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tx_hash VARCHAR(255) UNIQUE NOT NULL,
  user_id INT NOT NULL,
  market_id INT NOT NULL,
  outcome_id INT NOT NULL,
  trade_type ENUM('BUY', 'SELL') NOT NULL,
  amount DECIMAL(30,6) NOT NULL,
  shares DECIMAL(30,6) NOT NULL,
  price_per_share DECIMAL(20,6) NOT NULL,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (market_id) REFERENCES markets(id) ON DELETE CASCADE,
  FOREIGN KEY (outcome_id) REFERENCES outcomes(id) ON DELETE CASCADE
);