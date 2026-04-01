<?php
require_once '../../config/cors.php';
require_once '../../config/database.php';
require_once '../../middleware/authenticate.php';

$user = authenticate();
$db = getDatabase()->getConnection();
$input = json_decode(file_get_contents('php://input'), true);

// Validate input
if (!isset($input['animal_id']) || !isset($input['type']) || !isset($input['diagnosis'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Missing required fields']);
    exit();
}

$animal_id = intval($input['animal_id']);
$type = $db->real_escape_string($input['type']);
$diagnosis = $db->real_escape_string($input['diagnosis']);
$treatment = isset($input['treatment']) ? $db->real_escape_string($input['treatment']) : '';
$veterinarian = isset($input['veterinarian']) ? $db->real_escape_string($input['veterinarian']) : '';
$next_due_date = isset($input['next_due_date']) && $input['next_due_date'] ? $db->real_escape_string($input['next_due_date']) : null;
$cost = isset($input['cost']) ? floatval($input['cost']) : 0;
$notes = isset($input['notes']) ? $db->real_escape_string($input['notes']) : '';
$record_date = isset($input['record_date']) ? $db->real_escape_string($input['record_date']) : date('Y-m-d');

// Verify animal belongs to user's farm
$verifyQuery = "SELECT a.id, a.tag_id, a.farm_id FROM animals a 
                JOIN farms f ON a.farm_id = f.id 
                WHERE a.id = ? AND f.user_id = ?";
$verifyStmt = $db->prepare($verifyQuery);
$verifyStmt->bind_param("ii", $animal_id, $user['user_id']);
$verifyStmt->execute();
$verifyResult = $verifyStmt->get_result();

if ($verifyResult->num_rows === 0) {
    http_response_code(403);
    echo json_encode(['error' => 'Unauthorized']);
    exit();
}

$animal = $verifyResult->fetch_assoc();

// Insert health record
$query = "INSERT INTO health_records (animal_id, record_date, type, diagnosis, treatment, veterinarian, next_due_date, cost, notes) 
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";
$stmt = $db->prepare($query);
$stmt->bind_param("issssssds", $animal_id, $record_date, $type, $diagnosis, $treatment, $veterinarian, $next_due_date, $cost, $notes);

if ($stmt->execute()) {
    $record_id = $db->insert_id;
    
    echo json_encode([
        'success' => true,
        'message' => 'Health record added successfully',
        'record_id' => $record_id,
        'animal' => $animal['tag_id']
    ]);
} else {
    http_response_code(500);
    echo json_encode(['error' => 'Failed to add health record: ' . $stmt->error]);
}

$verifyStmt->close();
$stmt->close();
?>