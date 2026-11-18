<section class="view-panel auth-grid">
    <div class="hero-panel">
        <p class="eyebrow">VoltGrid customer account</p>
        <h1>Bring your electricity services into one place.</h1>
        <p>Register your business to review bills and submit service requests. Administrator and wireman accounts are created separately.</p>
        <div class="feature-list">
            <article class="feature-item">
                <div class="icon" aria-hidden="true">01</div>
                <h4>Business profile</h4>
                <p>Keep contact and meter details together.</p>
            </article>
            <article class="feature-item">
                <div class="icon" aria-hidden="true">02</div>
                <h4>Bill history</h4>
                <p>See invoices and their payment status.</p>
            </article>
            <article class="feature-item">
                <div class="icon" aria-hidden="true">03</div>
                <h4>Service support</h4>
                <p>Send a fault report to the operations team.</p>
            </article>
        </div>
    </div>

    <div class="form-panel">
        <div class="form-header">
            <div>
                <p class="eyebrow">Customer registration</p>
                <h2>Create account</h2>
            </div>
        </div>
        <form method="post" action="index.php" class="form-grid">
            <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>">
            <input type="hidden" name="action" value="register">
            <div class="form-grid two-col">
                <div class="input-group">
                    <label for="business-name">Business name</label>
                    <input id="business-name" name="business_name" maxlength="120" required>
                </div>
                <div class="input-group">
                    <label for="owner-name">Owner name</label>
                    <input id="owner-name" name="owner_name" maxlength="100" required>
                </div>
            </div>
            <div class="form-grid two-col">
                <div class="input-group">
                    <label for="business-type">Business type</label>
                    <select id="business-type" name="business_type" required>
                        <option>Retail Shop</option>
                        <option>Salon</option>
                        <option>Restaurant</option>
                        <option>Other</option>
                    </select>
                </div>
                <div class="input-group">
                    <label for="meter-number">Meter number</label>
                    <input id="meter-number" name="meter_number" maxlength="30" required>
                </div>
            </div>
            <div class="input-group">
                <label for="register-email">Email address</label>
                <input id="register-email" name="email" type="email" autocomplete="email" maxlength="190" required>
            </div>
            <div class="input-group">
                <label for="phone">Phone number</label>
                <input id="phone" name="phone" type="tel" maxlength="25" required>
            </div>
            <div class="input-group">
                <label for="register-password">Password</label>
                <input id="register-password" name="password" type="password" autocomplete="new-password" minlength="10" required>
                <span class="field-hint">Use at least 10 characters.</span>
            </div>
            <button type="submit" class="primary-btn">Create customer account</button>
            <p class="form-help">Already registered? <a href="index.php?page=login">Sign in</a>.</p>
        </form>
    </div>
</section>
