<?php
class Security {
    private static $secretKey;
    private static $encryptionKey;
    
    public static function init() {
        // Load from secure environment config
        self::$secretKey = getenv('JWT_SECRET') ?: 'default-secret-change-me';
        self::$encryptionKey = getenv('ENCRYPTION_KEY') ?: 'default-encryption-key-32-chars!!';
    }
    
    // Validate and sanitize input
    public static function sanitize($input, $type = 'string') {
        if (is_array($input)) {
            return array_map([self::class, 'sanitize'], $input);
        }
        
        switch ($type) {
            case 'int':
                return filter_var($input, FILTER_VALIDATE_INT);
            case 'email':
                return filter_var($input, FILTER_VALIDATE_EMAIL);
            case 'url':
                return filter_var($input, FILTER_VALIDATE_URL);
            case 'string':
            default:
                return htmlspecialchars(strip_tags(trim($input)), ENT_QUOTES, 'UTF-8');
        }
    }
    
    // Rate limiting
    public static function checkRateLimit($identifier, $limit = 100, $window = 3600) {
        $redis = new Redis();
        $redis->connect(getenv('REDIS_HOST') ?: '127.0.0.1', getenv('REDIS_PORT') ?: 6379);
        
        $key = "rate_limit:{$identifier}";
        $current = $redis->incr($key);
        
        if ($current === 1) {
            $redis->expire($key, $window);
        }
        
        if ($current > $limit) {
            http_response_code(429);
            echo json_encode(['error' => 'Rate limit exceeded. Please try again later.']);
            exit();
        }
        
        return true;
    }
    
    // Generate CSRF token
    public static function generateCSRFToken() {
        if (!isset($_SESSION['csrf_token'])) {
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        }
        return $_SESSION['csrf_token'];
    }
    
    // Verify CSRF token
    public static function verifyCSRFToken($token) {
        if (!isset($_SESSION['csrf_token']) || !hash_equals($_SESSION['csrf_token'], $token)) {
            http_response_code(403);
            echo json_encode(['error' => 'Invalid CSRF token']);
            exit();
        }
        return true;
    }
    
    // Encrypt sensitive data
    public static function encrypt($data) {
        $iv = random_bytes(16);
        $encrypted = openssl_encrypt($data, 'AES-256-CBC', self::$encryptionKey, 0, $iv);
        return base64_encode($iv . $encrypted);
    }
    
    // Decrypt sensitive data
    public static function decrypt($data) {
        $data = base64_decode($data);
        $iv = substr($data, 0, 16);
        $encrypted = substr($data, 16);
        return openssl_decrypt($encrypted, 'AES-256-CBC', self::$encryptionKey, 0, $iv);
    }
    
    // Log security events
    public static function logSecurityEvent($event, $details = []) {
        $logEntry = [
            'timestamp' => date('Y-m-d H:i:s'),
            'event' => $event,
            'ip' => $_SERVER['REMOTE_ADDR'],
            'user_agent' => $_SERVER['HTTP_USER_AGENT'],
            'user_id' => $_SESSION['user_id'] ?? null,
            'details' => $details
        ];
        
        $logFile = __DIR__ . '/../logs/security.log';
        error_log(json_encode($logEntry) . PHP_EOL, 3, $logFile);
    }
    
    // Check for SQL injection patterns
    public static function detectSQLInjection($input) {
        $patterns = [
            '/(\bSELECT\b.*\bFROM\b)/i',
            '/(\bINSERT\b.*\bINTO\b)/i',
            '/(\bUPDATE\b.*\bSET\b)/i',
            '/(\bDELETE\b.*\bFROM\b)/i',
            '/(\bDROP\b.*\bTABLE\b)/i',
            '/(\bUNION\b.*\bSELECT\b)/i',
            '/\bOR\b.*=.*--/i',
            '/\bAND\b.*=.*--/i',
            '/;\s*--/',
            '/\bEXEC\b/i',
            '/\bXP_\w+\b/i'
        ];
        
        foreach ($patterns as $pattern) {
            if (preg_match($pattern, $input)) {
                self::logSecurityEvent('SQL_INJECTION_ATTEMPT', ['input' => $input]);
                return true;
            }
        }
        return false;
    }
    
    // Validate file upload
    public static function validateFileUpload($file, $allowedTypes = ['image/jpeg', 'image/png', 'image/gif'], $maxSize = 5242880) {
        if ($file['error'] !== UPLOAD_ERR_OK) {
            return ['valid' => false, 'error' => 'Upload failed'];
        }
        
        if ($file['size'] > $maxSize) {
            return ['valid' => false, 'error' => 'File too large'];
        }
        
        $finfo = finfo_open(FILEINFO_MIME_TYPE);
        $mimeType = finfo_file($finfo, $file['tmp_name']);
        finfo_close($finfo);
        
        if (!in_array($mimeType, $allowedTypes)) {
            return ['valid' => false, 'error' => 'Invalid file type'];
        }
        
    return ['valid' => true, 'mime_type' => $mimeType];
}

public static function validateInput($input, $pattern, $minLength = null, $maxLength = null) {
    $input = self::sanitize($input, 'string');
    
    if ($minLength !== null && strlen($input) < $minLength) {
        return false;
    }
    
    if ($maxLength !== null && strlen($input) > $maxLength) {
        return false;
    }
    
    if ($pattern !== null && !preg_match($pattern, $input)) {
        return false;
    }
    
    return $input;
}

// Generate secure random tokens
public static function generateSecureToken($length = 32) {
    return bin2hex(random_bytes($length));
}

// Check for XSS patterns
public static function detectXSS($input) {
    $patterns = [
        '/<script\b[^>]*>(.*?)<\/script>/is',
        '/javascript:/i',
        '/onerror\s*=/i',
        '/onload\s*=/i',
        '/onclick\s*=/i',
        '/eval\s*\(/i',
        '/expression\s*\(/i'
    ];
    
    foreach ($patterns as $pattern) {
        if (preg_match($pattern, $input)) {
            self::logSecurityEvent('XSS_ATTEMPT', ['input' => $input]);
            return true;
        }
    }
    return false;
}

// Implement request throttling
public static function throttleRequest($key, $maxAttempts = 5, $decayMinutes = 1) {
    $redis = new Redis();
    $redis->connect(getenv('REDIS_HOST') ?: '127.0.0.1', getenv('REDIS_PORT') ?: 6379);
    
    $attempts = $redis->get($key) ?: 0;
    
    if ($attempts >= $maxAttempts) {
        $availableIn = $redis->ttl($key);
        http_response_code(429);
        echo json_encode([
            'error' => 'Too many attempts',
            'available_in' => $availableIn,
            'message' => "Please try again in {$availableIn} seconds"
        ]);
        exit();
    }
    
    $redis->incr($key);
    if ($attempts === 0) {
        $redis->expire($key, $decayMinutes * 60);
    }
    
    return true;
}

// Implement IP blocking after multiple failed attempts
public static function blockIP($ip, $reason = 'Suspicious activity') {
    $redis = new Redis();
    $redis->connect(getenv('REDIS_HOST') ?: '127.0.0.1', getenv('REDIS_PORT') ?: 6379);
    
    $blockKey = "blocked_ip:{$ip}";
    $redis->setex($blockKey, 3600, $reason); // Block for 1 hour
    
    self::logSecurityEvent('IP_BLOCKED', [
        'ip' => $ip,
        'reason' => $reason
    ]);
}

// Check if IP is blocked
public static function isIPBlocked($ip) {
    $redis = new Redis();
    $redis->connect(getenv('REDIS_HOST') ?: '127.0.0.1', getenv('REDIS_PORT') ?: 6379);
    
    $blockKey = "blocked_ip:{$ip}";
    return $redis->exists($blockKey);
}
}

// Initialize security
Security::init();
?>