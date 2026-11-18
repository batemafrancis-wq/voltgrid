<section class="view-panel" id="customer-overview">
    <div class="dashboard-header">
        <div>
            <p class="eyebrow">Customer account</p>
            <h1>Welcome, <?= e($viewData['user']['owner_name']) ?></h1>
            <p><?= e($viewData['user']['business_name']) ?> · Meter <?= e($viewData['user']['meter_number']) ?></p>
        </div>
        <div class="metric-card compact-metric">
            <span class="metric-label">Outstanding balance</span>
            <strong class="metric-value">UGX <?= e(number_format((float) $viewData['outstanding'])) ?></strong>
        </div>
    </div>

    <div class="workflow-steps" aria-label="Customer workflow">
        <div class="workflow-step">
            <span>1</span>
            <strong>Review bill</strong>
            <small>Check usage and due date</small>
        </div>
        <div class="workflow-step">
            <span>2</span>
            <strong>Pay or report</strong>
            <small>Resolve billing or service issues</small>
        </div>
        <div class="workflow-step">
            <span>3</span>
            <strong>Track to completion</strong>
            <small>Follow complaint status</small>
        </div>
    </div>

    <div class="content-grid">
        <section class="table-panel" id="customer-bills" aria-labelledby="bills-heading">
            <h2 id="bills-heading">Bills</h2>
            <?php if (!$viewData['bills']): ?>
                <p class="empty-state">There are no bills on this account yet.</p>
            <?php else: ?>
                <div class="table-wrapper">
                    <table>
                        <thead>
                            <tr><th>Period</th><th>Units</th><th>Amount</th><th>Due</th><th>Status</th><th>Action</th></tr>
                        </thead>
                        <tbody>
                            <?php foreach ($viewData['bills'] as $bill): ?>
                                <tr>
                                    <td><?= e($bill['billing_period']) ?></td>
                                    <td><?= e($bill['units_consumed']) ?> kWh</td>
                                    <td>UGX <?= e(number_format((float) $bill['amount_due'])) ?></td>
                                    <td><?= e($bill['due_date']) ?></td>
                                    <td><span class="badge <?= $bill['status'] === 'Paid' ? 'badge-success' : 'badge-warning' ?>"><?= e($bill['status']) ?></span></td>
                                    <td>
                                        <?php if ($bill['status'] === 'Unpaid'): ?>
                                            <form method="post" action="index.php" class="inline-form">
                                                <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>">
                                                <input type="hidden" name="action" value="demo_payment">
                                                <input type="hidden" name="bill_id" value="<?= e($bill['bill_id']) ?>">
                                                <button class="action-btn" type="submit">Record demo payment</button>
                                            </form>
                                        <?php else: ?>
                                            <span class="muted-text">—</span>
                                        <?php endif; ?>
                                    </td>
                                </tr>
                            <?php endforeach; ?>
                        </tbody>
                    </table>
                </div>
                <p class="field-hint">Demo payment only: this records a test transaction and does not transfer money.</p>
            <?php endif; ?>
        </section>

        <section class="summary-card" id="customer-report" aria-labelledby="complaint-form-heading">
            <h2 id="complaint-form-heading">Report a service issue</h2>
            <form method="post" action="index.php" class="form-grid">
                <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>">
                <input type="hidden" name="action" value="submit_complaint">
                <div class="input-group">
                    <label for="category">Issue category</label>
                    <select id="category" name="category" required>
                        <option value="">Select a category</option>
                        <option>Power outage</option>
                        <option>Voltage fluctuation</option>
                        <option>Meter issue</option>
                        <option>Billing discrepancy</option>
                        <option>Other</option>
                    </select>
                </div>
                <div class="input-group">
                    <label for="description">Description</label>
                    <textarea id="description" name="description" rows="4" maxlength="4000" required></textarea>
                </div>
                <button class="primary-btn" type="submit">Submit complaint</button>
            </form>
        </section>
    </div>

    <section class="table-panel section-spacing" id="customer-complaints" aria-labelledby="complaints-heading">
        <h2 id="complaints-heading">Service requests</h2>
        <?php if (!$viewData['complaints']): ?>
            <p class="empty-state">No service requests have been submitted.</p>
        <?php else: ?>
            <div class="table-wrapper">
                <table>
                    <thead><tr><th>Reference</th><th>Issue</th><th>Reported</th><th>Status</th><th>Support note</th></tr></thead>
                    <tbody>
                        <?php foreach ($viewData['complaints'] as $complaint): ?>
                            <tr>
                                <td><?= e($complaint['complaint_id']) ?></td>
                                <td><?= e($complaint['issue_category']) ?></td>
                                <td><?= e($complaint['date_reported']) ?></td>
                                <td><span class="badge <?= $complaint['status'] === 'Resolved' ? 'badge-success' : 'badge-warning' ?>"><?= e($complaint['status']) ?></span></td>
                                <td><?= e($complaint['admin_note'] ?: 'Awaiting review') ?></td>
                            </tr>
                        <?php endforeach; ?>
                    </tbody>
                </table>
            </div>
        <?php endif; ?>
    </section>
</section>
