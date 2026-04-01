<?php
require_once '../../config/cors.php';
require_once '../../config/database.php';
require_once '../../middleware/authenticate.php';
require_once '../../config/auth.php';

$user = authenticate();
$db = getDatabase()->getConnection();
$auth = getAuth();
$input = json_decode(file_get_contents('php://input'), true);

// Validate input
if (!isset($input['farm_id']) || !isset($input['email']) || !isset($input['role'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Farm ID, email and role are required']);
    exit();
}

$farm_id = intval($input['farm_id']);
$email = $db->real_escape_string($input['email']);
$role = $db->real_escape_string($input['role']);
$full_name = isset($input['full_name']) ? $db->real_escape_string($input['full_name']) : '';
$phone = isset($input['phone']) ? $db->real_escape_string($input['phone']) : '';

// Verify user owns the farm
$farmCheck = "SELECT id FROM farms WHERE id = ? AND owner_id = ?";
$farmStmt = $db->prepare($farmCheck);
$farmStmt->bind_param("ii", $farm_id, $user['user_id']);
$farmStmt->execute();
$farmResult = $farmStmt->get_result();

if ($farmResult->num_rows === 0) {
    http_response_code(403);
    echo json_encode(['error' => 'Unauthorized - You do not own this farm']);
    exit();
}

// Check if user exists
$userCheck = "SELECT id, full_name FROM users WHERE email = ?";
$userStmt = $db->prepare($userCheck);
$userStmt->bind_param("s", $email);
$userStmt->execute();
$userResult = $userStmt->get_result();

if ($userResult->num_rows === 0) {
    // Create new user account
    $tempPassword = bin2hex(random_bytes(4)); // Generate temporary password
    $passwordHash = $auth->hashPassword($tempPassword);
    
    $createUser = "INSERT INTO users (email, password_hash, full_name, phone, role) VALUES (?, ?, ?, ?, ?)";
    $createStmt = $db->prepare($createUser);
    $createStmt->bind_param("sssss", $email, $passwordHash, $full_name, $phone, $role);
    
    if (!$createStmt->execute()) {
        http_response_code(500);
        echo json_encode(['error' => 'Failed to create user account']);
        exit();
    }
    
    $userId = $db->insert_id;
    $userFullName = $full_name;
    
    // TODO: Send email with temporary password
} else {
    $userRow = $userResult->fetch_assoc();
    $userId = $userRow['id'];
    $userFullName = $userRow['full_name'];
}

// Check if user is already assigned to farm
$staffCheck = "SELECT id FROM farm_staff WHERE farm_id = ? AND user_id = ?";
$staffStmt = $db->prepare($staffCheck);
$staffStmt->bind_param("ii", $farm_id, $userId);
$staffStmt->execute();
$staffResult = $staffStmt->get_result();

if ($staffResult->num_rows > 0) {
    http_response_code(409);
    echo json_encode(['error' => 'User is already a staff member on this farm']);
    exit();
}

// Add staff to farm
$query = "INSERT INTO farm_staff (farm_id, user_id, role) VALUES (?, ?, ?)";
$stmt = $db->prepare($query);
$stmt->bind_param("iis", $farm_id, $userId, $role);

if ($stmt->execute()) {
    $staffId = $db->insert_id;
    
    echo json_encode([
        'success' => true,
        'message' => 'Staff member added successfully',
        'staff_id' => $staffId,
        'user' => [
            'id' => $userId,
            'email' => $email,
            'full_name' => $userFullName,
            'role' => $role
        ]
    ]);
} else {
    http_response_code(500);
    echo json_encode(['error' => 'Failed to add staff member: ' . $stmt->error]);
}

$farmStmt->close();
$userStmt->close();
$staffStmt->close();
$stmt->close();
?>