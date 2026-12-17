<?php

require __DIR__ . '/config.php';

requireMethod('GET');


if (isset($_GET['id']) && $_GET['id'] !== '') {
    $id = is_string($_GET['id']) ? trim($_GET['id']) : '';
    $product = $id === '' ? null : findProductBySlug($id);
    if ($product === null) {
        sendError('No product found with that id.', 404);
    }
    sendJson($product);
}

$term = isset($_GET['q']) && is_string($_GET['q']) ? trim($_GET['q']) : '';
$category = isset($_GET['category']) && is_string($_GET['category']) ? trim($_GET['category']) : '';

if (mb_strlen($term) > 100) {
    sendError('Search term is too long.', 422);
}

if (mb_strlen($category) > 40) {
    sendError('Category name is too long.', 422);
}

sendJson(fetchProducts($term, $category));
