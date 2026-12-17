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
        'ok'           => true,
        'theme'        => cookieValue(COOKIE_THEME),
        'lastCategory' => cookieValue(COOKIE_CATEGORY),
        'savedEmail'   => cookieValue(COOKIE_EMAIL),
        'loggedIn'     => currentUser() !== null
    ));
}

requireMethod('POST');
requireCsrf();

$body = readJsonBody();
if ($body === null) {
    sendError('Request body must be valid JSON.', 400);
}


$oneYear = time() + (365 * 24 * 60 * 60);


if (isset($body['theme'])) {
    $theme = strtolower(inputString($body, 'theme'));
    if ($theme !== 'light' && $theme !== 'dark') {
        sendError('Theme must be "light" or "dark".', 422);
    }
    setPrefCookie(COOKIE_THEME, $theme, $oneYear);
    $_COOKIE[COOKIE_THEME] = $theme;
}


if (isset($body['lastCategory'])) {
    $category = inputString($body, 'category');

    if (mb_strlen($category) > 40) {
        sendError('Category name is too long.', 422);
    }
    setPrefCookie(COOKIE_CATEGORY, $category, $oneYear);
    $_COOKIE[COOKIE_CATEGORY] = $category;
}


if (!empty($body['forget'])) {
    foreach (array(COOKIE_THEME, COOKIE_CATEGORY, COOKIE_EMAIL) as $name) {
        expirePrefCookie($name);
        unset($_COOKIE[$name]);
    }
}

sendJson(array(
    'ok'           => true,
    'theme'        => cookieValue(COOKIE_THEME),
    'lastCategory' => cookieValue(COOKIE_CATEGORY),
    'savedEmail'   => cookieValue(COOKIE_EMAIL)
));
