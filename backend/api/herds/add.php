<?php
require_once '../../config/cors.php';
require_once '../../config/database.php';
require_once '../../middleware/authenticate.php';

$user = authenticate();
$db = getDatabase()->getConnection();
$input = json_decode(file_get_contents('php://input'), true);

// Validate input
if (!isset($input['farm_id']) || !isset($input['tag_id'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Farm ID and Tag ID are required']);
    exit();
}

$farm_id = intval($input['farm_id']);
$tag_id = $db->real_escape_string($input['tag_id']);
$breed = isset($input['breed']) ? $db->real_escape_string($input['breed']) : '';
$stage = isset($input['stage']) ? $db->real_escape_string($input['stage']) : 'heifer';
$birth_date = isset($input['birth_date']) ? $db->real_escape_string($input['birth_date']) : null;
$notes = isset($input['notes']) ? $db->real_escape_string($input['notes']) : '';

// Verify farm belongs to user
$farmCheck = "SELECT id FROM farms WHERE id = ? AND user_id = ?";
$farmStmt = $db->prepare($farmCheck);
$farmStmt->bind_param("ii", $farm_id, $user['user_id']);
$farmStmt->execute();
$farmResult = $farmStmt->get_result();

if ($farmResult->num_rows === 0) {
    http_response_code(403);
    echo json_encode(['error' => 'Unauthorized access to this farm']);
    exit();
}

// Check if tag ID already exists
$tagCheck = "SELECT id FROM animals WHERE tag_id = ?";
$tagStmt = $db->prepare($tagCheck);
$tagStmt->bind_param("s", $tag_id);
$tagStmt->execute();
$tagResult = $tagStmt->get_result();

if ($tagResult->num_rows > 0) {
    http_response_code(409);
    echo json_encode(['error' => 'Tag ID already exists']);
    exit();
}

// Insert animal
$query = "INSERT INTO animals (farm_id, tag_id, breed, stage, birth_date, notes) VALUES (?, ?, ?, ?, ?, ?)";
$stmt = $db->prepare($query);
$stmt->bind_param("isssss", $farm_id, $tag_id, $breed, $stage, $birth_date, $notes);

if ($stmt->execute()) {
    $animal_id = $db->insert_id;
    
    // Update farm herd size
    $updateFarm = "UPDATE farms SET herd_size = herd_size + 1 WHERE id = ?";
    $updateStmt = $db->prepare($updateFarm);
    $updateStmt->bind_param("i", $farm_id);
    $updateStmt->execute();
    $updateStmt->close();
    
    echo json_encode([
        'success' => true,
        'message' => 'Animal added successfully',
        'animal_id' => $animal_id
    ]);
} else {
    http_response_code(500);
    echo json_encode(['error' => 'Failed to add animal: ' . $stmt->error]);
}

$stmt->close();
$farmStmt->close();
$tagStmt->close();
?>