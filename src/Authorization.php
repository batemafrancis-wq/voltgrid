<?php

declare(strict_types=1);

namespace App;

use RuntimeException;

final class Authorization
{
    private const PERMISSIONS = [
        'customer' => [
            'dashboard.read',
            'bills.read',
            'complaints.create',
            'complaints.read',
            'payments.create',
        ],
        'wireman' => [
            'dashboard.read',
            'jobs.read',
            'jobs.update',
        ],
        'admin' => [
            'dashboard.read',
            'customers.read',
            'customers.manage',
            'bills.create',
            'complaints.read',
            'complaints.update',
            'jobs.create',
            'jobs.read',
            'staff.read',
            'staff.manage',
            'audit.read',
        ],
    ];

    public static function requireRole(?array $user, string $role): void
    {
        if (!$user || ($user['role'] ?? null) !== $role) {
            throw new RuntimeException('You do not have permission to perform that action.');
        }
    }

    public static function requirePermission(?array $user, string $permission): void
    {
        $role = $user['role'] ?? null;
        if (!is_string($role) || !in_array($permission, self::PERMISSIONS[$role] ?? [], true)) {
            throw new RuntimeException('You do not have permission to perform that action.');
        }
    }

    public static function can(?array $user, string $permission): bool
    {
        $role = $user['role'] ?? null;
        return is_string($role) && in_array($permission, self::PERMISSIONS[$role] ?? [], true);
    }
}
