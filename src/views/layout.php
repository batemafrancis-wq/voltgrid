<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#102442">
    <title>VoltGrid UG — Electricity Supply Portal</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="assets/styles.css">
</head>
<body>
    <a class="skip-link" href="#main-content">Skip to main content</a>
    <div class="app-shell">
        <div class="topbar">
            <div class="brand-block">
                <span class="status-badge">VOLTGRID UG</span>
                <span class="meta-text">Business electricity supply portal</span>
            </div>
            <?php if ($user): ?>
                <form method="post" action="index.php" class="logout-form">
                    <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>">
                    <input type="hidden" name="action" value="logout">
                    <button class="secondary-btn" type="submit">Sign out</button>
                </form>
            <?php else: ?>
                <nav class="auth-nav" aria-label="Account">
                    <a href="index.php?page=login">Sign in</a>
                    <a href="index.php?page=register">Create account</a>
                </nav>
            <?php endif; ?>
        </div>

        <header class="main-header">
            <a class="brand" href="index.php" aria-label="VoltGrid home">
                <span class="brand-mark">V</span>
                <span>
                    <span class="brand-row">
                        <span class="brand-name">VoltGrid<span>UG</span></span>
                        <span class="brand-pill">SME utility portal</span>
                    </span>
                    <span class="brand-subtitle">Small-business electricity services</span>
                </span>
            </a>
            <?php if ($user): ?>
                <div class="user-chip">
                    <span class="user-avatar"><?= e(strtoupper(substr((string) ($user['owner_name'] ?? 'VG'), 0, 1))) ?></span>
                    <span class="user-meta">
                        <strong><?= e($user['business_name'] ?? $user['owner_name']) ?></strong>
                        <span><?= e(ucfirst((string) $user['role'])) ?> portal</span>
                    </span>
                </div>
            <?php endif; ?>
        </header>

        <?php if ($user): ?>
            <nav class="role-navigation" aria-label="<?= e(ucfirst((string) $user['role'])) ?> navigation">
                <?php if ($user['role'] === 'customer'): ?>
                    <a href="#customer-overview">Overview</a>
                    <a href="#customer-bills">Bills</a>
                    <a href="#customer-complaints">Complaints</a>
                    <a href="#customer-report">Report issue</a>
                <?php elseif ($user['role'] === 'wireman'): ?>
                    <a href="#wireman-overview">Assigned jobs</a>
                    <a href="#wireman-active">Active work</a>
                    <a href="#wireman-completed">Completed work</a>
                <?php else: ?>
                    <a href="#admin-overview">Overview</a>
                    <a href="#admin-customers">Customers</a>
                    <a href="#admin-bills">Bills</a>
                    <a href="#admin-complaints">Complaints</a>
                    <a href="#admin-jobs">Field jobs</a>
                    <a href="#admin-audit">Audit</a>
                <?php endif; ?>
            </nav>
        <?php endif; ?>

        <main class="content" id="main-content">
            <?php if ($notice): ?>
                <div class="notice notice-<?= e($notice['type']) ?>" role="status"><?= e($notice['message']) ?></div>
            <?php endif; ?>
            <?php if ($errorMessage): ?>
                <div class="notice notice-error" role="alert"><?= e($errorMessage) ?></div>
            <?php endif; ?>
            <?= $content ?>
        </main>

        <footer class="site-footer">
            <span>VoltGrid UG · Small-Scale Business Electricity Supply System</span>
            <span>Secure server-rendered PHP application</span>
        </footer>
    </div>
</body>
</html>
