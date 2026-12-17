USE campusmarket;

SET @needs_index_fix = (
  SELECT COUNT(*) FROM information_schema.statistics
  WHERE table_schema = DATABASE() AND table_name = 'carts' AND index_name = 'uq_cart_open'
);
SET @sql = IF(@needs_index_fix > 0,
  'ALTER TABLE carts DROP INDEX uq_cart_open, ADD KEY idx_cart_user_status (user_id, status)',
  'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @needs_payment_phone = (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'orders' AND column_name = 'payment_phone'
);
SET @sql = IF(@needs_payment_phone = 0,
  'ALTER TABLE orders ADD COLUMN payment_phone VARCHAR(30) DEFAULT NULL AFTER payment_method',
  'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @needs_payment_reference = (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'orders' AND column_name = 'payment_reference'
);
SET @sql = IF(@needs_payment_reference = 0,
  'ALTER TABLE orders ADD COLUMN payment_reference VARCHAR(40) DEFAULT NULL AFTER payment_phone',
  'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;