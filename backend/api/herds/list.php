<?php
require_once '../../config/cors.php';
require_once '../../config/database.php';
require_once '../../middleware/authenticate.php';

$user = authenticate();
$db = getDatabase()->getConnection();

$farm_id = isset($_GET['farm_id']) ? intval($_GET['farm_id']) : 0;
$stage = isset($_GET['stage']) ? $db->real_escape_string($_GET['stage']) : '';
$search = isset($_GET['search']) ? $db->real_escape_string($_GET['search']) : '';
$limit = isset($_GET['limit']) ? intval($_GET['limit']) : 50;
$offset = isset($_GET['offset']) ? intval($_GET['offset']) : 0;

if (!$farm_id) {
    http_response_code(400);
    echo json_encode(['error' => 'Farm ID required']);
    exit();
}

// Build query
$query = "SELECT a.*, 
          (SELECT SUM(quantity) FROM milk_records WHERE animal_id = a.id AND session_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)) as weekly_yield,
          (SELECT COUNT(*) FROM health_records WHERE animal_id = a.id AND record_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)) as recent_health_events
          FROM animals a 
          WHERE a.farm_id = ? AND a.status = 'active'";

$params = [$farm_id];
$types = "i";

if ($stage && $stage !== 'All Stages') {
    $query .= " AND a.stage = ?";
    $params[] = $stage;
    $types .= "s";
}

if ($search) {
    $query .= " AND (a.tag_id LIKE ? OR a.breed LIKE ?)";
    $searchTerm = "%$search%";
    $params[] = $searchTerm;
    $params[] = $searchTerm;
    $types .= "ss";
}

$query .= " ORDER BY a.tag_id LIMIT ? OFFSET ?";
$params[] = $limit;
$params[] = $offset;
$types .= "ii";

$stmt = $db->prepare($query);
$stmt->bind_param($types, ...$params);
$stmt->execute();
$result = $stmt->get_result();

$animals = [];
while ($animal = $result->fetch_assoc()) {
    // Format data for frontend
    $animal['weekly_yield'] = floatval($animal['weekly_yield']);
    $animal['recent_health_events'] = intval($animal['recent_health_events']);
    $animals[] = $animal;
}

// Get total count
$countQuery = "SELECT COUNT(*) as total FROM animals WHERE farm_id = ? AND status = 'active'";
$countStmt = $db->prepare($countQuery);
$countStmt->bind_param("i", $farm_id);
$countStmt->execute();
$countResult = $countStmt->get_result();
$total = $countResult->fetch_assoc()['total'];

echo json_encode([
    'success' => true,
    'data' => $animals,
    'total' => $total,
    'limit' => $limit,
    'offset' => $offset
]);

$stmt->close();
$countStmt->close();
?>