<?php

declare(strict_types=1);

use App\App;
use App\Authorization;
use App\HttpSecurity;

$isHttps = isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
HttpSecurity::applyHeaders($isHttps);
session_set_cookie_params([
    'httponly' => true,
    'secure' => $isHttps,
    'samesite' => 'Lax',
]);
session_start();

require_once __DIR__ . '/../src/App.php';
require_once __DIR__ . '/../src/Authorization.php';
require_once __DIR__ . '/../src/HttpSecurity.php';

function e(mixed $value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function redirect(string $location = 'index.php'): never
{
    header('Location: ' . $location, true, 303);
    exit;
}

function flash(string $message, string $type = 'success'): void
{
    $_SESSION['flash'] = ['message' => $message, 'type' => $type];
}

function requireRole(array $user, string $role): void
{
    Authorization::requireRole($user, $role);
}

if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

$user = $_SESSION['user'] ?? null;
$page = 'login';
$viewData = [];
$errorMessage = null;

try {
    $app = new App(
        $user,
        HttpSecurity::clientIp(),
        (string) ($_SERVER['HTTP_USER_AGENT'] ?? '')
    );

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $submittedToken = (string) ($_POST['csrf_token'] ?? '');
        if (!hash_equals((string) $_SESSION['csrf_token'], $submittedToken)) {
            http_response_code(419);
            throw new RuntimeException('Your form session expired. Please reload and try again.');
        }

        $action = (string) ($_POST['action'] ?? '');

        switch ($action) {
            case 'login':
                $authenticatedUser = $app->login(
                    (string) ($_POST['email'] ?? ''),
                    (string) ($_POST['password'] ?? '')
                );
                if (!$authenticatedUser) {
                    throw new RuntimeException('Email, password, or account status is invalid.');
                }
                session_regenerate_id(true);
                $_SESSION['user'] = $authenticatedUser;
                $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
                flash('Signed in successfully.');
                redirect();

            case 'register':
                try {
                    $newUser = $app->registerCustomer($_POST);
                } catch (PDOException $exception) {
                    if ($exception->getCode() === '23000') {
                        throw new RuntimeException('That email address or meter number is already registered.');
                    }
                    throw $exception;
                }
                session_regenerate_id(true);
                $_SESSION['user'] = $newUser;
                $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
                flash('Your customer account has been created.');
                redirect();

            case 'logout':
                $_SESSION = [];
                if (ini_get('session.use_cookies')) {
                    $cookie = session_get_cookie_params();
                    setcookie(session_name(), '', time() - 42000, $cookie['path'], $cookie['domain'], $cookie['secure'], $cookie['httponly']);
                }
                session_destroy();
                redirect('index.php?page=login');

            case 'submit_complaint':
                Authorization::requirePermission($user, 'complaints.create');
                $app->submitComplaint((int) $user['user_id'], $_POST);
                flash('Your service complaint has been submitted.');
                redirect();

            case 'demo_payment':
                Authorization::requirePermission($user, 'payments.create');
                $app->recordDemoPayment((int) $user['user_id'], $_POST);
                flash('Demo payment recorded. No money was transferred.');
                redirect();

            case 'create_bill':
                Authorization::requirePermission($user, 'bills.create');
                $app->createBill($_POST);
                flash('Bill created.');
                redirect();

            case 'update_complaint':
                Authorization::requirePermission($user, 'complaints.update');
                $app->updateComplaintStatus($_POST);
                flash('Complaint updated.');
                redirect();

            case 'create_job':
                Authorization::requirePermission($user, 'jobs.create');
                $app->createJob($_POST);
                flash('Job assigned to the wireman.');
                redirect();

            case 'update_job':
                Authorization::requirePermission($user, 'jobs.update');
                $app->updateJobStatus((int) $user['user_id'], $_POST);
                flash('Job status updated.');
                redirect();

            default:
                throw new RuntimeException('Unknown form action.');
        }
    }

    $user = $_SESSION['user'] ?? null;
    if (!$user) {
        $requestedPage = (string) ($_GET['page'] ?? 'login');
        $page = $requestedPage === 'register' ? 'register' : 'login';
    } elseif ($user['role'] === 'customer') {
        $page = 'customer';
        $viewData = $app->customerDashboard((int) $user['user_id']);
    } elseif ($user['role'] === 'wireman') {
        $page = 'wireman';
        $viewData = ['jobs' => $app->wiremanJobs((int) $user['user_id'])];
    } elseif ($user['role'] === 'admin') {
        $page = 'admin';
        $viewData = $app->adminDashboard();
    } else {
        throw new RuntimeException('This account has an unsupported role.');
    }
} catch (RuntimeException $exception) {
    if (str_contains($exception->getMessage(), 'permission')) {
        http_response_code(403);
    }
    $errorMessage = $exception->getMessage();
} catch (PDOException $exception) {
    error_log('VoltGrid database error: ' . $exception->getMessage());
    $errorMessage = 'Database connection failed. Check your MySQL settings and confirm database/schema.sql has been imported.';
} catch (Throwable $exception) {
    error_log('VoltGrid application error: ' . $exception->getMessage());
    $errorMessage = 'The request could not be completed. Please try again.';
}

$user = $_SESSION['user'] ?? null;
$notice = $_SESSION['flash'] ?? null;
unset($_SESSION['flash']);

ob_start();
require __DIR__ . '/../src/views/' . $page . '.php';
$content = (string) ob_get_clean();
require __DIR__ . '/../src/views/layout.php';
