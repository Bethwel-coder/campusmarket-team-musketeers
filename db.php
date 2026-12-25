<?php

define('DB_DRIVER', 'mysql');

define('DB_HOST', getenv('CM_DB_HOST') ?: '127.0.0.1');
define('DB_PORT', getenv('CM_DB_PORT') ?: '3307');
define('DB_NAME', getenv('CM_DB_NAME') ?: 'campusmarket');
define('DB_USER', getenv('CM_DB_USER') ?: 'root');
define('DB_PASS', getenv('CM_DB_PASS') ?: 'Calistus2022');

function db()
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $options = array(
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
        PDO::ATTR_STRINGIFY_FETCHES  => false
    );

    try {
        if (DB_DRIVER === 'sqlite') {
            $file = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'data' . DIRECTORY_SEPARATOR . 'campusmarket.sqlite';
            $pdo = new PDO('sqlite:' . $file, null, null, $options);
        } else {
            $dsn = 'mysql:host=' . DB_HOST . ';port=' . DB_PORT . ';dbname=' . DB_NAME . ';charset=utf8mb4';
            $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
        }
    } catch (PDOException $e) {
        http_response_code(503);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(array(
            'ok'    => false,
            'error' => 'The database is not reachable. Is MySQL running in XAMPP?'
        ));
        exit;
    }

    return $pdo;
}

function dbAll($sql, $params = array())
{
    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    return $stmt->fetchAll();
}

function dbOne($sql, $params = array())
{
    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    $row = $stmt->fetch();
    return $row === false ? null : $row;
}

function dbRun($sql, $params = array())
{
    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    return $stmt->rowCount();
}

function dbLastId()
{
    return (int) db()->lastInsertId();
}
