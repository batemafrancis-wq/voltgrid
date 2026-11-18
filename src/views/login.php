<section class="view-panel auth-grid">
    <div class="hero-panel">
        <p class="eyebrow">Electricity services, made simpler</p>
        <h1>Power your business with a clearer view.</h1>
        <p>Access bills, follow service requests, and coordinate field work from one portal for small businesses.</p>
        <div class="feature-list">
            <article class="feature-item">
                <div class="icon" aria-hidden="true">01</div>
                <h4>Billing</h4>
                <p>Review usage and outstanding invoices.</p>
            </article>
            <article class="feature-item">
                <div class="icon" aria-hidden="true">02</div>
                <h4>Support</h4>
                <p>Submit and follow up on supply issues.</p>
            </article>
            <article class="feature-item">
                <div class="icon" aria-hidden="true">03</div>
                <h4>Field service</h4>
                <p>Coordinate assigned technician visits.</p>
            </article>
        </div>
    </div>

    <div class="form-panel">
        <div class="form-header">
            <div>
                <p class="eyebrow">Welcome back</p>
                <h2>Sign in</h2>
            </div>
        </div>
        <form method="post" action="index.php" class="form-grid">
            <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>">
            <input type="hidden" name="action" value="login">
            <div class="input-group">
                <label for="email">Email address</label>
                <input id="email" name="email" type="email" autocomplete="username" required>
            </div>
            <div class="input-group">
                <label for="password">Password</label>
                <input id="password" name="password" type="password" autocomplete="current-password" required>
            </div>
            <button type="submit" class="primary-btn">Sign in securely</button>
            <p class="form-help">New customer? <a href="index.php?page=register">Create an account</a>.</p>
        </form>
    </div>
</section>
