<?php

declare(strict_types=1);

use App\App;

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

if ($argc !== 6) {
    fwrite(STDERR, "Usage: php scripts/create_staff.php <admin|wireman> <name> <email> <phone> <meter-number>\n");
    exit(1);
}

require_once __DIR__ . '/../src/App.php';

[$script, $role, $name, $email, $phone, $meterNumber] = $argv;
$password = readline('Password (minimum 10 characters): ');

try {
    (new App())->createStaff($role, $name, $email, $phone, $meterNumber, $password);
    fwrite(STDOUT, ucfirst($role) . " account created for {$email}.\n");
} catch (Throwable $exception) {
    fwrite(STDERR, 'Could not create staff account: ' . $exception->getMessage() . "\n");
    exit(1);
}
