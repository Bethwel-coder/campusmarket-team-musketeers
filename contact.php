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

$body = readJsonBody();
if ($body === null) {
    sendError('Request body must be valid JSON.', 400);
}

$name = isset($body['name']) ? trim((string) $body['name']) : '';
$email = isset($body['email']) ? trim((string) $body['email']) : '';
$subject = isset($body['subject']) ? trim((string) $body['subject']) : '';
$text = isset($body['body']) ? trim((string) $body['body']) : '';

if ($name === '' || $text === '') {
    sendError('Please include your name and a message.', 422);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    sendError('Enter a valid email so we can reply.', 422);
}
if (mb_strlen($text) > 2000) {
    sendError('Message is too long (2000 characters max).', 422);
}

dbRun(
    'INSERT INTO contact_messages (name, email, subject, body) VALUES (:name, :email, :subject, :body)',
    array(
        ':name'    => $name,
        ':email'   => $email,
        ':subject' => ($subject === '' ? null : $subject),
        ':body'    => $text
    )
);

sendJson(array(
    'ok'      => true,
    'message' => 'Thanks ' . $name . ', your message has been saved. We reply within one working day.'
), 201);
