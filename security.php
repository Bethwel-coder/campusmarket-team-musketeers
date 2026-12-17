<?php

ini_set('display_errors', '0');
ini_set('log_errors', '1');
error_reporting(E_ALL);

set_exception_handler(function ($e) {
    error_log('Unhandled exception: ' . $e->getMessage());
    if (!headers_sent()) {
        http_response_code(500);
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
    }
    echo json_encode(array('ok' => false, 'error' => 'Something went wrong on our side. Please try again.'));
});

define('FREE_DELIVERY_THRESHOLD', 6500);
define('DELIVERY_FEE', 150);
define('MAX_LINE_QUANTITY', 100);

function isHttps()
{
    return (!empty($_SERVER['HTTPS']) && strtolower($_SERVER['HTTPS']) !== 'off')
        || (isset($_SERVER['SERVER_PORT']) && (int) $_SERVER['SERVER_PORT'] === 443);
}

function inputString($body, $key)
{
    if (!is_array($body) || !isset($body[$key]) || !is_string($body[$key])) {
        return '';
    }
    return trim($body[$key]);
}

function csrfToken()
{
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function requireCsrf()
{
    $sent = isset($_SERVER['HTTP_X_CSRF_TOKEN']) ? (string) $_SERVER['HTTP_X_CSRF_TOKEN'] : '';
    $real = isset($_SESSION['csrf_token']) ? (string) $_SESSION['csrf_token'] : '';

    if ($real === '' || $sent === '' || !hash_equals($real, $sent)) {
        sendJson(array(
            'ok'    => false,
            'error' => 'Your session has expired. Please try again.',
            'csrf'  => true
        ), 403);
    }
}

function setPrefCookie($name, $value, $expires, $httpOnly = false)
{
    setcookie($name, $value, array(
        'expires'  => $expires,
        'path'     => '/',
        'secure'   => isHttps(),
        'httponly' => $httpOnly,
        'samesite' => 'Lax'
    ));
}

function expirePrefCookie($name)
{
    setPrefCookie($name, '', time() - 3600);
}

function normalizeKenyanPhone($raw)
{
    $digits = preg_replace('/[\s\-()]/', '', (string) $raw);
    if (preg_match('/^(?:\+?254|0)([17][0-9]{8})$/', $digits, $match)) {
        return '+254' . $match[1];
    }
    return null;
}

function syncCartPrices($userId)
{
    dbRun(
        "UPDATE cart_items ci
         JOIN carts ca ON ca.cart_id = ci.cart_id
         JOIN products p ON p.product_id = ci.product_id
         SET ci.unit_price = p.price
         WHERE ca.user_id = :uid AND ca.status = 'open' AND ci.unit_price <> p.price",
        array(':uid' => (int) $userId)
    );
}