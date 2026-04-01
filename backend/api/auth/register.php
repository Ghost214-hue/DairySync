<?php
ini_set('display_errors', 1);
error_reporting(E_ALL);

require_once __DIR__ . '/../../config/Cors.php';

// Include required configurations
require_once __DIR__ . '/../../config/Database.php';
require_once __DIR__ . '/../../config/Auth.php';
require_once __DIR__ . '/../../config/Security.php';

// Get database connection
$database = new Database();
$db = $database->getConnection();

// Initialize Auth
$auth = new Auth($db);

// Get and decode JSON input
$input = json_decode(file_get_contents('php://input'), true);

// Sanitize input
if ($input) {
    $input = Security::sanitize($input);
}

// Validate required fields
if (!isset($input['email']) || !isset($input['password']) || !isset($input['full_name'])) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error' => 'Missing required fields. Please provide email, password, and full name.'
    ]);
    exit();
}

// Extract and clean input
$email = trim($input['email']);
$full_name = trim($input['full_name']);
$password = $input['password'];
$phone = isset($input['phone']) ? trim($input['phone']) : null;

// Validate email format
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error' => 'Invalid email format'
    ]);
    exit();
}

// Validate password strength
if (strlen($password) < 6) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error' => 'Password must be at least 6 characters long'
    ]);
    exit();
}

// Check if email already exists
$checkQuery = "SELECT id FROM users WHERE email = ?";
$checkStmt = $db->prepare($checkQuery);

if (!$checkStmt) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => 'Database error: ' . $db->error
    ]);
    exit();
}

$checkStmt->bind_param("s", $email);
$checkStmt->execute();
$checkStmt->store_result();

if ($checkStmt->num_rows > 0) {
    http_response_code(409);
    echo json_encode([
        'success' => false,
        'error' => 'Email already registered. Please use a different email or login.'
    ]);
    $checkStmt->close();
    exit();
}
$checkStmt->close();

// Hash password
$passwordHash = $auth->hashPassword($password);

// Insert new user
$query = "INSERT INTO users (email, password_hash, full_name, phone, created_at) 
          VALUES (?, ?, ?, ?, NOW())";
$stmt = $db->prepare($query);

if (!$stmt) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => 'Database error: ' . $db->error
    ]);
    exit();
}

$stmt->bind_param("ssss", $email, $passwordHash, $full_name, $phone);

if ($stmt->execute()) {
    $userId = $db->insert_id;
    
    // Generate JWT token
    $token = $auth->generateToken([
        'id' => $userId,
        'email' => $email,
        'full_name' => $full_name
    ]);
    
    // Start session and generate CSRF token
    if (session_status() === PHP_SESSION_NONE) {
        session_start();
    }
    $csrfToken = bin2hex(random_bytes(32));
    $_SESSION['csrf_token'] = $csrfToken;
    
    // Return success response
    echo json_encode([
        'success' => true,
        'message' => 'Registration successful! Welcome to DairySync.',
        'token' => $token,
        'csrf_token' => $csrfToken,
        'user' => [
            'id' => $userId,
            'email' => $email,
            'full_name' => $full_name,
            'phone' => $phone
        ]
    ]);
} else {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => 'Registration failed. Please try again later.'
    ]);
}

$stmt->close();
$db->close();
?>