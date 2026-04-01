<?php
require_once '../../config/Cors.php';
require_once '../../config/Database.php';
require_once '../../middleware/Authenticate.php';
require_once '../../config/Security.php';

$user = authenticate();
$db = getDatabase()->getConnection();
$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        // Get listings
        $category = isset($_GET['category']) ? $db->real_escape_string($_GET['category']) : '';
        $type = isset($_GET['type']) ? $db->real_escape_string($_GET['type']) : '';
        $search = isset($_GET['search']) ? $db->real_escape_string($_GET['search']) : '';
        $limit = isset($_GET['limit']) ? intval($_GET['limit']) : 20;
        $offset = isset($_GET['offset']) ? intval($_GET['offset']) : 0;
        
        $query = "SELECT ml.*, f.farm_name, f.location 
                  FROM marketplace_listings ml
                  JOIN farms f ON ml.farm_id = f.id
                  WHERE ml.is_active = 1 
                  AND (ml.expires_at IS NULL OR ml.expires_at > CURDATE())";
        
        $params = [];
        $types = "";
        
        if ($category) {
            $query .= " AND ml.category = ?";
            $params[] = $category;
            $types .= "s";
        }
        if ($type) {
            $query .= " AND ml.listing_type = ?";
            $params[] = $type;
            $types .= "s";
        }
        if ($search) {
            $searchTerm = "%$search%";
            $query .= " AND (ml.title LIKE ? OR ml.description LIKE ?)";
            $params[] = $searchTerm;
            $params[] = $searchTerm;
            $types .= "ss";
        }
        
        $query .= " ORDER BY ml.created_at DESC LIMIT ? OFFSET ?";
        $params[] = $limit;
        $params[] = $offset;
        $types .= "ii";
        
        $stmt = $db->prepare($query);
        $stmt->bind_param($types, ...$params);
        $stmt->execute();
        $result = $stmt->get_result();
        
        $listings = [];
        while ($row = $result->fetch_assoc()) {
            $row['images'] = json_decode($row['images'], true);
            $listings[] = $row;
        }
        
        echo json_encode([
            'success' => true,
            'data' => $listings,
            'total' => count($listings)
        ]);
        break;
        
    case 'POST':
        // Create a new listing
        $input = json_decode(file_get_contents('php://input'), true);
        $input = Security::sanitize($input);
        
        $required = ['listing_type', 'category', 'title', 'description', 'price'];
        foreach ($required as $field) {
            if (empty($input[$field])) {
                http_response_code(400);
                echo json_encode(['error' => "Missing field: $field"]);
                exit();
            }
        }
        
        $farm_id = intval($input['farm_id'] ?? 0);
        // Verify user owns this farm
        $farmCheck = "SELECT id FROM farms WHERE id = ? AND owner_id = ?";
        $farmStmt = $db->prepare($farmCheck);
        $farmStmt->bind_param("ii", $farm_id, $user['user_id']);
        $farmStmt->execute();
        if ($farmStmt->get_result()->num_rows === 0) {
            http_response_code(403);
            echo json_encode(['error' => 'Unauthorized - You do not own this farm']);
            exit();
        }
        $farmStmt->close();
        
        $listing_type = $db->real_escape_string($input['listing_type']);
        $category = $db->real_escape_string($input['category']);
        $title = $db->real_escape_string($input['title']);
        $description = $db->real_escape_string($input['description']);
        $price = floatval($input['price']);
        $quantity = isset($input['quantity']) ? floatval($input['quantity']) : null;
        $unit = isset($input['unit']) ? $db->real_escape_string($input['unit']) : null;
        $expires_at = isset($input['expires_days']) ? date('Y-m-d', strtotime("+{$input['expires_days']} days")) : null;
        $images = isset($input['images']) ? json_encode($input['images']) : null;
        
        $query = "INSERT INTO marketplace_listings (farm_id, listing_type, category, title, description, price, quantity, unit, expires_at, images)
                  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        $stmt = $db->prepare($query);
        $stmt->bind_param("issssdsdss", $farm_id, $listing_type, $category, $title, $description, $price, $quantity, $unit, $expires_at, $images);
        
        if ($stmt->execute()) {
            echo json_encode([
                'success' => true,
                'message' => 'Listing created successfully',
                'listing_id' => $db->insert_id
            ]);
        } else {
            http_response_code(500);
            echo json_encode(['error' => 'Failed to create listing: ' . $stmt->error]);
        }
        $stmt->close();
        break;
        
    case 'DELETE':
        // Delete (deactivate) a listing
        $input = json_decode(file_get_contents('php://input'), true);
        $listing_id = intval($input['id'] ?? 0);
        if (!$listing_id) {
            http_response_code(400);
            echo json_encode(['error' => 'Listing ID required']);
            exit();
        }
        
        // Verify ownership
        $check = "SELECT farm_id FROM marketplace_listings WHERE id = ?";
        $chkStmt = $db->prepare($check);
        $chkStmt->bind_param("i", $listing_id);
        $chkStmt->execute();
        $res = $chkStmt->get_result();
        if ($res->num_rows === 0) {
            http_response_code(404);
            echo json_encode(['error' => 'Listing not found']);
            exit();
        }
        $farm = $res->fetch_assoc();
        $chkStmt->close();
        
        $farmCheck = "SELECT id FROM farms WHERE id = ? AND owner_id = ?";
        $farmStmt = $db->prepare($farmCheck);
        $farmStmt->bind_param("ii", $farm['farm_id'], $user['user_id']);
        $farmStmt->execute();
        if ($farmStmt->get_result()->num_rows === 0) {
            http_response_code(403);
            echo json_encode(['error' => 'Unauthorized']);
            exit();
        }
        $farmStmt->close();
        
        $delStmt = $db->prepare("UPDATE marketplace_listings SET is_active = 0 WHERE id = ?");
        $delStmt->bind_param("i", $listing_id);
        if ($delStmt->execute()) {
            echo json_encode(['success' => true, 'message' => 'Listing removed']);
        } else {
            http_response_code(500);
            echo json_encode(['error' => 'Delete failed']);
        }
        $delStmt->close();
        break;
        
    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
}
?>