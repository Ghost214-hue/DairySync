<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);

require_once '../../config/Cors.php';
require_once '../../config/Database.php';
require_once '../../config/Auth.php';
require_once '../../config/Security.php';

try {
    $database = new Database();
    $db = $database->getConnection();
    
    // Fix: Create Auth instance properly
    $auth = new Auth();
    
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (json_last_error() !== JSON_ERROR_NONE) {
        throw new Exception('Invalid JSON input');
    }
    
    if (!$input || !is_array($input)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Invalid request']);
        exit();
    }
    
    if (class_exists('Security')) {
        $input = Security::sanitize($input);
    }
    
    if (!isset($input['email']) || !isset($input['password'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Email and password required']);
        exit();
    }
    
    $email = $input['email'];
    $password = $input['password'];
    
    $query = "SELECT id, email, password_hash, full_name FROM users WHERE email = ?";
    $stmt = $db->prepare($query);
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 0) {
        http_response_code(401);
        echo json_encode(['success' => false, 'error' => 'Invalid email or password']);
        exit();
    }
    
    $user = $result->fetch_assoc();
    
    if (!$auth->verifyPassword($password, $user['password_hash'])) {
        http_response_code(401);
        echo json_encode(['success' => false, 'error' => 'Invalid email or password']);
        exit();
    }
    
    $token = $auth->generateToken([
        'id'        => $user['id'],
        'email'     => $user['email'],
        'full_name' => $user['full_name']
    ]);
    
    // FIX: Use owner_id to match farms table schema
    $farmsQuery = "SELECT id, farm_name, location, herd_size FROM farms WHERE owner_id = ? AND is_active = 1";
    $farmsStmt = $db->prepare($farmsQuery);
    $farmsStmt->bind_param("i", $user['id']);
    $farmsStmt->execute();
    $farmsResult = $farmsStmt->get_result();
    $farms = [];
    while ($farm = $farmsResult->fetch_assoc()) {
        $farms[] = $farm;
    }
    $farmsStmt->close();
    
    if (session_status() === PHP_SESSION_NONE) {
        session_start();
    }
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    $_SESSION['user_id'] = $user['id'];
    
    echo json_encode([
        'success'    => true,
        'message'    => 'Login successful',
        'token'      => $token,
        'csrf_token' => $_SESSION['csrf_token'],
        'user'       => [
            'id'        => $user['id'],      // This is the user_id for farms
            'email'     => $user['email'],
            'full_name' => $user['full_name']
        ],
        'farms' => $farms
    ]);
    
    $stmt->close();
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}