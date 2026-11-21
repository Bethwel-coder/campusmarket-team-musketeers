<?php

require __DIR__ . '/config.php';


enforceIdleTimeout();

$user = currentUser();
$userId = $user ? (int) $user['id'] : null;


if (strtoupper($_SERVER['REQUEST_METHOD']) === 'GET') {
    sendJson(loadUserCart($userId));
}


requireMethod('POST');

$body = readJsonBody();
if ($body === null) {
    sendError('Request body must be valid JSON.', 400);
}

$action = isset($body['action']) ? $body['action'] : '';
$slug = isset($body['id']) ? trim((string) $body['id']) : '';
$qty = isset($body['qty']) ? (int) $body['qty'] : 1;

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
            sendError('Unknown product id: ' . $slug, 404);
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
            sendError('That item is not in the cart.', 404);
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
        
        
        $incoming = isset($body['items']) && is_array($body['items']) ? $body['items'] : array();
        $cartId = getOrCreateOpenCart($userId);

        foreach ($incoming as $line) {
            if (!is_array($line) || !isset($line['id'])) {
                continue;
            }
            $product = findProductRowBySlug(trim((string) $line['id']));
            if ($product === null) {
                continue;
            }
            $addQty = isset($line['qty']) ? (int) $line['qty'] : 1;
            if ($addQty < 1) {
                continue;
            }
            addCartLine($cartId, $product, $addQty);
        }
        break;

    default:
        sendError('Unknown action. Use add, update, remove, clear or merge.', 400);
}

sendJson(loadUserCart($userId));
