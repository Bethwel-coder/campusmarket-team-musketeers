<?php

require __DIR__ . '/config.php';


enforceIdleTimeout();

$user = currentUser();
$userId = $user ? (int) $user['id'] : null;


if (strtoupper($_SERVER['REQUEST_METHOD']) === 'GET') {
    if ($userId !== null) {
        syncCartPrices($userId);
    }
    sendJson(loadUserCart($userId));
}


requireMethod('POST');
requireCsrf();

$body = readJsonBody();
if ($body === null) {
    sendError('Request body must be valid JSON.', 400);
}

$action = inputString($body, 'action', '');
$slug = inputString($body, 'id', '');
$qty = isset($body['qty']) && is_numeric($body['qty']) ? (int) $body['qty'] : 1;

if ($userId === null) {
       
    sendJson(array(
        'ok'      => true,
        'guest'   => true,
        'items'   => array(),
        'count'   => 0,
        'total'   => 0,
        'message' => 'Log in to save this cart to your account.'
    ));
}

if ($qty > MAX_LINE_QUANTITY) {
    sendError('Quantity cannot exceed ' . MAX_LINE_QUANTITY . 'of one item.', 422);
}

syncCartPrices($userId);

switch ($action) {
    case 'add':
        if ($slug === '') {
            sendError('A product id is required to add an item.', 400);
        }
        if ($qty < 1) {
            sendError('Quantity must be 1 or more.', 400);
        }

        
        $product = findProductRowBySlug($slug);
        if ($product === null) {
            sendError('That product could not be found.', 404);
        }
        if ((int) $product['stock'] < 1) {
            sendError($product['name'] . ' is out of stock.', 409);
        }

        addCartLine(getOrCreateOpenCart($userId), $product, $qty);
        break;

    case 'update':
        $product = findProductRowBySlug($slug);
        if ($product === null) {
            sendError('Unknown product id: ' . $slug, 404);
        }
        $cartId = getOrCreateOpenCart($userId);

        if ($qty < 1) {
            dbRun('DELETE FROM cart_items WHERE cart_id = :cid AND product_id = :pid',
                array(':cid' => $cartId, ':pid' => (int) $product['product_id']));
            break;
        }
        if ($qty > (int) $product['stock']) {
            sendError('Only ' . (int) $product['stock'] . ' left in stock for ' . $product['name'] . '.', 409);
        }

        $changed = dbRun(
            'UPDATE cart_items SET quantity = :qty WHERE cart_id = :cid AND product_id = :pid',
            array(':qty' => $qty, ':cid' => $cartId, ':pid' => (int) $product['product_id'])
        );
        if ($changed === 0) {
            $exists = dbOne(
                'SELECT cart_item_id FROM cart_items WHERE cart_id = :cid AND product_id = :pid',
                array(':cid' => $cartId, ':pid' => (int) $product['product_id'])
            );
            if ($exists === null) {
                sendError('That item is not in the cart.', 404);
            }
         }
         break;

    case 'remove':
        $product = findProductRowBySlug($slug);
        if ($product !== null) {
            dbRun('DELETE FROM cart_items WHERE cart_id = :cid AND product_id = :pid',
                array(':cid' => getOrCreateOpenCart($userId), ':pid' => (int) $product['product_id']));
        }
        break;

    case 'clear':
        dbRun('DELETE FROM cart_items WHERE cart_id = :cid',
            array(':cid' => getOrCreateOpenCart($userId)));
        break;

    case 'merge':
        $incoming = isset($body['items']) && is_array($body['items']) ? array_slice($body['items'], 0, 50) : array();
        $cartId = getOrCreateOpenCart($userId);

        foreach ($incoming as $line) {
            if (!is_array($line) || !isset($line['id']) || !is_string($line['id'])) {
                continue;
            }
            $product = findProductRowBySlug(trim($line['id']));
            if ($product === null || (int) $product['stock'] < 1) {
                continue;
            }
            $addQty = isset($line['qty']) && is_numeric($line['qty']) ? (int) $line['qty'] : 1;
            if ($addQty < 1) {
                continue;
            }
            addCartLine($cartId, $product, min($addQty, MAX_LINE_QUANTITY));
        }
        break;

    default:
        sendError('Unknown action. Use add, update, remove, clear or merge.', 400);
}

sendJson(loadUserCart($userId));
