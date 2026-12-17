
USE campusmarket;
INSERT INTO categories (category_id, name, slug) VALUES (1, 'Accessories', 'accessories')
  ON DUPLICATE KEY UPDATE name = VALUES(name);
INSERT INTO categories (category_id, name, slug) VALUES (2, 'Electronics', 'electronics')
  ON DUPLICATE KEY UPDATE name = VALUES(name);
INSERT INTO categories (category_id, name, slug) VALUES (3, 'Fashion', 'fashion')
  ON DUPLICATE KEY UPDATE name = VALUES(name);
INSERT INTO categories (category_id, name, slug) VALUES (4, 'Home & Living', 'home-living')
  ON DUPLICATE KEY UPDATE name = VALUES(name);
INSERT INTO categories (category_id, name, slug) VALUES (5, 'Stationaries', 'stationaries')
  ON DUPLICATE KEY UPDATE name = VALUES(name);
INSERT INTO products (slug, name, category_id, price, stock, tag, is_sale, is_new, image, alt_text, description) VALUES
  ('denim-jacket', 'Classic Denim Jacket', 3, 1559.0, 12, 'New', 0, 1, 'images/denim-jacket.jpg', 'Classic mid-wash blue denim jacket laid flat on a light background', 'A timeless mid-wash denim jacket cut for everyday campus wear. The sturdy cotton denim softens with each wash, and the button-through front layers easily over hoodies or tees for cool evenings. Features two chest pockets, two side pockets, and adjustable button cuffs.')
  ON DUPLICATE KEY UPDATE name = VALUES(name), price = VALUES(price), stock = VALUES(stock);
INSERT INTO products (slug, name, category_id, price, stock, tag, is_sale, is_new, image, alt_text, description) VALUES
  ('wireless-headphones', 'Wireless Headphones', 2, 1299.0, 5, '-20%', 1, 0, 'images/wireless-headphones.jpg', 'Black over-ear wireless Bluetooth headphones with padded cushions', 'Over-ear Bluetooth headphones with soft padded cushions and passive noise isolation to help you focus during study sessions. Enjoy up to 20 hours of playback on a single charge, a built-in microphone for calls, and quick USB-C charging.')
  ON DUPLICATE KEY UPDATE name = VALUES(name), price = VALUES(price), stock = VALUES(stock);
INSERT INTO products (slug, name, category_id, price, stock, tag, is_sale, is_new, image, alt_text, description) VALUES
  ('leather-watch', 'Leather Watch', 1, 1819.0, 3, NULL, 0, 0, 'images/leather-watch.jpg', 'Analog wristwatch with a brown leather strap and a round white dial', 'A minimalist analog watch with a genuine leather strap and a clean round white dial. Reliable quartz movement keeps accurate time, while the slim case pairs well with both casual and formal outfits. Water resistant for everyday splashes.')
  ON DUPLICATE KEY UPDATE name = VALUES(name), price = VALUES(price), stock = VALUES(stock);
INSERT INTO products (slug, name, category_id, price, stock, tag, is_sale, is_new, image, alt_text, description) VALUES
  ('table-lamp', 'Modern Table Lamp', 4, 2729.0, 0, 'Hot', 0, 0, 'images/table-lamp.jpg', 'Adjustable modern LED desk lamp glowing warm white on a study desk', 'An adjustable LED desk lamp with warm and cool light modes to match late-night study or early-morning reading. The flexible arm directs light exactly where you need it, and the energy-saving LED stays cool to the touch.')
  ON DUPLICATE KEY UPDATE name = VALUES(name), price = VALUES(price), stock = VALUES(stock);
INSERT INTO products (slug, name, category_id, price, stock, tag, is_sale, is_new, image, alt_text, description) VALUES
  ('canvas-sneakers', 'Canvas Sneakers', 3, 1949.0, 9, NULL, 0, 0, 'images/canvas-sneakers.jpg', 'Pair of white low-top canvas sneakers with rubber soles', 'Lightweight low-top canvas sneakers with a cushioned insole and durable rubber sole. The classic clean silhouette goes with everything, and the breathable canvas keeps your feet comfortable through a full day of classes.')
  ON DUPLICATE KEY UPDATE name = VALUES(name), price = VALUES(price), stock = VALUES(stock);
INSERT INTO products (slug, name, category_id, price, stock, tag, is_sale, is_new, image, alt_text, description) VALUES
  ('smart-speaker', 'Smart Speaker', 2, 1689.0, 6, '-15%', 1, 0, 'images/smart-speakers.jpg', 'Small cylindrical voice controlled smart speaker resting on a table', 'A compact voice-controlled smart speaker that delivers surprisingly rich, room-filling sound for your dorm room. Stream music wirelessly, set reminders, and get quick answers hands-free. Small enough to fit on any shelf or desk.')
  ON DUPLICATE KEY UPDATE name = VALUES(name), price = VALUES(price), stock = VALUES(stock);
INSERT INTO products (slug, name, category_id, price, stock, tag, is_sale, is_new, image, alt_text, description) VALUES
  ('books', 'Books', 5, 850.0, 20, 'Sale', 1, 1, 'images/library.png', 'Stack of assorted study books arranged on a library shelf', 'An assorted set of study books and notebooks to keep your coursework organised across every subject. Quality paper stands up to highlighters and ink, and the durable covers survive being tossed in and out of a backpack all semester.')
  ON DUPLICATE KEY UPDATE name = VALUES(name), price = VALUES(price), stock = VALUES(stock);
INSERT INTO products (slug, name, category_id, price, stock, tag, is_sale, is_new, image, alt_text, description) VALUES
  ('pens', 'Pens', 5, 150.0, 40, 'Sale', 1, 1, 'images/pens.png', 'Set of ballpoint pens grouped together on a desk', 'A set of smooth-writing ballpoint pens that glide across the page, perfect for fast lecture notes and quick to-do lists. The comfortable grip reduces hand fatigue during long writing sessions, and the reliable ink dries quickly to avoid smudging.')
  ON DUPLICATE KEY UPDATE name = VALUES(name), price = VALUES(price), stock = VALUES(stock);
INSERT INTO users (full_name, email, password_hash) VALUES
  ('Demo Student', 'student@example.com', '$2y$10$tTrQ/T4fIdnL6k82ZqvYkOr9xffVtOZa/mxdJCeLV0dNFwEnt5eya')
  ON DUPLICATE KEY UPDATE full_name = VALUES(full_name);
INSERT INTO contact_messages (name, email, subject, body) SELECT 'Amina',
'amina@example.com', 'Delivery', 'Do you deliver to the main campus hostel?' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM contact_messages WHERE email = 'amina@example.com' AND subject = 'Delivery');
