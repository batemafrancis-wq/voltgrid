<?php

declare(strict_types=1);

use App\Authorization;
use PHPUnit\Framework\TestCase;

final class AuthorizationTest extends TestCase
{
    public function testAdminHasAdministrativePermissions(): void
    {
        $admin = ['role' => 'admin'];

        self::assertTrue(Authorization::can($admin, 'bills.create'));
        self::assertTrue(Authorization::can($admin, 'audit.read'));
    }

    public function testCustomerCannotManageJobs(): void
    {
        $customer = ['role' => 'customer'];

        self::assertFalse(Authorization::can($customer, 'jobs.create'));
        self::assertFalse(Authorization::can($customer, 'jobs.update'));
    }

    public function testWiremanCanUpdateAssignedJobsOnlyThroughItsPermission(): void
    {
        $wireman = ['role' => 'wireman'];

        self::assertTrue(Authorization::can($wireman, 'jobs.update'));
        self::assertFalse(Authorization::can($wireman, 'bills.create'));
    }
}
