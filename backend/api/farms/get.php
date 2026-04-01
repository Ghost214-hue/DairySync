<?php
require_once '../../config/cors.php';
require_once '../../config/database.php';
require_once '../../middleware/authenticate.php';

$user = authenticate();
$db = getDatabase()->getConnection();

$farm_id = isset($_GET['id']) ? intval($_GET['id']) : 0;

if (!$farm_id) {
    http_response_code(400);
    echo json_encode(['error' => 'Farm ID required']);
    exit();
}

// Get farm details
$query = "SELECT * FROM farms WHERE id = ? AND user_id = ?";
$stmt = $db->prepare($query);
$stmt->bind_param("ii", $farm_id, $user['user_id']);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows === 0) {
    http_response_code(404);
    echo json_encode(['error' => 'Farm not found']);
    exit();
}

$farm = $result->fetch_assoc();

// Get herd summary
$herdQuery = "SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN stage = 'lactating' THEN 1 ELSE 0 END) as lactating,
                SUM(CASE WHEN stage = 'dry' THEN 1 ELSE 0 END) as dry,
                SUM(CASE WHEN stage = 'heifer' THEN 1 ELSE 0 END) as heifer,
                SUM(CASE WHEN stage = 'calf' THEN 1 ELSE 0 END) as calf
              FROM animals WHERE farm_id = ? AND status = 'active'";
$herdStmt = $db->prepare($herdQuery);
$herdStmt->bind_param("i", $farm_id);
$herdStmt->execute();
$herdSummary = $herdStmt->get_result()->fetch_assoc();

$farm['herd_summary'] = $herdSummary;

// Get today's milk summary
$todayQuery = "SELECT 
                 SUM(quantity) as total_milk,
                 COUNT(DISTINCT animal_id) as cows_milked
               FROM milk_records 
               WHERE session_date = CURDATE()";
$todayStmt = $db->prepare($todayQuery);
$todayStmt->execute();
$todaySummary = $todayStmt->get_result()->fetch_assoc();

$farm['today_milk'] = $todaySummary;

echo json_encode([
    'success' => true,
    'data' => $farm
]);

$stmt->close();
$herdStmt->close();
$todayStmt->close();
?>