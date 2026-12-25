CREATE DATABASE IF NOT EXISTS campusmarket
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE campusmarket;

CREATE TABLE IF NOT EXISTS users (
    user_id       INT UNSIGNED NOT NULL AUTO_INCREMENT,
    full_name     VARCHAR(80)  NOT NULL,
    email         VARCHAR(190) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    is_admin      TINYINT(1)   NOT NULL DEFAULT 0,
    created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id),
    UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS remember_tokens (
    token_id    INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id     INT UNSIGNED NOT NULL,
    token_hash  CHAR(64)     NOT NULL,
    user_agent  VARCHAR(255) DEFAULT NULL,
    expires_at  DATETIME     NOT NULL,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (token_id),
    UNIQUE KEY uq_token_hash (token_hash),
    KEY idx_token_user (user_id),
    KEY idx_token_expiry (expires_at),
    CONSTRAINT fk_token_user FOREIGN KEY (user_id)
        REFERENCES users (user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sessions (
    session_id    CHAR(128)    NOT NULL,
    data          MEDIUMTEXT   NOT NULL,
    last_activity DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at    DATETIME     NOT NULL,
    PRIMARY KEY (session_id),
    KEY idx_session_expiry (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS categories (
    category_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    name        VARCHAR(60)  NOT NULL,
    slug        VARCHAR(60)  NOT NULL,
    PRIMARY KEY (category_id),
    UNIQUE KEY uq_category_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS products (
    product_id  INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    slug        VARCHAR(60)   NOT NULL,
    name        VARCHAR(120)  NOT NULL,
    category_id INT UNSIGNED  NOT NULL,
    price       DECIMAL(10,2) NOT NULL,
    stock       INT UNSIGNED  NOT NULL DEFAULT 0,
    tag         VARCHAR(20)   DEFAULT NULL,
    is_sale     TINYINT(1)    NOT NULL DEFAULT 0,
    is_new      TINYINT(1)    NOT NULL DEFAULT 0,
    image       VARCHAR(255)  DEFAULT NULL,
    alt_text    VARCHAR(255)  DEFAULT NULL,
    description TEXT,
    is_active   TINYINT(1)    NOT NULL DEFAULT 1,
    created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (product_id),
    UNIQUE KEY uq_product_slug (slug),
    KEY idx_product_category (category_id),
    KEY idx_product_active (is_active),
    FULLTEXT KEY ft_product_search (name, description),
    CONSTRAINT fk_product_category FOREIGN KEY (category_id)
        REFERENCES categories (category_id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS carts (
    cart_id    INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id    INT UNSIGNED NOT NULL,
    status     ENUM('open','converted','abandoned') NOT NULL DEFAULT 'open',
    created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (cart_id),
    KEY idx_cart_user_status (user_id, status),
    CONSTRAINT fk_cart_user FOREIGN KEY (user_id)
        REFERENCES users (user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cart_items (
    cart_item_id INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    cart_id      INT UNSIGNED  NOT NULL,
    product_id   INT UNSIGNED  NOT NULL,
    quantity     INT UNSIGNED  NOT NULL DEFAULT 1,
    unit_price   DECIMAL(10,2) NOT NULL,
    added_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (cart_item_id),
    UNIQUE KEY uq_cart_product (cart_id, product_id),
    CONSTRAINT fk_item_cart FOREIGN KEY (cart_id)
        REFERENCES carts (cart_id) ON DELETE CASCADE,
    CONSTRAINT fk_item_product FOREIGN KEY (product_id)
        REFERENCES products (product_id) ON DELETE CASCADE,
    CONSTRAINT chk_item_qty CHECK (quantity > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS orders (
    order_id          INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    order_code        VARCHAR(24)   NOT NULL,
    user_id           INT UNSIGNED  NOT NULL,
    subtotal          DECIMAL(10,2) NOT NULL,
    delivery_fee      DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    total             DECIMAL(10,2) NOT NULL,
    status            ENUM('pending','paid','shipped','delivered','cancelled') NOT NULL DEFAULT 'pending',
    delivery_name     VARCHAR(80)   NOT NULL,
    delivery_phone    VARCHAR(30)   NOT NULL,
    delivery_address  VARCHAR(255)  NOT NULL,
    payment_method    VARCHAR(30)   NOT NULL DEFAULT 'mpesa',
    payment_reference VARCHAR(20)   DEFAULT NULL,
    placed_at         DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (order_id),
    UNIQUE KEY uq_order_code (order_code),
    KEY idx_order_user (user_id),
    CONSTRAINT fk_order_user FOREIGN KEY (user_id)
        REFERENCES users (user_id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS order_items (
    order_item_id INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    order_id      INT UNSIGNED  NOT NULL,
    product_id    INT UNSIGNED  DEFAULT NULL,
    product_name  VARCHAR(120)  NOT NULL,
    unit_price    DECIMAL(10,2) NOT NULL,
    quantity      INT UNSIGNED  NOT NULL,
    line_total    DECIMAL(10,2) NOT NULL,
    PRIMARY KEY (order_item_id),
    KEY idx_orderitem_order (order_id),
    CONSTRAINT fk_orderitem_order FOREIGN KEY (order_id)
        REFERENCES orders (order_id) ON DELETE CASCADE,
    CONSTRAINT fk_orderitem_product FOREIGN KEY (product_id)
        REFERENCES products (product_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS contact_messages (
    message_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    name       VARCHAR(80)  NOT NULL,
    email      VARCHAR(190) NOT NULL,
    subject    VARCHAR(120) DEFAULT NULL,
    body       TEXT         NOT NULL,
    is_read    TINYINT(1)   NOT NULL DEFAULT 0,
    created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (message_id),
    KEY idx_message_read (is_read)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE OR REPLACE VIEW v_product_catalogue AS
SELECT
    p.product_id,
    p.slug,
    p.name,
    c.name      AS category,
    p.price,
    p.stock,
    p.tag,
    p.is_sale,
    p.is_new,
    p.image,
    p.alt_text,
    p.description
FROM products p
JOIN categories c ON c.category_id = p.category_id
WHERE p.is_active = 1;

CREATE OR REPLACE VIEW v_cart_lines AS
SELECT
    ci.cart_item_id,
    ca.user_id,
    ca.status,
    ci.product_id,
    p.slug,
    p.name,
    p.image,
    ci.unit_price,
    ci.quantity,
    (ci.unit_price * ci.quantity) AS line_total
FROM cart_items ci
JOIN carts ca   ON ca.cart_id = ci.cart_id
JOIN products p ON p.product_id = ci.product_id;
