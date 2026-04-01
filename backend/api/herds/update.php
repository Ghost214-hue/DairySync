<?php
require_once '../../config/Cors.php';
require_once '../../config/Database.php';
require_once '../../middleware/Authenticate.php';
require_once '../../config/Security.php';

$user = authenticate(); // Must be owner or manager

$db = getDatabase()->getConnection();
$input = json_decode(file_get_contents('php://input'), true);
$input = Security::sanitize($input);

$animal_id = isset($_GET['id']) ? intval($_GET['id']) : (isset($input['id']) ? intval($input['id']) : 0);

if (!$animal_id) {
    http_response_code(400);
    echo json_encode(['error' => 'Animal ID required']);
    exit();
}

// Verify animal belongs to a farm owned by this user
$checkQuery = "SELECT a.id FROM animals a JOIN farms f ON a.farm_id = f.id WHERE a.id = ? AND f.owner_id = ?";
$checkStmt = $db->prepare($checkQuery);
$checkStmt->bind_param("ii", $animal_id, $user['user_id']);
$checkStmt->execute();
if ($checkStmt->get_result()->num_rows === 0) {
    http_response_code(403);
    echo json_encode(['error' => 'Unauthorized']);
    exit();
}
$checkStmt->close();

// Allowed fields for update
$updates = [];
$params = [];
$types = "";

$allowedFields = ['tag_id', 'name', 'breed', 'color', 'birth_date', 'stage', 'status', 'health_status', 'notes'];
foreach ($allowedFields as $field) {
    if (isset($input[$field])) {
        $updates[] = "$field = ?";
        $params[] = $db->real_escape_string($input[$field]);
        $types .= "s";
    }
}

if (empty($updates)) {
    http_response_code(400);
    echo json_encode(['error' => 'No fields to update']);
    exit();
}

$params[] = $animal_id;
$types .= "i";

$query = "UPDATE animals SET " . implode(", ", $updates) . " WHERE id = ?";
$stmt = $db->prepare($query);
$stmt->bind_param($types, ...$params);

if ($stmt->execute()) {
    echo json_encode([
        'success' => true,
        'message' => 'Animal updated successfully'
    ]);
} else {
    http_response_code(500);
    echo json_encode(['error' => 'Update failed: ' . $stmt->error]);
}

$stmt->close();
?>