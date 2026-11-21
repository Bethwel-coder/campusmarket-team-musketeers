<?php

require __DIR__ . '/config.php';

requireMethod('GET');


if (isset($_GET['id']) && $_GET['id'] !== '') {
    $product = findProductBySlug(trim($_GET['id']));
    if ($product === null) {
        sendError('No product found with id ' . $_GET['id'], 404);
    }
    sendJson($product);
}

$term = isset($_GET['q']) ? trim($_GET['q']) : '';
$category = isset($_GET['category']) ? trim($_GET['category']) : '';


sendJson(fetchProducts($term, $category));
