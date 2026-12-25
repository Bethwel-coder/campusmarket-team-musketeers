<?php

require __DIR__ . '/config.php';

requireMethod('POST');
requireLogin();

$user = currentUser();
$userId = (int) $user['id'];

$body = readJsonBody();
if ($body === null) {
    sendError('Request body must be valid JSON.', 400);
}

$name = isset($body['name']) ? trim((string) $body['name']) : '';
$phone = isset($body['phone']) ? trim((string) $body['phone']) : '';
$address = isset($body['address']) ? trim((string) $body['address']) : '';
$payment = isset($body['payment']) ? trim((string) $body['payment']) : 'mpesa';
$mpesaPhone = isset($body['mpesaPhone']) ? trim((string) $body['mpesaPhone']) : '';
$mpesaCode = isset($body['mpesaCode']) ? strtoupper(trim((string) $body['mpesaCode'])) : '';

if ($name === '' || $phone === '' || $address === '') {
    sendError('Name, phone and delivery address are all required.', 422);
}
if (!preg_match('/^[0-9+()\-\s]{7,20}$/', $phone)) {
    sendError('Enter a valid phone number.', 422);
}
if (strlen($address) > 255) {
    sendError('Delivery address is too long (255 characters max).', 422);
}

$allowedPayments = array('mpesa', 'card', 'cash');
if (!in_array($payment, $allowedPayments, true)) {
    sendError('Unknown payment method.', 422);
}

$paymentReference = null;
if ($payment === 'mpesa') {
    if ($mpesaPhone !== '' && !preg_match('/^(?:\+?254|0)[17][0-9]{8}$/', preg_replace('/[\s\-()]/', '', $mpesaPhone))) {
        sendError('Enter a valid M-Pesa phone number.', 422);
    }
    if ($mpesaCode !== '') {
        if (!preg_match('/^[A-Z0-9]{10}$/', $mpesaCode)) {
            sendError('M-Pesa confirmation code must be 10 letters and numbers.', 422);
        }
        $paymentReference = $mpesaCode;
    }
}

$pdo = db();

$lines = dbAll(
    "SELECT ci.product_id, ci.quantity, ci.unit_price, p.name AS product_name, p.stock
     FROM cart_items ci
     JOIN carts ca ON ca.cart_id = ci.cart_id
     JOIN products p ON p.product_id = ci.product_id
     WHERE ca.user_id = :uid AND ca.status = 'open'",
    array(':uid' => $userId)
);

if (count($lines) === 0) {
    sendError('Your cart is empty.', 400);
}

$subtotal = 0.0;
foreach ($lines as $line) {
    if ((int) $line['quantity'] > (int) $line['stock']) {
        sendError('There is not enough stock for ' . $line['product_name'] . '.', 409);
    }
    $subtotal += (float) $line['unit_price'] * (int) $line['quantity'];
}
$subtotal = money($subtotal);

$deliveryFee = $subtotal >= 6500 ? 0.00 : 150.00;
$total = money($subtotal + $deliveryFee);

$orderCode = 'CM-' . date('Y') . '-' . str_pad((string) random_int(1, 99999), 5, '0', STR_PAD_LEFT);

try {
    $pdo->beginTransaction();

    dbRun(
        "INSERT INTO orders
            (order_code, user_id, subtotal, delivery_fee, total, status,
             delivery_name, delivery_phone, delivery_address, payment_method, payment_reference)
         VALUES
            (:code, :uid, :subtotal, :fee, :total, 'pending',
             :name, :phone, :address, :payment, :reference)",
        array(
            ':code'      => $orderCode,
            ':uid'       => $userId,
            ':subtotal'  => $subtotal,
            ':fee'       => $deliveryFee,
            ':total'     => $total,
            ':name'      => $name,
            ':phone'     => $phone,
            ':address'   => $address,
            ':payment'   => $payment,
            ':reference' => $paymentReference
        )
    );
    $orderId = (int) $pdo->lastInsertId();

    foreach ($lines as $line) {
        $qty = (int) $line['quantity'];
        $unit = (float) $line['unit_price'];

        dbRun(
            'INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity, line_total)
             VALUES (:oid, :pid, :pname, :price, :qty, :line)',
            array(
                ':oid'   => $orderId,
                ':pid'   => (int) $line['product_id'],
                ':pname' => $line['product_name'],
                ':price' => $unit,
                ':qty'   => $qty,
                ':line'  => money($unit * $qty)
            )
        );

        $updated = dbRun(
            'UPDATE products SET stock = stock - :qty WHERE product_id = :pid AND stock >= :qty',
            array(':qty' => $qty, ':pid' => (int) $line['product_id'])
        );
        if ($updated === 0) {
            throw new RuntimeException('Out of stock for ' . $line['product_name']);
        }
    }

    dbRun(
        "UPDATE carts SET status = 'converted' WHERE user_id = :uid AND status = 'open'",
        array(':uid' => $userId)
    );

    $pdo->commit();
} catch (Throwable $e) {
    $pdo->rollBack();
    if ($e instanceof RuntimeException && strpos($e->getMessage(), 'Out of stock') === 0) {
        sendError($e->getMessage() . ' - your cart was not charged.', 409);
    }
    error_log('checkout failed: ' . $e->getMessage());
    sendError('We could not place your order. Nothing was charged - please try again.', 500);
}

sendJson(array(
    'ok'        => true,
    'message'   => 'Order placed! Your order number is ' . $orderCode . '.',
    'order'     => array(
        'id'               => $orderId,
        'code'             => $orderCode,
        'subtotal'         => $subtotal,
        'deliveryFee'      => $deliveryFee,
        'total'            => $total,
        'status'           => 'pending',
        'paymentReference' => $paymentReference,
        'itemCount'        => array_sum(array_map(function ($l) { return (int) $l['quantity']; }, $lines)),
        'placedAt'         => date('c')
    )
), 201);
