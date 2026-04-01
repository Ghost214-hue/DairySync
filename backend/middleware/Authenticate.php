<?php
require_once dirname(__DIR__) . '/config/auth.php';
require_once dirname(__DIR__) . '/config/security.php';

function authenticate($requiredRole = null) {
    $headers = getallheaders();
    
    // Check for token
    if (!isset($headers['Authorization'])) {
        Security::logSecurityEvent('MISSING_AUTH_TOKEN');
        http_response_code(401);
        echo json_encode(['error' => 'Authentication required']);
        exit();
    }

    $authHeader = $headers['Authorization'];
    $token = str_replace('Bearer ', '', $authHeader);
    
    // Validate token format
    if (strpos($token, '.') === false || substr_count($token, '.') !== 2) {
        Security::logSecurityEvent('INVALID_TOKEN_FORMAT');
        http_response_code(401);
        echo json_encode(['error' => 'Invalid token format']);
        exit();
    }
    
    $auth = getAuth();
    $userData = $auth->verifyToken($token);
    
    if (!$userData) {
        Security::logSecurityEvent('INVALID_TOKEN');
        http_response_code(401);
        echo json_encode(['error' => 'Invalid or expired token']);
        exit();
    }
    
    // Check if token is blacklisted (for logout)
    $db = getDatabase()->getConnection();
    $checkBlacklist = "SELECT id FROM token_blacklist WHERE token = ? AND expires_at > NOW()";
    $stmt = $db->prepare($checkBlacklist);
    $stmt->bind_param("s", $token);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows > 0) {
        Security::logSecurityEvent('BLACKLISTED_TOKEN_USED', ['user_id' => $userData['user_id']]);
        http_response_code(401);
        echo json_encode(['error' => 'Session expired']);
        exit();
    }
    
    // Check role if required
    if ($requiredRole) {
        $db = getDatabase()->getConnection();
        $roleQuery = "SELECT role FROM farm_staff WHERE user_id = ? AND is_active = 1";
        $roleStmt = $db->prepare($roleQuery);
        $roleStmt->bind_param("i", $userData['user_id']);
        $roleStmt->execute();
        $roleResult = $roleStmt->get_result();
        
        $hasRole = false;
        $rolePriority = ['owner' => 4, 'manager' => 3, 'veterinarian' => 2, 'worker' => 1];
        $requiredPriority = $rolePriority[$requiredRole] ?? 0;
        
        while ($role = $roleResult->fetch_assoc()) {
            if (($rolePriority[$role['role']] ?? 0) >= $requiredPriority) {
                $hasRole = true;
                break;
            }
        }
        
        if (!$hasRole) {
            Security::logSecurityEvent('INSUFFICIENT_PERMISSIONS', [
                'user_id' => $userData['user_id'],
                'required_role' => $requiredRole
            ]);
            http_response_code(403);
            echo json_encode(['error' => 'Insufficient permissions']);
            exit();
        }
    }
    
    return $userData;
}
?>