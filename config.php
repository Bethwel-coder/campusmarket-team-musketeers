<?php





require_once __DIR__ . '/db.php';
require_once dirname(__DIR__) . '/database/session_handler.php';









if (session_status() === PHP_SESSION_NONE) {
    
    
    
    
    
    $isHttps = (!empty($_SERVER['HTTPS']) && strtolower($_SERVER['HTTPS']) !== 'off')
        || (isset($_SERVER['SERVER_PORT']) && (int) $_SERVER['SERVER_PORT'] === 443);

    session_set_cookie_params(array(
        'lifetime' => 0,          
        'path'     => '/',
        'domain'   => '',
        'secure'   => $isHttps,
        'httponly' => true,
        'samesite' => 'Lax'
    ));

    
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');

    
    try {
        $handler = new CampusMarketSessionHandler(db(), 1800);
        session_set_save_handler($handler, true);
    } catch (Throwable $e) {
        
        
    }

    session_start();
}


define('REMEMBER_SECONDS', 30 * 24 * 60 * 60);


function startUserSession($user)
{
    session_regenerate_id(true);
    $_SESSION['user'] = array(
        'id'       => isset($user['user_id']) ? (string) $user['user_id'] : $user['id'],
        'fullName' => isset($user['full_name']) ? $user['full_name'] : $user['fullName'],
        'email'    => $user['email']
    );
    $_SESSION['login_at'] = time();
}


function setRememberCookie($userId, $token)
{
    setcookie('cm_remember', $userId . ':' . $token, array(
        'expires'  => time() + REMEMBER_SECONDS,
        'path'     => '/',
        'secure'   => (!empty($_SERVER['HTTPS']) && strtolower($_SERVER['HTTPS']) !== 'off'),
        'httponly' => true,
        'samesite' => 'Lax'
    ));
}

function clearRememberCookie()
{
    setcookie('cm_remember', '', array(
        'expires'  => time() - 3600,
        'path'     => '/',
        'httponly' => true,
        'samesite' => 'Lax'
    ));
}


function storeRememberToken($userId, $userAgent = '')
{
    try {
        $token = bin2hex(random_bytes(32));
        $hash = hash('sha256', $token);

        
        dbRun('DELETE FROM remember_tokens WHERE expires_at < NOW()');

        dbRun(
            'INSERT INTO remember_tokens (user_id, token_hash, user_agent, expires_at)
             VALUES (:uid, :hash, :ua, DATE_ADD(NOW(), INTERVAL :life SECOND))',
            array(
                ':uid'  => (int) $userId,
                ':hash' => $hash,
                ':ua'   => substr((string) $userAgent, 0, 255),
                ':life' => REMEMBER_SECONDS
            )
        );
        return $token;
    } catch (Throwable $e) {
        return null;
    }
}


function restoreRememberedUser()
{
    if (!empty($_SESSION['user']) || empty($_COOKIE['cm_remember'])) {
        return;
    }

    $parts = explode(':', $_COOKIE['cm_remember'], 2);
    if (count($parts) !== 2) {
        clearRememberCookie();
        return;
    }
    $userId = (int) $parts[0];
    $token = $parts[1];

    try {
        
        $rows = dbAll(
            'SELECT rt.token_id, rt.token_hash, u.user_id, u.full_name, u.email
             FROM remember_tokens rt
             JOIN users u ON u.user_id = rt.user_id
             WHERE rt.user_id = :uid AND rt.expires_at > NOW()',
            array(':uid' => $userId)
        );

        $wantedHash = hash('sha256', $token);
        $match = null;
        foreach ($rows as $row) {
            
            if (hash_equals($row['token_hash'], $wantedHash)) {
                $match = $row;
                break;
            }
        }

        if ($match === null) {
            clearRememberCookie();
            return;
        }

        startUserSession($match);
        $_SESSION['last_active'] = time();
    } catch (Throwable $e) {
        
    }
}


function endUserSession()
{
    
    if (!empty($_COOKIE['cm_remember'])) {
        $parts = explode(':', $_COOKIE['cm_remember'], 2);
        if (count($parts) === 2) {
            try {
                dbRun('DELETE FROM remember_tokens WHERE token_hash = :hash',
                    array(':hash' => hash('sha256', $parts[1])));
            } catch (Throwable $e) {
                
            }
        }
    }

    $_SESSION = array();

    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', array(
            'expires'  => time() - 42000,
            'path'     => $params['path'],
            'domain'   => $params['domain'],
            'secure'   => $params['secure'],
            'httponly' => $params['httponly'],
            'samesite' => 'Lax'
        ));
    }

    session_destroy();
    clearRememberCookie();
}




define('DATA_DIR', dirname(__DIR__) . DIRECTORY_SEPARATOR . 'data');
define('PRODUCTS_FILE', DATA_DIR . DIRECTORY_SEPARATOR . 'products.json');
define('USERS_FILE', DATA_DIR . DIRECTORY_SEPARATOR . 'users.json');






function sendJson($data, $statusCode = 200)
{
    http_response_code($statusCode);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}


function sendError($message, $statusCode = 400)
{
    sendJson(array('ok' => false, 'error' => $message), $statusCode);
}


function requireMethod($allowed)
{
    $method = isset($_SERVER['REQUEST_METHOD']) ? strtoupper($_SERVER['REQUEST_METHOD']) : 'GET';
    if ($method !== strtoupper($allowed)) {
        header('Allow: ' . $allowed);
        sendError('Method not allowed. Use ' . $allowed . '.', 405);
    }
}


function readJsonBody()
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return array();
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : null;
}


function readJsonFile($path)
{
    if (!is_file($path)) {
        return null;
    }
    $raw = file_get_contents($path);
    if ($raw === false) {
        return null;
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : null;
}


function money($value)
{
    return round((float) $value, 2);
}


function isoTime($value)
{
    if ($value === null || $value === '') {
        return null;
    }
    $stamp = strtotime((string) $value);
    return $stamp === false ? (string) $value : date('c', $stamp);
}


function currentUser()
{
    if (empty($_SESSION['user'])) {
        return null;
    }
    return $_SESSION['user'];
}


function requireLogin()
{
    if (currentUser() === null) {
        sendError('You must be logged in to do that. Please log in first.', 401);
    }
}


function enforceIdleTimeout($seconds = 1800)
{
    if (!empty($_SESSION['user']) && !empty($_SESSION['last_active'])) {
        if (time() - (int) $_SESSION['last_active'] > $seconds) {
            endUserSession();
            return;
        }
    }
    $_SESSION['last_active'] = time();
}







define('COOKIE_EMAIL', 'cm_email');
define('COOKIE_THEME', 'cm_theme');
define('COOKIE_CATEGORY', 'cm_last_category');






function productToJson($row)
{
    $out = array(
        'id'          => $row['slug'],
        'name'        => $row['name'],
        'category'    => $row['category'],
        'price'       => (float) $row['price'],
        'stock'       => (int) $row['stock'],
        'image'       => $row['image'],
        'alt'         => $row['alt_text'],
        'description' => $row['description']
    );

    
    
    if (!empty($row['tag'])) {
        $out['tag'] = $row['tag'];
    }
    if (!empty($row['is_sale'])) {
        $out['sale'] = true;
    }
    if (!empty($row['is_new'])) {
        $out['newArrival'] = true;
    }

    
    $order = array('id', 'name', 'category', 'price', 'stock', 'tag', 'newArrival', 'sale', 'image', 'alt', 'description');
    $sorted = array();
    foreach ($order as $key) {
        if (array_key_exists($key, $out)) {
            $sorted[$key] = $out[$key];
        }
    }
    return $sorted;
}


function fetchProducts($search = '', $category = '')
{
    $sql = 'SELECT * FROM v_product_catalogue WHERE 1 = 1';
    $params = array();

    if ($search !== '') {
        
        $sql .= ' AND (name LIKE :term OR description LIKE :term)';
        $params[':term'] = '%' . $search . '%';
    }

    if ($category !== '' && $category !== 'all') {
        if ($category === 'Sale') {
            $sql .= ' AND is_sale = 1';
        } elseif ($category === 'New Arrivals') {
            $sql .= ' AND is_new = 1';
        } else {
            $sql .= ' AND category = :category';
            $params[':category'] = $category;
        }
    }

    $sql .= ' ORDER BY product_id ASC';

    $rows = dbAll($sql, $params);
    $list = array();
    foreach ($rows as $row) {
        $list[] = productToJson($row);
    }
    return $list;
}


function findProductBySlug($slug)
{
    $row = dbOne('SELECT * FROM v_product_catalogue WHERE slug = :slug', array(':slug' => $slug));
    return $row ? productToJson($row) : null;
}


function findProductRowBySlug($slug)
{
    return dbOne('SELECT * FROM v_product_catalogue WHERE slug = :slug', array(':slug' => $slug));
}


function getOrCreateOpenCart($userId)
{
    $row = dbOne(
        "SELECT cart_id FROM carts WHERE user_id = :uid AND status = 'open' LIMIT 1",
        array(':uid' => (int) $userId)
    );
    if ($row) {
        return (int) $row['cart_id'];
    }

    dbRun("INSERT INTO carts (user_id, status) VALUES (:uid, 'open')", array(':uid' => (int) $userId));
    return dbLastId();
}


function loadUserCart($userId)
{
    if ($userId === null) {
        return array('ok' => true, 'items' => array(), 'count' => 0, 'total' => 0);
    }

    $rows = dbAll(
        "SELECT slug, name, image, unit_price, quantity, line_total
         FROM v_cart_lines
         WHERE user_id = :uid AND status = 'open'
         ORDER BY cart_item_id ASC",
        array(':uid' => (int) $userId)
    );

    $items = array();
    $count = 0;
    $total = 0.0;
    foreach ($rows as $r) {
        $qty = (int) $r['quantity'];
        $line = money($r['line_total']);
        $items[] = array(
            'id'    => $r['slug'],
            'name'  => $r['name'],
            'price' => (float) $r['unit_price'],
            'qty'   => $qty,
            'line'  => $line,
            'image' => $r['image']
        );
        $count += $qty;
        $total += $line;
    }

    return array(
        'ok'    => true,
        'items' => $items,
        'count' => $count,
        'total' => money($total)
    );
}


function addCartLine($cartId, $productRow, $qty)
{
    $productId = (int) $productRow['product_id'];
    $stock = (int) $productRow['stock'];

    $existing = dbOne(
        'SELECT quantity FROM cart_items WHERE cart_id = :cid AND product_id = :pid',
        array(':cid' => (int) $cartId, ':pid' => $productId)
    );

    $newQty = ($existing ? (int) $existing['quantity'] : 0) + (int) $qty;
    if ($newQty < 1) {
        return 0;
    }

    
    $newQty = min($newQty, $stock);

    if ($existing) {
        dbRun(
            'UPDATE cart_items SET quantity = :qty WHERE cart_id = :cid AND product_id = :pid',
            array(':qty' => $newQty, ':cid' => (int) $cartId, ':pid' => $productId)
        );
    } else {
        dbRun(
            'INSERT INTO cart_items (cart_id, product_id, quantity, unit_price)
             VALUES (:cid, :pid, :qty, :price)',
            array(
                ':cid'   => (int) $cartId,
                ':pid'   => $productId,
                ':qty'   => $newQty,
                ':price' => (float) $productRow['price']
            )
        );
    }
    return $newQty;
}


restoreRememberedUser();
