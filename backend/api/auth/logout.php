<?php
require_once '../../config/Cors.php';
require_once '../../config/Database.php';
require_once '../../middleware/Authenticate.php';
require_once '../../config/Security.php';

session_start();

// Authenticate user (optional, but good to log who logged out)
$user = authenticate();

// Get token from Authorization header
$headers = getallheaders();
$token = str_replace('Bearer ', '', $headers['Authorization'] ?? '');

if ($token) {
    // Blacklist the token (add to token_blacklist table)
    $db = getDatabase()->getConnection();
    
    // Decode token to get expiration time
    $tokenParts = explode('.', $token);
    if (count($tokenParts) === 3) {
        $payload = json_decode(base64_decode(str_replace(['-', '_'], ['+', '/'], $tokenParts[1])), true);
        $expiresAt = date('Y-m-d H:i:s', $payload['exp'] ?? time());
        
        $stmt = $db->prepare("INSERT INTO token_blacklist (token, user_id, expires_at) VALUES (?, ?, ?)");
        $stmt->bind_param("sis", $token, $user['user_id'], $expiresAt);
        $stmt->execute();
        $stmt->close();
    }
}

// Destroy session
$_SESSION = array();
if (ini_get("session.use_cookies")) {
    $params = session_get_cookie_params();
    setcookie(session_name(), '', time() - 42000,
        $params["path"], $params["domain"],
        $params["secure"], $params["httponly"]
    );
}
session_destroy();

Security::logSecurityEvent('USER_LOGOUT', ['user_id' => $user['user_id'] ?? 'unknown']);

echo json_encode([
    'success' => true,
    'message' => 'Logged out successfully'
]);
?>