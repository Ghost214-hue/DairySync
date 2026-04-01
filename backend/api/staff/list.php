<?php
require_once '../../config/cors.php';
require_once '../../config/database.php';
require_once '../../middleware/authenticate.php';

$user = authenticate();
$db = getDatabase()->getConnection();

$farm_id = isset($_GET['farm_id']) ? intval($_GET['farm_id']) : 0;

if (!$farm_id) {
    http_response_code(400);
    echo json_encode(['error' => 'Farm ID required']);
    exit();
}

// Verify access to farm
$accessCheck = "SELECT id FROM farms WHERE id = ? AND (owner_id = ? OR id IN (SELECT farm_id FROM farm_staff WHERE user_id = ?))";
$accessStmt = $db->prepare($accessCheck);
$accessStmt->bind_param("iii", $farm_id, $user['user_id'], $user['user_id']);
$accessStmt->execute();

if ($accessStmt->get_result()->num_rows === 0) {
    http_response_code(403);
    echo json_encode(['error' => 'Unauthorized']);
    exit();
}

// Get staff list
$query = "SELECT fs.id as staff_id, fs.role, fs.assigned_at, fs.is_active,
          u.id as user_id, u.email, u.full_name, u.phone, u.profile_image,
          COUNT(DISTINCT t.id) as assigned_tasks,
          COUNT(DISTINCT a.id) as recent_activities
          FROM farm_staff fs
          JOIN users u ON fs.user_id = u.id
          LEFT JOIN tasks t ON fs.id = t.assigned_to AND t.completed_at IS NULL
          LEFT JOIN staff_activities a ON fs.id = a.staff_id AND a.performed_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
          WHERE fs.farm_id = ? AND fs.is_active = 1
          GROUP BY fs.id
          ORDER BY fs.role DESC, u.full_name";

$stmt = $db->prepare($query);
$stmt->bind_param("i", $farm_id);
$stmt->execute();
$result = $stmt->get_result();

$staff = [];
while ($row = $result->fetch_assoc()) {
    $staff[] = $row;
}

echo json_encode([
    'success' => true,
    'data' => $staff,
    'total' => count($staff)
]);

$accessStmt->close();
$stmt->close();
?>