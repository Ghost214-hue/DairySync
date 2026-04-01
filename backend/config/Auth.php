<?php
require_once __DIR__ . '/EnvLoader.php';
require_once __DIR__ . '/Security.php';

class Auth {
    private $secretKey; // instance property, not static

    public function __construct() {
        $this->secretKey = EnvLoader::get('JWT_SECRET');
    }

    public function generateToken($userData) {
        // Bug 1: was json_decode (DECODE), should be json_encode (ENCODE)
        $header = json_encode(['typ' => 'JWT', 'alg' => 'HS256']);
        
        // Bug 2: was json_decode, should be json_encode
        // Bug 3: typos — $userdata, $usedata, 'fullname' → $userData, 'full_name'
        $payload = json_encode([
            'user_id'   => $userData['id'],
            'email'     => $userData['email'],
            'full_name' => $userData['full_name'],
            'iat'       => time(),
            'exp'       => time() + (7 * 24 * 60 * 60)
        ]);

        $base64UrlHeader  = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($header));
        $base64UrlPayload = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($payload));

        // Bug 4: was $this->secretKey referencing undefined instance var
        // now works because constructor sets $this->secretKey
        $signature = hash_hmac('sha256', $base64UrlHeader . "." . $base64UrlPayload, $this->secretKey, true);
        $base64UrlSignature = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($signature));

        return $base64UrlHeader . "." . $base64UrlPayload . "." . $base64UrlSignature;
    }

    public function verifyToken($token) {
        $tokenParts = explode('.', $token);
        if (count($tokenParts) != 3) return false;

        $signature = $tokenParts[2];
        $expectedSignature = hash_hmac('sha256', $tokenParts[0] . "." . $tokenParts[1], $this->secretKey, true);
        $base64UrlExpectedSignature = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($expectedSignature));

        if (!hash_equals($base64UrlExpectedSignature, $signature)) return false;

        $payload = json_decode(base64_decode(str_replace(['-', '_'], ['+', '/'], $tokenParts[1])), true);

        if (!$payload || $payload['exp'] < time()) return false;

        return $payload;
    }

    public function hashPassword($password) {
        return password_hash($password, PASSWORD_BCRYPT);
    }

    public function verifyPassword($password, $hash) {
        return password_verify($password, $hash);
    }
}

function getAuth() {
    static $auth = null;
    if ($auth === null) {
        $auth = new Auth();
    }
    return $auth;
}
?>