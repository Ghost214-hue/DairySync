<?php
ini_set('display_errors', 1);
error_reporting(E_ALL);

require_once '../../config/Cors.php';
require_once '../../config/Database.php';
require_once '../../config/Auth.php';
require_once '../../config/Security.php';

// ── Database & Auth: same pattern as login.php / register.php ─────────────
$database = new Database();
$db       = $database->getConnection();
$auth     = new Auth($db);

// ── Manual token check (avoids getAuth()/getDatabase() which don't exist) ─
$headers = getallheaders();

$authHeader = $headers['Authorization'] ?? $headers['authorization'] ?? null;

if (!$authHeader) {
    http_response_code(401);
    echo json_encode(['success' => false, 'error' => 'Authentication required']);
    exit();
}

$token    = str_replace('Bearer ', '', $authHeader);
$userData = $auth->verifyToken($token);

if (!$userData) {
    http_response_code(401);
    echo json_encode(['success' => false, 'error' => 'Invalid or expired token']);
    exit();
}

// verifyToken() may return 'id' or 'user_id' depending on your Auth class
$user_id = $userData['id'] ?? $userData['user_id'] ?? null;

if (!$user_id) {
    http_response_code(401);
    echo json_encode(['success' => false, 'error' => 'Could not resolve user from token']);
    exit();
}

// ── Input ──────────────────────────────────────────────────────────────────
$input = json_decode(file_get_contents('php://input'), true);

if (!$input || !isset($input['farm_name']) || empty($input['farm_name'])) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Farm name is required']);
    exit();
}

$farm_name = trim($input['farm_name']);
$location  = isset($input['location'])  ? trim($input['location'])  : '';
$time_zone = isset($input['time_zone']) ? trim($input['time_zone']) : 'UTC+2';
$herd_size = isset($input['herd_size']) ? intval($input['herd_size']) : 0;

// ── Insert ─────────────────────────────────────────────────────────────────
$query = "INSERT INTO farms (owner_id, farm_name, location, time_zone, herd_size, is_active) 
          VALUES (?, ?, ?, ?, ?, 1)";

$stmt = $db->prepare($query);

if (!$stmt) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Prepare failed: ' . $db->error]);
    exit();
}

$stmt->bind_param("isssi", $user_id, $farm_name, $location, $time_zone, $herd_size);

if ($stmt->execute()) {
    $farm_id = $db->insert_id;
    echo json_encode([
        'success' => true,
        'message' => 'Farm created successfully',
        'farm_id' => $farm_id,
        'farm'    => [
            'id'        => $farm_id,
            'farm_name' => $farm_name,
            'location'  => $location,
            'time_zone' => $time_zone,
            'herd_size' => $herd_size
        ]
    ]);
} else {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Execute failed: ' . $stmt->error]);
}

$stmt->close();
?>