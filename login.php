<?php

require __DIR__ . '/config.php';

$method = strtoupper($_SERVER['REQUEST_METHOD']);


if ($method === 'GET') {
    enforceIdleTimeout();

    $user = currentUser();
    
    
    $rememberedEmail = isset($_COOKIE[COOKIE_EMAIL]) ? $_COOKIE[COOKIE_EMAIL] : '';
    sendJson(array(
        'ok'              => true,
        'loggedIn'        => $user !== null,
        'user'            => $user,
        'rememberedEmail' => $rememberedEmail
    ));
}

requireMethod('POST');

$body = readJsonBody();
if ($body === null) {
    sendError('Request body must be valid JSON.', 400);
}

$email = isset($body['email']) ? trim($body['email']) : '';
$password = isset($body['password']) ? $body['password'] : '';
$remember = !empty($body['remember']);

if ($email === '' || $password === '') {
    sendError('Please fill in both fields.', 422);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    sendError('Enter a valid email like name@example.com.', 422);
}


$match = dbOne(
    'SELECT user_id, full_name, email, password_hash FROM users WHERE email = :email',
    array(':email' => $email)
);

if ($match === null || !password_verify($password, $match['password_hash'])) {
    
    
    sendError('Incorrect email or password.', 401);
}


startUserSession($match);
$_SESSION['last_active'] = time();


if ($remember) {
    setcookie(COOKIE_EMAIL, $email, array(
        'expires'  => time() + REMEMBER_SECONDS,
        'path'     => '/',
        'httponly' => false,   
        'samesite' => 'Lax'
    ));
} else {
    
    setcookie(COOKIE_EMAIL, '', array('expires' => time() - 3600, 'path' => '/'));
}


if ($remember) {
    $userAgent = isset($_SERVER['HTTP_USER_AGENT']) ? $_SERVER['HTTP_USER_AGENT'] : '';
    $token = storeRememberToken((int) $match['user_id'], $userAgent);
    if ($token !== null) {
        setRememberCookie((string) $match['user_id'], $token);
    }
} else {
    clearRememberCookie();
}

sendJson(array(
    'ok'       => true,
    'message'  => 'Login successful! Welcome back, ' . $match['full_name'] . '.',
    'user'     => currentUser(),
    'remember' => $remember
));
