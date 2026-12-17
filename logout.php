<?php

require __DIR__ . '/config.php';

requireMethod('POST');
requireCsrf();

endUserSession();

sendJson(array('ok' => true, 'message' => 'You have been logged out.', 'csrfToken' => csrfToken()));
