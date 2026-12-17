<?php

require __DIR__ . '/config.php';

requireMethod('GET');
requireLogin();
requireCsrf();

$user = currentUser();
$userId = (int) $user['id'];


if (isset($_GET['code']) && $_GET['code'] !== '') {
    $code = is_string($_GET['code']) ? strtoupper(trim($_GET['code'])) : '';
    if (!preg_match('/^[A-Z0-9]{8}$/', $code)) {
        sendError('Invalid order code.', 422);
    }

    $order = dbOne(
        'SELECT order_id, order_code, subtotal, delivery_fee, total, status,
                delivery_name,delivery_phone, delivery_address, payment_method,
                payment_phone, payment_reference, placed_at
         FROM orders
         WHERE order_code = :code AND user_id = :uid',
        array(':code' => $code, ':uid' => $userId)
    );

    if ($order === null) {
        sendError('Order not found.', 404);
    }

    $items = dbAll(
        'SELECT product_id, product_name, unit_price, quantity, line_total
         FROM order_items WHERE order_id = :oid ORDER BY order_item_id',
        array(':oid' => (int) $order['order_id'])
    );
    $order['subtotal'] = (float) $order['subtotal'];
    $order['delivery_fee'] = (float) $order['delivery_fee'];
    $order['total'] = (float) $order['total'];
     $order['placed_at'] = isoTime($order['placed_at']);
     foreach ($items as $i => $line) {
         $items[$i]['unit_price'] = (float) $line['unit_price'];
         $items[$i]['line_total'] = (float) $line['line_total'];
        $items[$i]['quantity'] = (int) $line['quantity'];
     }

    $order['placed_at'] = isoTime($order['placed_at']);
    foreach ($items as $i => $line) {
        $items[$i]['unit_price'] = (float) $line['unit_price'];
        $items[$i]['line_total'] = (float) $line['line_total'];
    }

    sendJson(array('ok' => true, 'order' => $order, 'items' => $items));
}


$orders = dbAll(
    'SELECT o.order_id, o.order_code, o.total, o.status, o.placed_at,
            (SELECT COALESCE(SUM(quantity), 0) FROM order_items i WHERE i.order_id = o.order_id) AS item_count
     FROM orders o
     WHERE o.user_id = :uid
     ORDER BY o.placed_at DESC, o.order_id DESC LIMIT 100',
    array(':uid' => $userId)
);


foreach ($orders as $i => $o) {
    $orders[$i]['total'] = (float) $o['total'];
    $orders[$i]['item_count'] = (int) $o['item_count'];
    $orders[$i]['placed_at'] = isoTime($o['placed_at']);
}

sendJson(array('ok' => true, 'orders' => $orders));
