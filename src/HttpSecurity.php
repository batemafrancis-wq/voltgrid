<?php

declare(strict_types=1);

namespace App;

final class HttpSecurity
{
    public static function applyHeaders(bool $isHttps): void
    {
        header('X-Content-Type-Options: nosniff');
        header('X-Frame-Options: DENY');
        header('Referrer-Policy: strict-origin-when-cross-origin');
        header('Permissions-Policy: camera=(), microphone=(), geolocation=(self)');
        header("Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; base-uri 'self'; frame-ancestors 'none'; form-action 'self'");
        header('Cross-Origin-Opener-Policy: same-origin');

        if ($isHttps) {
            header('Strict-Transport-Security: max-age=31536000; includeSubDomains');
        }
    }

    public static function clientIp(): string
    {
        $value = trim((string) ($_SERVER['REMOTE_ADDR'] ?? ''));
        if (filter_var($value, FILTER_VALIDATE_IP)) {
            return $value;
        }
        return '0.0.0.0';
    }
}
