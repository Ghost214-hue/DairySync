<?php
class EnvLoader {
    private static $loaded = false;
    private static $variables = [];
    
    public static function load($path = null) {
        if (self::$loaded) {
            return;
        }
        
        $path = $path ?: dirname(__DIR__) . '/.env';
        
        if (!file_exists($path)) {
            error_log(".env file not found at: $path");
            return;
        }
        
        $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        
        foreach ($lines as $line) {
            if (strpos(trim($line), '#') === 0) {
                continue;
            }
            
            if (strpos($line, '=') !== false) {
                list($key, $value) = explode('=', $line, 2);
                $key = trim($key);
                $value = trim($value);
                
                // Remove quotes if present
                if (strpos($value, '"') === 0 || strpos($value, "'") === 0) {
                    $value = substr($value, 1, -1);
                }
                
                self::$variables[$key] = $value;
                putenv("$key=$value");
                $_ENV[$key] = $value;
            }
        }
        
        self::$loaded = true;
    }
    
    public static function get($key, $default = null) {
        return self::$variables[$key] ?? getenv($key) ?: $default;
    }
}

// Load environment variables
EnvLoader::load();
?>