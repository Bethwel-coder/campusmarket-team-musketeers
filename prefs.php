<?php

require __DIR__ . '/config.php';

$method = strtoupper($_SERVER['REQUEST_METHOD']);


if ($method === 'GET') {
    enforceIdleTimeout();
}

function cookieValue($name)
{
    return isset($_COOKIE[$name]) ? $_COOKIE[$name] : '';
}

if ($method === 'GET') {
    sendJson(array(
        'ok'          => true,
        'theme'       => cookieValue(COOKIE_THEME),
        'lastCategory' => cookieValue(COOKIE_CATEGORY),
        'savedEmail'  => cookieValue(COOKIE_EMAIL),
        'loggedIn'    => currentUser() !== null
    ));
}

requireMethod('POST');

$body = readJsonBody();
if ($body === null) {
    sendError('Request body must be valid JSON.', 400);
}


$oneYear = time() + (365 * 24 * 60 * 60);


if (isset($body['theme'])) {
    $theme = strtolower(trim((string) $body['theme']));
    if ($theme !== 'light' && $theme !== 'dark') {
        sendError('Theme must be "light" or "dark".', 422);
    }
    setcookie(COOKIE_THEME, $theme, array(
        'expires'  => $oneYear,
        'path'     => '/',
        'httponly' => false, 
        'samesite' => 'Lax'
    ));
}


if (isset($body['category'])) {
    $category = trim((string) $body['category']);
    if (strlen($category) > 40) {
        sendError('Category name is too long.', 422);
    }
    setcookie(COOKIE_CATEGORY, $category, array(
        'expires'  => $oneYear,
        'path'     => '/',
        'httponly' => false,
        'samesite' => 'Lax'
    ));
}


if (!empty($body['forget'])) {
    foreach (array(COOKIE_THEME, COOKIE_CATEGORY, COOKIE_EMAIL) as $name) {
        setcookie($name, '', array('expires' => time() - 3600, 'path' => '/'));
    }
}

sendJson(array(
    'ok'           => true,
    'theme'        => cookieValue(COOKIE_THEME),
    'lastCategory' => cookieValue(COOKIE_CATEGORY),
    'savedEmail'   => cookieValue(COOKIE_EMAIL)
));
