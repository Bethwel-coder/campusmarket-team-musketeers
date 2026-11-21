<?php

require __DIR__ . '/config.php';

requireMethod('POST');

$body = readJsonBody();
if ($body === null) {
    sendError('Request body must be valid JSON.', 400);
}

$fullName = isset($body['fullName']) ? trim($body['fullName']) : '';
$email = isset($body['email']) ? trim($body['email']) : '';
$password = isset($body['password']) ? $body['password'] : '';
$confirm = isset($body['confirmPassword']) ? $body['confirmPassword'] : '';


if ($fullName === '') {
    sendError('Full name is required.', 422);
}
if (strlen($fullName) > 80) {
    sendError('Full name must be 80 characters or fewer.', 422);
}
if ($email === '') {
    sendError('Email address is required.', 422);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    sendError('Enter a valid email like name@example.com.', 422);
}
if (strlen($password) < 6) {
    sendError('Password must be at least 6 characters long.', 422);
}
if ($password !== $confirm) {
    sendError('The two passwords do not match.', 422);
}


$existing = dbOne('SELECT user_id FROM users WHERE email = :email', array(':email' => $email));
if ($existing) {
    sendError('An account with that email already exists.', 409);
}


try {
    dbRun(
        'INSERT INTO users (full_name, email, password_hash) VALUES (:name, :email, :hash)',
        array(
            ':name'  => $fullName,
            ':email' => $email,
            
            ':hash'  => password_hash($password, PASSWORD_DEFAULT)
        )
    );
} catch (PDOException $e) {
    
    
    if ((string) $e->getCode() === '23000') {
        sendError('An account with that email already exists.', 409);
    }
    sendError('Could not save your account. Please try again.', 500);
}

$newUser = dbOne(
    'SELECT user_id, full_name, email FROM users WHERE user_id = :id',
    array(':id' => dbLastId())
);


startUserSession($newUser);
$_SESSION['last_active'] = time();

sendJson(array(
    'ok'      => true,
    'message' => 'Welcome to CampusMarket, ' . $fullName . '! Your account has been created.',
    'user'    => currentUser()
), 201);
