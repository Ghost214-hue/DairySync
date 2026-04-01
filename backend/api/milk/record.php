<?php
require_once '../../config/cors.php';
require_once '../../config/database.php';
require_once '../../middleware/authenticate.php';

$user = authenticate();
$db = getDatabase()->getConnection();
$input = json_decode(file_get_contents('php://input'), true);

// Validate input
if (!isset($input['animal_id']) || !isset($input['quantity'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Animal ID and quantity are required']);
    exit();
}

$animal_id = intval($input['animal_id']);
$quantity = floatval($input['quantity']);
$session_time = isset($input['session_time']) ? $db->real_escape_string($input['session_time']) : 'morning';
$notes = isset($input['notes']) ? $db->real_escape_string($input['notes']) : '';

// Get farm_id from animal
$animalQuery = "SELECT a.farm_id, a.tag_id FROM animals a WHERE a.id = ? AND a.status = 'active'";
$animalStmt = $db->prepare($animalQuery);
$animalStmt->bind_param("i", $animal_id);
$animalStmt->execute();
$animalResult = $animalStmt->get_result();

if ($animalResult->num_rows === 0) {
    http_response_code(404);
    echo json_encode(['error' => 'Animal not found']);
    exit();
}

$animal = $animalResult->fetch_assoc();
$farm_id = $animal['farm_id'];

// Check if farm belongs to user
$farmCheck = "SELECT id FROM farms WHERE id = ? AND user_id = ?";
$farmStmt = $db->prepare($farmCheck);
$farmStmt->bind_param("ii", $farm_id, $user['user_id']);
$farmStmt->execute();

if ($farmStmt->get_result()->num_rows === 0) {
    http_response_code(403);
    echo json_encode(['error' => 'Unauthorized']);
    exit();
}

// Check if already recorded for today
$checkQuery = "SELECT id FROM milk_records WHERE animal_id = ? AND session_date = CURDATE() AND session_time = ?";
$checkStmt = $db->prepare($checkQuery);
$checkStmt->bind_param("is", $animal_id, $session_time);
$checkStmt->execute();
$checkResult = $checkStmt->get_result();

if ($checkResult->num_rows > 0) {
    // Update existing record
    $updateQuery = "UPDATE milk_records SET quantity = ?, notes = ? WHERE animal_id = ? AND session_date = CURDATE() AND session_time = ?";
    $updateStmt = $db->prepare($updateQuery);
    $updateStmt->bind_param("dsis", $quantity, $notes, $animal_id, $session_time);
    $updateStmt->execute();
    $updateStmt->close();
    
    $message = "Milk record updated successfully";
} else {
    // Insert new record
    $query = "INSERT INTO milk_records (animal_id, session_date, session_time, quantity, notes, recorded_by) 
              VALUES (?, CURDATE(), ?, ?, ?, ?)";
    $stmt = $db->prepare($query);
    $stmt->bind_param("isdsi", $animal_id, $session_time, $quantity, $notes, $user['user_id']);
    $stmt->execute();
    $stmt->close();
    
    $message = "Milk record added successfully";
}

// Update or create session summary
$sessionQuery = "INSERT INTO milking_sessions (farm_id, session_date, session_time, total_quantity, cows_milked, status) 
                 VALUES (?, CURDATE(), ?, ?, 1, 'in_progress')
                 ON DUPLICATE KEY UPDATE 
                 total_quantity = total_quantity + ?, 
                 cows_milked = cows_milked + 1";
$sessionStmt = $db->prepare($sessionQuery);
$sessionStmt->bind_param("isddd", $farm_id, $session_time, $quantity, $quantity);
$sessionStmt->execute();
$sessionStmt->close();

// Update animal's last milk date
$updateAnimal = "UPDATE animals SET last_milk_date = CURDATE() WHERE id = ?";
$updateAnimalStmt = $db->prepare($updateAnimal);
$updateAnimalStmt->bind_param("i", $animal_id);
$updateAnimalStmt->execute();
$updateAnimalStmt->close();

echo json_encode([
    'success' => true,
    'message' => $message,
    'animal' => $animal['tag_id'],
    'quantity' => $quantity
]);

$animalStmt->close();
$farmStmt->close();
$checkStmt->close();
?>