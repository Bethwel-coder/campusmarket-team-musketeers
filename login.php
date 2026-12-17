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
        'rememberedEmail' => $rememberedEmail,
        'csrfToken'       => csrfToken()
    ));
}

requireMethod('POST');
requireCsrf();

$body = readJsonBody();
if ($body === null) {
    sendError('Request body must be valid JSON.', 400);
}

$email = inputString($body,'email');
$password = isset($body['password']) && is_string($body['password']) ? $body['password'] : '';

$remember = !empty($body['remember']);

if ($email === '' || $password === '') {
    sendError('Please fill in both fields.', 422);
}
if (strlen($email) > 190 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    sendError('Enter a valid email like name@example.com.', 422);
}
if (mb_strlen($password) > 72) {
    sendError('Incorrect email or password.', 401);
}


$match = dbOne(
    'SELECT user_id, full_name, email, password_hash FROM users WHERE email = :email',
    array(':email' => $email)
);

$dummyHash = '$2y$10$tTrQ/T4fIdnL6k82ZqvYkOr9xffVtOZa/mxdJCeLV0dNFwEnt5eya';
$hashToCheck = $match === null ? $dummyHash : $match['password_hash'];
$passwordOk = password_verify($password, $hashToCheck);

if ($match === null || !$passwordOk) {
    sendError('Incorrect email or password.', 401);
}


startUserSession($match);
$_SESSION['last_active'] = time();


if ($remember) {
    setPrefCookie(COOKIE_EMAIL, $email, time() + REMEMBER_SECONDS);
} else {
    
expirePrefCookie(COOKIE_EMAIL);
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
    'remember' => $remember,
    'csrfToken' => csrfToken()
));
