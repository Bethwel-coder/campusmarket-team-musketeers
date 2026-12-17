<?php

require __DIR__ . '/config.php';

class CheckoutException extends Exception{
    private $status;

    public function __construct($message, $status)
    {
        parent::__construct($message);
        $this->status = $status;
    }

    public function getStatus()
    {
        return $this->status;
    }
}

requireMethod('POST');
requireCsrf();
requireLogin();

$user = currentUser();
$userId = (int) $user['id'];

$body = readJsonBody();
if ($body === null) {
    sendError('Request body must be valid JSON.', 400);
}

$name = inputString($body, 'name');
$address = inputString($body, 'address');
$payment = strtolower(inputString($body, 'payment'));
if ($payment === '') {
    $payment = 'mpesa';
}

$phone = inputString($body, 'phone');
if ($name === '' || $phone === '' || $address === '') {
    sendError('Name, phone and delivery address are all required.', 422);
}
if (mb_strlen($name) < 2 || mb_strlen($name) > 80) {
    sendError('Enter your full name (2 to 80 characters).', 422);
}

$phone = normalizeKenyanPhone(inputString($body, 'phone'));
if ($phone === null) {
    sendError('Enter a valid Kenyan phone number like 0712 345 678 or +254 712 345 678.', 422);
}

if (mb_strlen($address) < 5 || mb_strlen($address) > 255) {
    sendError('Delivery address must be 5 to 255 characters.', 422);
 }

$allowedPayments = array('mpesa', 'card', 'cash');
if (!in_array($payment, $allowedPayments, true)) {
    sendError('Unknown payment method.', 422);
}

$paymentPhone = null;
$paymentReference = null;

if ($payment === 'mpesa') {
    $mpesaRaw = inputString($body, 'mpesaPhone');
    $paymentPhone = normalizeKenyanPhone($mpesaRaw === '' ? inputString($body, 'phone') : $mpesaRaw);
    if ($paymentPhone === null) {
        sendError('Enter a valid M-Pesa number like 0712 345 678.', 422);
    }

    $mpesaCode = strtoupper(inputString($body, 'mpesaCode'));
    if ($mpesaCode !== '') {
        if (!preg_match('/^[A-Z0-9]{10}$/', $mpesaCode)) {
            sendError('An M-Pesa confirmation code has 10 letters and numbers, like QGH7ABC123.', 422);
        }
        $paymentReference = $mpesaCode;
    }
}

$pdo = db();

$orderId = 0;
$orderCode = '';
$subtotal = 0.0;
$deliveryFee = 0.0;
$total = 0.0;
$itemCount = 0;

try {
    $pdo->beginTransaction();

    $lines = dbAll(
        "SELECT ca.cart_id, ci.product_id, ci.quantity, p.name AS product_name,
                p.price, p.stock, p.is_active
         FROM cart_items ci
         JOIN carts ca ON ca.cart_id = ci.cart_id
         JOIN products p ON p.product_id = ci.product_id
         WHERE ca.user_id = :uid AND ca.status = 'open'
         ORDER BY ci.product_id
         FOR UPDATE",
        array(':uid' => $userId)
    );

    if (count($lines) === 0) {
        throw new CheckoutException('Your cart is empty.', 400);
    }

    foreach ($lines as $line) {
        $wanted = (int) $line['quantity'];
        if ((int) $line['is_active'] !== 1) {
            throw new CheckoutException($line['product_name'] . ' is no longer available. Remove it from your cart.', 409);
        }
        if ($wanted > (int) $line['stock']) {
            throw new CheckoutException(
                'Only ' . (int) $line['stock'] . ' left in stock for ' . $line['product_name'] . '. Update your cart.',
                409
            );
        }
        $subtotal += (float) $line['price'] * $wanted;
        $itemCount += $wanted;
    }

    $subtotal = money($subtotal);
    $deliveryFee = $subtotal >= FREE_DELIVERY_THRESHOLD ? 0.00 : (float) DELIVERY_FEE;
    $total = money($subtotal + $deliveryFee);

    for ($attempt = 0; $attempt < 5; $attempt++) {
        $candidate = 'CM-' . date('Y') . '-' . str_pad((string) random_int(1, 99999), 5, '0', STR_PAD_LEFT);
        $taken = dbOne('SELECT order_id FROM orders WHERE order_code = :code', array(':code' => $candidate));
        if ($taken === null) {
            $orderCode = $candidate;
            break;
        }
    }
    if ($orderCode === '') {
        throw new RuntimeException('Could not generate an order number.');
    }

    dbRun(
        "INSERT INTO orders
            (order_code, user_id, subtotal, delivery_fee, total, status,
             delivery_name, delivery_phone, delivery_address, payment_method, payment_phone, payment_reference)
         VALUES
            (:code, :uid, :subtotal, :fee, :total, 'pending',
             :name, :phone, :address, :payment, :payment_phone, :payment_reference)",
        array(
            ':code'     => $orderCode,
            ':uid'      => $userId,
            ':subtotal' => $subtotal,
            ':fee'      => $deliveryFee,
            ':total'    => $total,
            ':name'     => $name,
            ':phone'    => $phone,
            ':address'  => $address,
            ':payment'  => $payment,
            ':payment_phone'     => $paymentPhone,
            ':payment_reference' => $paymentReference
        )
    );
    $orderId = (int) $pdo->lastInsertId();

    
    foreach ($lines as $line) {
        $qty = (int) $line['quantity'];
        $unit = (float) $line['price'];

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
            'UPDATE products SET stock = stock - :take WHERE product_id = :pid AND stock >= :need',
            array(':take' => $qty, ':pid' => (int)$line['product_id'], ':need' => $qty)
        );
        if ($updated === 0) {
            throw new CheckoutException('Stock for ' . $line['product_name'] . ' just ran out. Update your cart.', 409);
        }
    }

    
    dbRun(
        "UPDATE carts SET status = 'converted' WHERE cart_id = :cid",
        array(':cid' => (int) $lines[0]['cart_id'])
    );

    $pdo->commit();
} catch (CheckoutException $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
     sendError($e->getMessage(), $e->getStatus());
} catch (Throwable $e) {
    $pdo->rollBack();
    
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('checkout failed: ' . $e->getMessage());
}
$message = 'Order placed! Your order number is ' . $orderCode . '.';
if ($payment === 'mpesa') {
    $message .= ' Use it as your M-Pesa account reference.';
} elseif ($payment === 'cash') {
    $message .= ' Pay the delivery driver in cash.';
}


sendJson(array(
    'ok'        => true,
    'message'   => $message,
    'order'     => array(
        'id'           => $orderId,
        'code'         => $orderCode,
        'subtotal'     => $subtotal,
        'deliveryFee'  => $deliveryFee,
        'total'        => $total,
        'status'       => 'pending',
        'paymentMethod' => $payment,
        'itemCount'    => $itemCount,
        'placedAt'     => date('c')
    )
), 201);
