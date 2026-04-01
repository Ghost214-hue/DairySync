<?php
// config/Cors.php

// Buffer everything to prevent any accidental output
ob_start();

// Kill any previous output that could have broken headers
if (ob_get_level() > 1) {
    ob_end_clean();
    ob_start();
}

// Intercept OPTIONS preflight and die immediately
if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    ob_end_flush();
    exit(0);
}