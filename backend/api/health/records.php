<?php
require_once '../../config/cors.php';
require_once '../../config/database.php';
require_once '../../middleware/authenticate.php';

$user = authenticate();
$db = getDatabase()->getConnection();

$animal_id = isset($_GET['animal_id']) ? intval($_GET['animal_id']) : 0;
$limit = isset($_GET['limit']) ? intval($_GET['limit']) : 50;

if (!$animal_id) {
    http_response_code(400);
    echo json_encode(['error' => 'Animal ID required']);
    exit();
}

// Verify animal belongs to user's farm
$verifyQuery = "SELECT a.id FROM animals a 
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

// Get health records
$query = "SELECT * FROM health_records 
          WHERE animal_id = ? 
          ORDER BY record_date DESC 
          LIMIT ?";
$stmt = $db->prepare($query);
$stmt->bind_param("ii", $animal_id, $limit);
$stmt->execute();
$result = $stmt->get_result();

$records = [];
while ($record = $result->fetch_assoc()) {
    $records[] = $record;
}

echo json_encode([
    'success' => true,
    'data' => $records,
    'total' => count($records)
]);

$verifyStmt->close();
$stmt->close();
?>