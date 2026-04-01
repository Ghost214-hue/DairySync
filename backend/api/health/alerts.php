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

// Verify farm ownership
$farmCheck = "SELECT id FROM farms WHERE id = ? AND user_id = ?";
$farmStmt = $db->prepare($farmCheck);
$farmStmt->bind_param("ii", $farm_id, $user['user_id']);
$farmStmt->execute();

if ($farmStmt->get_result()->num_rows === 0) {
    http_response_code(403);
    echo json_encode(['error' => 'Unauthorized']);
    exit();
}

// Get upcoming treatments (next 7 days)
$upcomingQuery = "SELECT h.*, a.tag_id, a.breed 
                  FROM health_records h
                  JOIN animals a ON h.animal_id = a.id
                  WHERE h.next_due_date IS NOT NULL 
                    AND h.next_due_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 7 DAY)
                    AND a.farm_id = ?
                  ORDER BY h.next_due_date ASC";
$upcomingStmt = $db->prepare($upcomingQuery);
$upcomingStmt->bind_param("i", $farm_id);
$upcomingStmt->execute();
$upcomingResult = $upcomingStmt->get_result();

$upcoming = [];
while ($record = $upcomingResult->fetch_assoc()) {
    $upcoming[] = $record;
}

// Get recent health issues (last 30 days)
$recentQuery = "SELECT h.*, a.tag_id, a.breed 
                FROM health_records h
                JOIN animals a ON h.animal_id = a.id
                WHERE h.record_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
                  AND a.farm_id = ?
                ORDER BY h.record_date DESC
                LIMIT 10";
$recentStmt = $db->prepare($recentQuery);
$recentStmt->bind_param("i", $farm_id);
$recentStmt->execute();
$recentResult = $recentStmt->get_result();

$recent = [];
while ($record = $recentResult->fetch_assoc()) {
    $recent[] = $record;
}

// Get animals needing attention (low milk yield or health issues)
$attentionQuery = "SELECT a.id, a.tag_id, a.breed, a.stage,
                   COALESCE(SUM(m.quantity), 0) as weekly_yield,
                   COUNT(h.id) as recent_health_events
                   FROM animals a
                   LEFT JOIN milk_records m ON a.id = m.animal_id 
                     AND m.session_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
                   LEFT JOIN health_records h ON a.id = h.animal_id 
                     AND h.record_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
                   WHERE a.farm_id = ? AND a.status = 'active'
                   GROUP BY a.id
                   HAVING weekly_yield < 50 OR recent_health_events > 2
                   ORDER BY weekly_yield ASC
                   LIMIT 10";
$attentionStmt = $db->prepare($attentionQuery);
$attentionStmt->bind_param("i", $farm_id);
$attentionStmt->execute();
$attentionResult = $attentionStmt->get_result();

$attention = [];
while ($animal = $attentionResult->fetch_assoc()) {
    $attention[] = $animal;
}

echo json_encode([
    'success' => true,
    'data' => [
        'upcoming_treatments' => $upcoming,
        'recent_records' => $recent,
        'needs_attention' => $attention,
        'summary' => [
            'total_upcoming' => count($upcoming),
            'total_recent' => count($recent),
            'total_attention' => count($attention)
        ]
    ]
]);

$farmStmt->close();
$upcomingStmt->close();
$recentStmt->close();
$attentionStmt->close();
?>