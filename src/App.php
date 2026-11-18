<?php

declare(strict_types=1);

namespace App;

use PDO;
use RuntimeException;

final class App
{
    private PDO $pdo;
    private ?array $actor;
    private string $clientIp;
    private string $userAgent;

    public function __construct(?array $actor = null, ?string $clientIp = null, ?string $userAgent = null)
    {
        $host = getenv('DB_HOST') ?: '127.0.0.1';
        $database = getenv('DB_NAME') ?: 'electricity_db';
        $username = getenv('DB_USER') ?: 'root';
        $password = getenv('DB_PASSWORD') ?: '';
        $this->actor = $actor;
        $this->clientIp = $clientIp ?: '0.0.0.0';
        $this->userAgent = substr($userAgent ?: '', 0, 255);

        $this->pdo = new PDO(
            "mysql:host={$host};dbname={$database};charset=utf8mb4",
            $username,
            $password,
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]
        );
    }

    public function migrate(string $migrationDirectory): void
    {
        if (!is_dir($migrationDirectory)) {
            throw new RuntimeException('The migration directory could not be found.');
        }

        $this->pdo->exec(
            'CREATE TABLE IF NOT EXISTS schema_migrations (
                migration_name VARCHAR(190) PRIMARY KEY,
                applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB'
        );

        $files = glob(rtrim($migrationDirectory, DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . '*.sql');
        sort($files ?: []);

        foreach ($files as $file) {
            $name = basename($file);
            $exists = $this->pdo->prepare('SELECT 1 FROM schema_migrations WHERE migration_name = :name');
            $exists->execute(['name' => $name]);
            if ($exists->fetchColumn()) {
                continue;
            }

            $sql = (string) file_get_contents($file);
            $this->pdo->beginTransaction();
            try {
                foreach (array_filter(array_map('trim', explode(';', $sql))) as $statement) {
                    $this->pdo->exec($statement);
                }
                $this->pdo->prepare(
                    'INSERT INTO schema_migrations (migration_name) VALUES (:name)'
                )->execute(['name' => $name]);
                $this->pdo->commit();
            } catch (\Throwable $error) {
                if ($this->pdo->inTransaction()) {
                    $this->pdo->rollBack();
                }
                throw $error;
            }
        }
    }

    private function audit(
        string $action,
        string $entityType,
        ?string $entityId,
        ?array $oldValues = null,
        ?array $newValues = null
    ): void {
        $this->pdo->prepare(
            'INSERT INTO audit_logs
                (actor_user_id, action, entity_type, entity_id, old_values, new_values, ip_address, user_agent)
             VALUES
                (:actor_user_id, :action, :entity_type, :entity_id, :old_values, :new_values, :ip_address, :user_agent)'
        )->execute([
            'actor_user_id' => isset($this->actor['user_id']) ? (int) $this->actor['user_id'] : null,
            'action' => $action,
            'entity_type' => $entityType,
            'entity_id' => $entityId,
            'old_values' => $oldValues === null ? null : json_encode($oldValues, JSON_UNESCAPED_UNICODE),
            'new_values' => $newValues === null ? null : json_encode($newValues, JSON_UNESCAPED_UNICODE),
            'ip_address' => $this->clientIp,
            'user_agent' => $this->userAgent,
        ]);
    }

    public function auditEvents(int $limit = 100): array
    {
        $limit = max(1, min(1000, $limit));
        $statement = $this->pdo->query(
            'SELECT a.audit_id, a.actor_user_id, a.action, a.entity_type, a.entity_id,
                    a.old_values, a.new_values, a.ip_address, a.user_agent, a.created_at,
                    u.owner_name AS actor_name
             FROM audit_logs a
             LEFT JOIN users u ON u.user_id = a.actor_user_id
             ORDER BY a.created_at DESC, a.audit_id DESC
             LIMIT ' . $limit
        );
        return $statement->fetchAll();
    }

    public function login(string $email, string $password): ?array
    {
        $email = strtolower(trim($email));
        $recentAttempts = $this->pdo->prepare(
            'SELECT COUNT(*) FROM login_attempts
             WHERE email = :email AND successful = FALSE
               AND attempted_at >= (UTC_TIMESTAMP() - INTERVAL 15 MINUTE)'
        );
        $recentAttempts->execute(['email' => $email]);
        if ((int) $recentAttempts->fetchColumn() >= 5) {
            throw new RuntimeException('Too many failed login attempts. Try again later.');
        }

        $statement = $this->pdo->prepare(
            'SELECT user_id, business_name, owner_name, email, role, account_status, password_hash
             FROM users WHERE email = :email LIMIT 1'
        );
        $statement->execute(['email' => $email]);
        $user = $statement->fetch();

        if (!$user || $user['account_status'] !== 'Active' || !password_verify($password, $user['password_hash'])) {
            $this->pdo->prepare(
                'INSERT INTO login_attempts (email, ip_address, successful)
                 VALUES (:email, :ip_address, FALSE)'
            )->execute(['email' => $email, 'ip_address' => $this->clientIp]);
            return null;
        }

        $this->pdo->prepare(
            'INSERT INTO login_attempts (email, ip_address, successful)
             VALUES (:email, :ip_address, TRUE)'
        )->execute(['email' => $email, 'ip_address' => $this->clientIp]);

        unset($user['password_hash']);
        $user['user_id'] = (int) $user['user_id'];
        $this->actor = ['user_id' => $user['user_id']];
        $this->audit('auth.login.success', 'user', (string) $user['user_id']);

        return $user;
    }

    public function registerCustomer(array $input): array
    {
        $businessName = trim((string) ($input['business_name'] ?? ''));
        $ownerName = trim((string) ($input['owner_name'] ?? ''));
        $businessType = trim((string) ($input['business_type'] ?? 'Retail Shop'));
        $meterNumber = trim((string) ($input['meter_number'] ?? ''));
        $email = strtolower(trim((string) ($input['email'] ?? '')));
        $phone = trim((string) ($input['phone'] ?? ''));
        $password = (string) ($input['password'] ?? '');
        $validTypes = ['Retail Shop', 'Salon', 'Restaurant', 'Other'];

        if ($businessName === '' || $ownerName === '' || $meterNumber === '' || $phone === '') {
            throw new RuntimeException('Please complete all required fields.');
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throw new RuntimeException('Enter a valid email address.');
        }
        if (strlen($password) < 10) {
            throw new RuntimeException('Password must be at least 10 characters long.');
        }
        if (!in_array($businessType, $validTypes, true)) {
            throw new RuntimeException('Choose a valid business type.');
        }

        $statement = $this->pdo->prepare(
            'INSERT INTO users
                (business_name, owner_name, business_type, meter_number, email, phone, password_hash, role)
             VALUES
                (:business_name, :owner_name, :business_type, :meter_number, :email, :phone, :password_hash, "customer")'
        );
        $statement->execute([
            'business_name' => $businessName,
            'owner_name' => $ownerName,
            'business_type' => $businessType,
            'meter_number' => $meterNumber,
            'email' => $email,
            'phone' => $phone,
            'password_hash' => password_hash($password, PASSWORD_DEFAULT),
        ]);

        $this->actor = [
            'user_id' => (int) $this->pdo->lastInsertId(),
        ];
        $this->audit(
            'customer.registered',
            'customer',
            (string) $this->actor['user_id'],
            null,
            ['email' => $email, 'business_name' => $businessName]
        );

        return [
            'user_id' => (int) $this->pdo->lastInsertId(),
            'business_name' => $businessName,
            'owner_name' => $ownerName,
            'email' => $email,
            'role' => 'customer',
            'account_status' => 'Active',
        ];
    }

    public function createStaff(string $role, string $ownerName, string $email, string $phone, string $meterNumber, string $password): void
    {
        if (!in_array($role, ['admin', 'wireman'], true)) {
            throw new RuntimeException('Staff role must be admin or wireman.');
        }
        if (trim($ownerName) === '' || trim($phone) === '' || trim($meterNumber) === '') {
            throw new RuntimeException('Name, phone number, and meter number are required.');
        }
        $email = strtolower(trim($email));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throw new RuntimeException('Enter a valid email address.');
        }
        if (strlen($password) < 10) {
            throw new RuntimeException('Password must be at least 10 characters long.');
        }

        $this->pdo->prepare(
            'INSERT INTO users
                (business_name, owner_name, business_type, meter_number, email, phone, password_hash, role)
             VALUES
                (:business_name, :owner_name, "Other", :meter_number, :email, :phone, :password_hash, :role)'
        )->execute([
            'business_name' => ucfirst($role) . ' account',
            'owner_name' => trim($ownerName),
            'meter_number' => trim($meterNumber),
            'email' => $email,
            'phone' => trim($phone),
            'password_hash' => password_hash($password, PASSWORD_DEFAULT),
            'role' => $role,
        ]);
        $newUserId = (int) $this->pdo->lastInsertId();
        $this->audit(
            'staff.created',
            'staff',
            (string) $newUserId,
            null,
            ['email' => $email, 'role' => $role]
        );
    }

    public function customerDashboard(int $customerId): array
    {
        $userStatement = $this->pdo->prepare(
            'SELECT user_id, business_name, owner_name, business_type, meter_number, email, phone
             FROM users WHERE user_id = :user_id AND role = "customer"'
        );
        $userStatement->execute(['user_id' => $customerId]);
        $user = $userStatement->fetch();
        if (!$user) {
            throw new RuntimeException('Customer account not found.');
        }

        $bills = $this->pdo->prepare(
            'SELECT bill_id, billing_period, units_consumed, amount_due, due_date, status
             FROM bills WHERE customer_id = :customer_id ORDER BY due_date DESC'
        );
        $bills->execute(['customer_id' => $customerId]);

        $complaints = $this->pdo->prepare(
            'SELECT complaint_id, issue_category, description, status, admin_note, date_reported
             FROM complaints WHERE customer_id = :customer_id ORDER BY date_reported DESC'
        );
        $complaints->execute(['customer_id' => $customerId]);

        $billRows = $bills->fetchAll();

        return [
            'user' => $user,
            'bills' => $billRows,
            'complaints' => $complaints->fetchAll(),
            'outstanding' => array_sum(array_map(
                static fn (array $bill): float => $bill['status'] === 'Unpaid' ? (float) $bill['amount_due'] : 0.0,
                $billRows
            )),
        ];
    }

    public function adminDashboard(): array
    {
        return [
            'customers' => $this->pdo->query(
                'SELECT user_id, business_name, owner_name, email, meter_number, account_status
                 FROM users WHERE role = "customer" ORDER BY business_name'
            )->fetchAll(),
            'staff' => $this->pdo->query(
                'SELECT user_id, business_name, owner_name, email, role
                 FROM users WHERE role IN ("admin", "wireman") ORDER BY role, owner_name'
            )->fetchAll(),
            'complaints' => $this->pdo->query(
                'SELECT c.complaint_id, c.issue_category, c.description, c.status, c.date_reported,
                        u.business_name
                 FROM complaints c
                 JOIN users u ON u.user_id = c.customer_id
                 ORDER BY c.date_reported DESC'
            )->fetchAll(),
            'jobs' => $this->pdo->query(
                'SELECT j.job_id, j.issue, j.location, j.priority, j.scheduled_for, j.status,
                        customer.business_name AS customer_name, staff.owner_name AS wireman_name
                 FROM jobs j
                 JOIN users customer ON customer.user_id = j.customer_id
                 LEFT JOIN users staff ON staff.user_id = j.wireman_id
                 ORDER BY j.scheduled_for DESC'
            )->fetchAll(),
            'unpaid_bills' => $this->pdo->query(
                'SELECT b.bill_id, b.billing_period, b.amount_due, b.due_date, u.business_name
                 FROM bills b JOIN users u ON u.user_id = b.customer_id
                 WHERE b.status = "Unpaid" ORDER BY b.due_date'
            )->fetchAll(),
            'wiremen' => $this->pdo->query(
                'SELECT user_id, owner_name FROM users WHERE role = "wireman" AND account_status = "Active"
                 ORDER BY owner_name'
            )->fetchAll(),
            'audit_events' => $this->auditEvents(50),
        ];
    }

    public function wiremanJobs(int $wiremanId): array
    {
        $statement = $this->pdo->prepare(
            'SELECT j.job_id, j.issue, j.location, j.priority, j.scheduled_for, j.status, j.description,
                    customer.business_name AS customer_name
             FROM jobs j
             JOIN users customer ON customer.user_id = j.customer_id
             WHERE j.wireman_id = :wireman_id
             ORDER BY j.scheduled_for'
        );
        $statement->execute(['wireman_id' => $wiremanId]);

        return $statement->fetchAll();
    }

    public function submitComplaint(int $customerId, array $input): void
    {
        $category = trim((string) ($input['category'] ?? ''));
        $description = trim((string) ($input['description'] ?? ''));
        if ($category === '' || $description === '') {
            throw new RuntimeException('Provide a category and description for the issue.');
        }

        $complaintId = 'TKT-' . strtoupper(bin2hex(random_bytes(4)));
        $this->pdo->prepare(
            'INSERT INTO complaints (complaint_id, customer_id, issue_category, description)
             VALUES (:complaint_id, :customer_id, :category, :description)'
        )->execute([
            'complaint_id' => $complaintId,
            'customer_id' => $customerId,
            'category' => $category,
            'description' => $description,
        ]);
        $this->audit(
            'complaint.created',
            'complaint',
            $complaintId,
            null,
            ['customer_id' => $customerId, 'issue_category' => $category]
        );
    }

    public function recordDemoPayment(int $customerId, array $input): void
    {
        $billId = trim((string) ($input['bill_id'] ?? ''));
        $this->pdo->beginTransaction();
        try {
            $statement = $this->pdo->prepare(
                'SELECT amount_due, status FROM bills
                 WHERE bill_id = :bill_id AND customer_id = :customer_id FOR UPDATE'
            );
            $statement->execute(['bill_id' => $billId, 'customer_id' => $customerId]);
            $bill = $statement->fetch();

            if (!$bill || $bill['status'] !== 'Unpaid') {
                throw new RuntimeException('That unpaid bill was not found.');
            }

            $this->pdo->prepare(
                'INSERT INTO payments (bill_id, amount_paid, payment_method, transaction_reference, payment_status)
                 VALUES (:bill_id, :amount, "Demo only", :reference, "demo")'
            )->execute([
                'bill_id' => $billId,
                'amount' => $bill['amount_due'],
                'reference' => 'DEMO-' . strtoupper(bin2hex(random_bytes(5))),
            ]);
            $this->pdo->prepare('UPDATE bills SET status = "Paid" WHERE bill_id = :bill_id')
                ->execute(['bill_id' => $billId]);
            $this->audit(
                'payment.recorded_demo',
                'payment',
                $billId,
                ['status' => 'Unpaid'],
                ['status' => 'Paid', 'amount' => (float) $bill['amount_due']]
            );
            $this->pdo->commit();
        } catch (\Throwable $error) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }
            throw $error;
        }
    }

    public function createBill(array $input): void
    {
        $customerId = filter_var($input['customer_id'] ?? null, FILTER_VALIDATE_INT);
        $period = trim((string) ($input['billing_period'] ?? ''));
        $units = filter_var($input['units_consumed'] ?? null, FILTER_VALIDATE_FLOAT);
        $amount = filter_var($input['amount_due'] ?? null, FILTER_VALIDATE_FLOAT);
        $dueDate = trim((string) ($input['due_date'] ?? ''));

        if (!$customerId || $period === '' || $units === false || $units <= 0 || $amount === false || $amount <= 0) {
            throw new RuntimeException('Enter a valid customer, billing period, unit count, and amount.');
        }
        $date = \DateTimeImmutable::createFromFormat('!Y-m-d', $dueDate);
        if (!$date || $date->format('Y-m-d') !== $dueDate) {
            throw new RuntimeException('Enter a valid bill due date.');
        }
        $customer = $this->pdo->prepare('SELECT 1 FROM users WHERE user_id = :user_id AND role = "customer"');
        $customer->execute(['user_id' => $customerId]);
        if (!$customer->fetchColumn()) {
            throw new RuntimeException('Choose a valid customer account.');
        }

        $billId = 'INV-' . date('Ymd') . '-' . strtoupper(bin2hex(random_bytes(2)));
        $this->pdo->prepare(
            'INSERT INTO bills (bill_id, customer_id, billing_period, units_consumed, amount_due, due_date)
             VALUES (:bill_id, :customer_id, :period, :units, :amount, :due_date)'
        )->execute([
            'bill_id' => $billId,
            'customer_id' => $customerId,
            'period' => $period,
            'units' => $units,
            'amount' => $amount,
            'due_date' => $dueDate,
        ]);
        $this->audit(
            'bill.created',
            'bill',
            $billId,
            null,
            ['customer_id' => $customerId, 'billing_period' => $period, 'amount_due' => $amount]
        );
    }

    public function updateComplaintStatus(array $input): void
    {
        $complaintId = trim((string) ($input['complaint_id'] ?? ''));
        $status = trim((string) ($input['status'] ?? ''));
        $note = trim((string) ($input['admin_note'] ?? ''));

        if (!in_array($status, ['Pending', 'In Progress', 'Resolved'], true)) {
            throw new RuntimeException('Choose a valid complaint status.');
        }

        $exists = $this->pdo->prepare('SELECT 1 FROM complaints WHERE complaint_id = :complaint_id');
        $exists->execute(['complaint_id' => $complaintId]);
        if (!$exists->fetchColumn()) {
            throw new RuntimeException('The complaint could not be found.');
        }

        $this->pdo->prepare(
            'UPDATE complaints SET status = :status, admin_note = :note WHERE complaint_id = :complaint_id'
        )->execute(['status' => $status, 'note' => $note, 'complaint_id' => $complaintId]);
        $this->audit(
            'complaint.updated',
            'complaint',
            $complaintId,
            null,
            ['status' => $status, 'admin_note' => $note]
        );
    }

    public function createJob(array $input): void
    {
        $customerId = filter_var($input['customer_id'] ?? null, FILTER_VALIDATE_INT);
        $wiremanId = filter_var($input['wireman_id'] ?? null, FILTER_VALIDATE_INT);
        $issue = trim((string) ($input['issue'] ?? ''));
        $location = trim((string) ($input['location'] ?? ''));
        $priority = trim((string) ($input['priority'] ?? 'Routine'));
        $scheduledFor = trim((string) ($input['scheduled_for'] ?? ''));

        if (!$customerId || !$wiremanId || $issue === '' || $location === '') {
            throw new RuntimeException('Complete all required job details.');
        }
        if (!in_array($priority, ['Routine', 'High', 'Urgent'], true)) {
            throw new RuntimeException('Choose a valid job priority.');
        }
        $date = \DateTimeImmutable::createFromFormat('!Y-m-d\TH:i', $scheduledFor);
        if (!$date || $date->format('Y-m-d\TH:i') !== $scheduledFor) {
            throw new RuntimeException('Enter a valid job date and time.');
        }
        $assignment = $this->pdo->prepare(
            'SELECT
                SUM(role = "customer" AND user_id = :customer_id) AS valid_customer,
                SUM(role = "wireman" AND account_status = "Active" AND user_id = :wireman_id) AS valid_wireman
             FROM users'
        );
        $assignment->execute(['customer_id' => $customerId, 'wireman_id' => $wiremanId]);
        $validAssignment = $assignment->fetch();
        if (!$validAssignment || !(int) $validAssignment['valid_customer'] || !(int) $validAssignment['valid_wireman']) {
            throw new RuntimeException('Choose a valid customer and active wireman.');
        }

        $jobId = 'JOB-' . strtoupper(bin2hex(random_bytes(4)));
        $this->pdo->prepare(
            'INSERT INTO jobs (job_id, customer_id, wireman_id, issue, location, priority, scheduled_for, description)
             VALUES (:job_id, :customer_id, :wireman_id, :issue, :location, :priority, :scheduled_for, :description)'
        )->execute([
            'job_id' => $jobId,
            'customer_id' => $customerId,
            'wireman_id' => $wiremanId,
            'issue' => $issue,
            'location' => $location,
            'priority' => $priority,
            'scheduled_for' => $date->format('Y-m-d H:i:s'),
            'description' => trim((string) ($input['description'] ?? '')),
        ]);
        $this->audit(
            'job.created',
            'job',
            $jobId,
            null,
            ['customer_id' => $customerId, 'wireman_id' => $wiremanId, 'priority' => $priority]
        );
    }

    public function updateJobStatus(int $wiremanId, array $input): void
    {
        $jobId = trim((string) ($input['job_id'] ?? ''));
        $status = trim((string) ($input['status'] ?? ''));
        if (!in_array($status, ['Assigned', 'Accepted', 'Completed'], true)) {
            throw new RuntimeException('Choose a valid job status.');
        }

        $statement = $this->pdo->prepare(
            'UPDATE jobs SET status = :status WHERE job_id = :job_id AND wireman_id = :wireman_id'
        );
        $statement->execute(['status' => $status, 'job_id' => $jobId, 'wireman_id' => $wiremanId]);
        if ($statement->rowCount() === 0) {
            throw new RuntimeException('The assigned job could not be updated.');
        }
        $this->audit(
            'job.status_updated',
            'job',
            $jobId,
            null,
            ['status' => $status]
        );
    }
}
