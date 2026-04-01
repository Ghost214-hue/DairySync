<?php
require_once '../../config/cors.php';
require_once '../../config/database.php';
require_once '../../middleware/authenticate.php';

$user = authenticate();
$db = getDatabase()->getConnection();

$farm_id = isset($_GET['farm_id']) ? intval($_GET['farm_id']) : 0;
$period = isset($_GET['period']) ? $db->real_escape_string($_GET['period']) : 'week'; // week, month, year

if (!$farm_id) {
    http_response_code(400);
    echo json_encode(['error' => 'Farm ID required']);
    exit();
}

// Verify farm access
$farmCheck = "SELECT id FROM farms WHERE id = ? AND user_id = ?";
$farmStmt = $db->prepare($farmCheck);
$farmStmt->bind_param("ii", $farm_id, $user['user_id']);
$farmStmt->execute();

if ($farmStmt->get_result()->num_rows === 0) {
    http_response_code(403);
    echo json_encode(['error' => 'Unauthorized']);
    exit();
}

$analytics = [];

// Today's summary
$todayQuery = "SELECT 
                COALESCE(SUM(quantity), 0) as total_milk,
                COUNT(DISTINCT animal_id) as cows_milked,
                COALESCE(AVG(quantity), 0) as avg_yield
              FROM milk_records 
              WHERE session_date = CURDATE()";
$todayStmt = $db->prepare($todayQuery);
$todayStmt->execute();
$analytics['today'] = $todayStmt->get_result()->fetch_assoc();

// Weekly trend
if ($period == 'week') {
    $weeklyQuery = "SELECT 
                      session_date as date,
                      SUM(quantity) as total_milk,
                      COUNT(DISTINCT animal_id) as cows_milked
                    FROM milk_records 
                    WHERE session_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
                    GROUP BY session_date
                    ORDER BY session_date";
    $weeklyStmt = $db->prepare($weeklyQuery);
    $weeklyStmt->execute();
    $analytics['trend'] = $weeklyStmt->get_result()->fetch_all(MYSQLI_ASSOC);
}

// Top producing cows
$topCowsQuery = "SELECT 
                   a.tag_id,
                   a.breed,
                   SUM(m.quantity) as total_yield,
                   AVG(m.quantity) as avg_yield
                 FROM milk_records m
                 JOIN animals a ON m.animal_id = a.id
                 WHERE m.session_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
                   AND a.farm_id = ?
                 GROUP BY a.id
                 ORDER BY total_yield DESC
                 LIMIT 5";
$topCowsStmt = $db->prepare($topCowsQuery);
$topCowsStmt->bind_param("i", $farm_id);
$topCowsStmt->execute();
$analytics['top_cows'] = $topCowsStmt->get_result()->fetch_all(MYSQLI_ASSOC);

echo json_encode([
    'success' => true,
    'data' => $analytics
]);

$farmStmt->close();
$todayStmt->close();
if (isset($weeklyStmt)) $weeklyStmt->close();
$topCowsStmt->close();
?>