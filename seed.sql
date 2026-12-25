USE campusmarket;

-- 1. Categories (slug has UNIQUE KEY uq_category_slug)
INSERT INTO categories (name, slug) VALUES
    ('Fashion', 'fashion'),
    ('Electronics', 'electronics'),
    ('Accessories', 'accessories'),
    ('Home & Living', 'home-and-living'),
    ('Stationaries', 'stationaries')
ON DUPLICATE KEY UPDATE
    name = VALUES(name);

-- 2. Users (email has UNIQUE KEY uq_users_email; placeholder hash strings only)
INSERT INTO users (full_name, email, password_hash, is_admin) VALUES
    ('Campus Admin', 'admin@campusmarket.ac.ke', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 1),
    ('Sang Kiprotich', 'sang.bethwel@campusmarket.ac.ke', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 0),
    ('Calistus Mboya', 'calistus.mboya@campusmarket.ac.ke', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 0)
ON DUPLICATE KEY UPDATE
    full_name = VALUES(full_name),
    is_admin  = VALUES(is_admin);

-- 3. Products (slug has UNIQUE KEY uq_product_slug)
INSERT INTO products (
    slug, name, category_id, price, stock, tag, is_sale, is_new, image, alt_text, description, is_active
)
SELECT
    v.slug, v.name, c.category_id, v.price, v.stock, v.tag, v.is_sale, v.is_new, v.image, v.alt_text, v.description, 1
FROM (
    SELECT 'denim-jacket' AS slug, 'Classic Denim Jacket' AS name, 'fashion' AS cat_slug,
           1559.00 AS price, 25 AS stock, 'New' AS tag, 0 AS is_sale, 1 AS is_new,
           'images/denim-jacket.jpg' AS image,
           'Classic mid-wash blue denim jacket displayed on a plain background' AS alt_text,
           'Timeless mid-wash denim jacket, great for layering on cool campus evenings.' AS description
    UNION ALL
    SELECT 'wireless-headphones', 'Wireless Headphones', 'electronics',
           1299.00, 30, '-20%', 1, 0,
           'images/wireless-headphones.jpg',
           'Black over-ear wireless Bluetooth headphones with padded ear cushions',
           'Over-ear Bluetooth headphones with noise isolation and all-day battery.'
    UNION ALL
    SELECT 'leather-watch', 'Leather Watch', 'accessories',
           1819.00, 20, NULL, 0, 0,
           'images/leather-watch.jpg',
           'Analog wristwatch with a brown leather strap and round white dial',
           'Minimalist analog watch with a genuine leather strap and quartz movement.'
    UNION ALL
    SELECT 'table-lamp', 'Modern Table Lamp', 'home-and-living',
           2729.00, 18, 'Hot', 0, 1,
           'images/table-lamp.jpg',
           'Adjustable modern LED desk lamp glowing warm white',
           'Adjustable LED desk lamp with warm and cool light modes for late-night study.'
    UNION ALL
    SELECT 'canvas-sneakers', 'Canvas Sneakers', 'fashion',
           1949.00, 22, NULL, 0, 0,
           'images/canvas-sneakers.jpg',
           'Pair of white low-top canvas sneakers with rubber soles',
           'Lightweight everyday canvas sneakers with a cushioned sole and classic look.'
    UNION ALL
    SELECT 'smart-speaker', 'Smart Speaker', 'electronics',
           1689.00, 15, '-15%', 1, 0,
           'images/smart-speakers.jpg',
           'Compact cylindrical voice controlled smart speaker',
           'Compact voice-controlled smart speaker with rich sound for your dorm room.'
    UNION ALL
    SELECT 'books', 'Books', 'stationaries',
           850.00, 45, 'Sale', 1, 0,
           'images/library.png',
           'Stack of assorted study books arranged on a library shelf',
           'Assorted study books and notebooks to keep your coursework organised.'
    UNION ALL
    SELECT 'pens', 'Pens', 'stationaries',
           150.00, 100, 'Sale', 1, 0,
           'images/pens.png',
           'Set of ballpoint pens grouped together on a desk',
           'Smooth-writing ballpoint pens, perfect for lectures and quick notes.'
    UNION ALL
    SELECT 'scientific-calculator', 'Scientific Calculator', 'stationaries',
           1450.00, 35, 'New', 0, 1,
           'images/pens.png',
           'Scientific calculator for engineering and mathematics coursework',
           'Multi-function scientific calculator suitable for exams and lab calculations.'
    UNION ALL
    SELECT 'usb-c-powerbank', '20,000mAh Power Bank', 'electronics',
           2450.00, 24, 'Hot', 0, 1,
           'images/Consumer-Electronics.png',
           'Portable high-capacity power bank for phones and tablets',
           'High-capacity portable charger to keep devices powered through long lecture days.'
    UNION ALL
    SELECT 'dorm-throw-cushion', 'Dorm Throw Cushion', 'home-and-living',
           950.00, 30, NULL, 0, 0,
           'images/home&living.jpg',
           'Soft decorative cushion for dorm room seating',
           'Comfortable decorative cushion to brighten up hostel and apartment spaces.'
    UNION ALL
    SELECT 'canvas-tote-bag', 'Campus Canvas Tote Bag', 'accessories',
           780.00, 40, 'New', 0, 1,
           'images/accessories.jpg',
           'Durable canvas tote bag for books and everyday carry',
           'Sturdy everyday canvas tote sized for notebooks, chargers, and personal items.'
) AS v
JOIN categories c ON c.slug = v.cat_slug
ON DUPLICATE KEY UPDATE
    name        = VALUES(name),
    category_id = VALUES(category_id),
    price       = VALUES(price),
    stock       = VALUES(stock),
    tag         = VALUES(tag),
    is_sale     = VALUES(is_sale),
    is_new      = VALUES(is_new),
    image       = VALUES(image),
    alt_text    = VALUES(alt_text),
    description = VALUES(description),
    is_active   = VALUES(is_active);

-- 4. Sample Contact Message (idempotent check so re-running does not insert duplicates)
INSERT INTO contact_messages (name, email, subject, body, is_read)
SELECT 'Amina', 'amina.student@campusmarket.ac.ke', 'Delivery inquiry',
       'Hi team, do you deliver directly to campus hostels on Saturdays?', 0
WHERE NOT EXISTS (
    SELECT 1 FROM contact_messages
    WHERE email = 'amina.student@campusmarket.ac.ke'
      AND subject = 'Delivery inquiry'
);

-- 5. Sample Orders (order_code has UNIQUE KEY uq_order_code; KSh 6,500 free-shipping rule applied)
INSERT INTO orders (
    order_code, user_id, subtotal, delivery_fee, total, status,
    delivery_name, delivery_phone, delivery_address, payment_method, payment_reference
)
SELECT
    o.order_code, u.user_id, o.subtotal, o.delivery_fee, o.total, o.status,
    o.delivery_name, o.delivery_phone, o.delivery_address, o.payment_method, o.payment_reference
FROM (
    SELECT 'CM-2026-00001' AS order_code, 'sang.bethwel@campusmarket.ac.ke' AS email,
           3378.00 AS subtotal, 150.00 AS delivery_fee, 3528.00 AS total, 'delivered' AS status,
           'Sang Kiprotich' AS delivery_name, '+254712345678' AS delivery_phone,
           'Main Campus Hostel, Block A, Room 14' AS delivery_address, 'mpesa' AS payment_method,
           'QGH7ABC123' AS payment_reference
    UNION ALL
    SELECT 'CM-2026-00002', 'sang.bethwel@campusmarket.ac.ke',
           6800.00, 0.00, 6800.00, 'shipped',
           'Sang Kiprotich', '+254712345678',
           'Rongai Student Residence, Gate B', 'mpesa',
           'RKL9XYZ456'
    UNION ALL
    SELECT 'CM-2026-00003', 'calistus.mboya@campusmarket.ac.ke',
           2729.00, 150.00, 2879.00, 'paid',
           'Calistus Mboya', '+254723456789',
           'Hostel Block C, Room 08', 'mpesa',
           'SHJ4MNP789'
    UNION ALL
    SELECT 'CM-2026-00004', 'calistus.mboya@campusmarket.ac.ke',
           1949.00, 150.00, 2099.00, 'pending',
           'Calistus Mboya', '+254723456789',
           'Hostel Block C, Room 08', 'cash',
           NULL
    UNION ALL
    SELECT 'CM-2026-00005', 'sang.bethwel@campusmarket.ac.ke',
           1559.00, 150.00, 1709.00, 'cancelled',
           'Sang Kiprotich', '+254712345678',
           'Main Campus Hostel, Block A, Room 14', 'card',
           NULL
) AS o
JOIN users u ON u.email = o.email
ON DUPLICATE KEY UPDATE
    subtotal          = VALUES(subtotal),
    delivery_fee      = VALUES(delivery_fee),
    total             = VALUES(total),
    status            = VALUES(status),
    delivery_name     = VALUES(delivery_name),
    delivery_phone    = VALUES(delivery_phone),
    delivery_address  = VALUES(delivery_address),
    payment_method    = VALUES(payment_method),
    payment_reference = VALUES(payment_reference);

-- 6. Sample Order Items (idempotent insert per order_id + product_name)
INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity, line_total)
SELECT o.order_id, p.product_id, v.product_name, v.unit_price, v.quantity, v.line_total
FROM (
    SELECT 'CM-2026-00001' AS order_code, 'leather-watch' AS slug, 'Leather Watch' AS product_name,
           1819.00 AS unit_price, 1 AS quantity, 1819.00 AS line_total
    UNION ALL
    SELECT 'CM-2026-00001', 'denim-jacket', 'Classic Denim Jacket',
           1559.00, 1, 1559.00
    UNION ALL
    SELECT 'CM-2026-00002', 'table-lamp', 'Modern Table Lamp',
           2729.00, 2, 5458.00
    UNION ALL
    SELECT 'CM-2026-00002', 'books', 'Books',
           850.00, 1, 850.00
    UNION ALL
    SELECT 'CM-2026-00002', 'pens', 'Pens',
           150.00, 1, 150.00
    UNION ALL
    SELECT 'CM-2026-00003', 'table-lamp', 'Modern Table Lamp',
           2729.00, 1, 2729.00
    UNION ALL
    SELECT 'CM-2026-00004', 'canvas-sneakers', 'Canvas Sneakers',
           1949.00, 1, 1949.00
    UNION ALL
    SELECT 'CM-2026-00005', 'denim-jacket', 'Classic Denim Jacket',
           1559.00, 1, 1559.00
) AS v
JOIN orders o ON o.order_code = v.order_code
LEFT JOIN products p ON p.slug = v.slug
WHERE NOT EXISTS (
    SELECT 1 FROM order_items oi
    WHERE oi.order_id = o.order_id
      AND oi.product_name = v.product_name
);
