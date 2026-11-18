<?php

declare(strict_types=1);

use App\App;

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require_once __DIR__ . '/../src/App.php';

try {
    (new App())->migrate(__DIR__ . '/../database/migrations');
    fwrite(STDOUT, "Database migrations completed.\n");
} catch (Throwable $exception) {
    fwrite(STDERR, 'Migration failed: ' . $exception->getMessage() . "\n");
    exit(1);
}
