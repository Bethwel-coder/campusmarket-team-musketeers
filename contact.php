<?php

require __DIR__ . '/config.php';

$method = strtoupper($_SERVER['REQUEST_METHOD']);


if ($method === 'GET') {
    requireLogin();
    $user = currentUser();
    $row = dbOne('SELECT is_admin FROM users WHERE user_id = :uid', array(':uid' => (int) $user['id']));
    if (!$row || (int) $row['is_admin'] !== 1) {
        sendError('Only an administrator can read the inbox.', 403);
    }

    $messages = dbAll(
        'SELECT message_id, name, email, subject, body, is_read, created_at
         FROM contact_messages ORDER BY created_at DESC LIMIT 100'
    );
    sendJson(array('ok' => true, 'messages' => $messages));
}


requireMethod('POST');
requireCsrf();

$body = readJsonBody();
if ($body === null) {
    sendError('Request body must be valid JSON.', 400);
}

$name = inputString($body, 'name');
$email = inputString($body, 'email');
$subject = inputString($body, 'subject');
$text = inputString($body, 'body');

if (mb_strlen($name) > 80) {
    sendError('Name is too long (80 characters max).', 422);
}
if (mb_strlen($email) > 190 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    sendError('Email is too long (190 characters max) or invalid.', 422);
}
if (mb_strlen($subject) > 120) {
    sendError('Subject is too long (120 characters max).', 422);
}
if (mb_strlen($text) > 2000) {
    sendError('Message is too long (2000 characters max).', 422);
}

try {
    dbRun(
        'INSERT INTO contact_messages (name, email, subject, body) VALUES (:name, :email, :subject, :body)',
        array(
            ':name'    => $name,
            ':email'   => $email,
            ':subject' => ($subject === '' ? null : $subject),
            ':body'    => $text
        )
    );
} catch (PDOException $e) {
    error_log('contact failed: ' . $e->getMessage());
    sendError('We could not save your message. Please try again.', 500);
}

sendJson(array(
    'ok'      => true,
    'message' => 'Thanks ' . $name . ', your message has been saved. We reply within one working day.'
), 201);
