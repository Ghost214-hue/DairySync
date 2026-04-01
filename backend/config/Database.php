<?php
class Database {
    private $host;
    private $username;
    private $password;
    private $database;
    private $port;
    public $connection;
    private $encryptionKey;
    
    public function __construct() {
        // Load from environment variables (never hardcode)
        $this->host = getenv('DB_HOST') ?: 'localhost';
        $this->username = getenv('DB_USER') ?: 'root';
        $this->password = getenv('DB_PASS') ?: '';
        $this->database = getenv('DB_NAME') ?: 'farm_management';
        $this->port = getenv('DB_PORT') ?: 3306;
        $this->encryptionKey = getenv('ENCRYPTION_KEY') ?: 'default-key-32-chars-for-encryption';
        
        $this->connect();
    }
    
    private function connect() {
        // Use SSL if in production
        $sslOptions = [];
        if (getenv('DB_SSL') === 'true') {
            $sslOptions = [
                MYSQLI_OPT_SSL_VERIFY_SERVER_CERT => true,
                MYSQLI_CLIENT_SSL => true
            ];
        }
        
        $this->connection = new mysqli();
        
        if (!empty($sslOptions)) {
            $this->connection->ssl_set(
                getenv('SSL_KEY') ?: null,
                getenv('SSL_CERT') ?: null,
                getenv('SSL_CA') ?: null,
                null,
                null
            );
        }
        
      $this->connection->real_connect(
      $this->host,
      $this->username,
      $this->password,
      $this->database,
      $this->port,
      null,
      (getenv('DB_SSL') === 'true') ? MYSQLI_CLIENT_SSL : 0
       );
        
        if ($this->connection->connect_error) {
            error_log("Database connection failed: " . $this->connection->connect_error);
            die(json_encode(['error' => 'Database connection error']));
        }
        
        // Set charset
        $this->connection->set_charset("utf8mb4");
        
        // Set timezone
        $this->connection->query("SET time_zone = '+03:00'");
    }
    
    public function getConnection() {
        return $this->connection;
    }
    
    // Prepare statement with automatic sanitization
    public function prepareSecure($sql) {
        // Check for SQL injection patterns in the SQL
        if (Security::detectSQLInjection($sql)) {
            error_log("SQL Injection attempt detected: $sql");
            die(json_encode(['error' => 'Invalid query']));
        }
        
        return $this->connection->prepare($sql);
    }
    
    // Execute with automatic logging
    public function executeSecure($stmt, $params = []) {
        if (!empty($params)) {
            $types = '';
            $bindParams = [];
            
            foreach ($params as $param) {
                if (is_int($param)) {
                    $types .= 'i';
                } elseif (is_float($param)) {
                    $types .= 'd';
                } elseif (is_string($param)) {
                    $types .= 's';
                } else {
                    $types .= 'b';
                }
                $bindParams[] = $param;
            }
            
            array_unshift($bindParams, $types);
            call_user_func_array([$stmt, 'bind_param'], $bindParams);
        }
        
        $startTime = microtime(true);
        $result = $stmt->execute();
        $executionTime = microtime(true) - $startTime;
        
        // Log slow queries
        if ($executionTime > 1.0) {
            error_log("Slow query: {$stmt->error} ({$executionTime}s)");
        }
        
        return $result;
    }
    
    // Encrypt sensitive data before storage
    public function encryptData($data) {
        $iv = random_bytes(16);
        $encrypted = openssl_encrypt($data, 'AES-256-CBC', $this->encryptionKey, 0, $iv);
        return base64_encode($iv . $encrypted);
    }
    
    // Decrypt sensitive data
    public function decryptData($data) {
        $data = base64_decode($data);
        $iv = substr($data, 0, 16);
        $encrypted = substr($data, 16);
        return openssl_decrypt($encrypted, 'AES-256-CBC', $this->encryptionKey, 0, $iv);
    }
}

// Global function to get database instance
function getDatabase() {
    static $db = null;
    if ($db === null) {
        $db = new Database();
    }
    return $db;
}
?>