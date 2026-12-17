<?php

require __DIR__ . '/config.php';

requireMethod('GET');

enforceIdleTimeout();

$user = currentUser();

sendJson(array(
    'ok'          => true,
    'loggedIn'    => $user !== null,
    'user'        => $user,
    
    'rememberedEmail' => isset($_COOKIE[COOKIE_EMAIL]) ? $_COOKIE[COOKIE_EMAIL] : '',
    'idleTimeout' => 1800,
    'csrfToken'   => csrfToken()
));
