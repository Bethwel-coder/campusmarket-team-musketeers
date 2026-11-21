<?php

require __DIR__ . '/config.php';

requireMethod('POST');

endUserSession();

sendJson(array('ok' => true, 'message' => 'You have been logged out.'));
