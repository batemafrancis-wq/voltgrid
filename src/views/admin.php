<section class="view-panel" id="admin-overview">
    <div class="dashboard-header">
        <div>
            <p class="eyebrow">Operations</p>
            <h1>Administrator dashboard</h1>
            <p>Manage customer accounts, bills, complaints, and technician jobs.</p>
        </div>
    </div>

    <div class="workflow-steps" aria-label="Operations workflow">
        <div class="workflow-step"><span>1</span><strong>Issue and reconcile</strong><small>Manage customers and bills</small></div>
        <div class="workflow-step"><span>2</span><strong>Resolve complaints</strong><small>Update support status</small></div>
        <div class="workflow-step"><span>3</span><strong>Complete field work</strong><small>Assign and monitor jobs</small></div>
    </div>

    <div class="metrics-grid">
        <article class="metric-card">
            <div class="metric-header"><span>Customers</span><span class="metric-icon">01</span></div>
            <p class="metric-value"><?= e(count($viewData['customers'])) ?></p>
        </article>
        <article class="metric-card">
            <div class="metric-header"><span>Complaints</span><span class="metric-icon">02</span></div>
            <p class="metric-value"><?= e(count($viewData['complaints'])) ?></p>
        </article>
        <article class="metric-card">
            <div class="metric-header"><span>Unpaid bills</span><span class="metric-icon">03</span></div>
            <p class="metric-value"><?= e(count($viewData['unpaid_bills'])) ?></p>
        </article>
        <article class="metric-card">
            <div class="metric-header"><span>Assigned jobs</span><span class="metric-icon">04</span></div>
            <p class="metric-value"><?= e(count($viewData['jobs'])) ?></p>
        </article>
    </div>

    <div class="content-grid">
        <section class="table-panel" id="admin-customers" aria-labelledby="customers-heading">
            <h2 id="customers-heading">Customers</h2>
            <?php if (!$viewData['customers']): ?>
                <p class="empty-state">No customer accounts have registered yet.</p>
            <?php else: ?>
                <div class="table-wrapper">
                    <table>
                        <thead><tr><th>Business</th><th>Owner</th><th>Meter</th><th>Email</th><th>Account</th></tr></thead>
                        <tbody>
                            <?php foreach ($viewData['customers'] as $customer): ?>
                                <tr>
                                    <td><?= e($customer['business_name']) ?></td>
                                    <td><?= e($customer['owner_name']) ?></td>
                                    <td><?= e($customer['meter_number']) ?></td>
                                    <td><?= e($customer['email']) ?></td>
                                    <td><?= e($customer['account_status']) ?></td>
                                </tr>
                            <?php endforeach; ?>
                        </tbody>
                    </table>
                </div>
            <?php endif; ?>
        </section>

        <section class="summary-card" id="admin-bills" aria-labelledby="bill-create-heading">
            <h2 id="bill-create-heading">Create bill</h2>
            <?php if (!$viewData['customers']): ?>
                <p class="empty-state">A customer account is required before creating a bill.</p>
            <?php else: ?>
                <form method="post" action="index.php" class="form-grid">
                    <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>">
                    <input type="hidden" name="action" value="create_bill">
                    <div class="input-group">
                        <label for="bill-customer">Customer</label>
                        <select id="bill-customer" name="customer_id" required>
                            <?php foreach ($viewData['customers'] as $customer): ?>
                                <option value="<?= e($customer['user_id']) ?>"><?= e($customer['business_name']) ?></option>
                            <?php endforeach; ?>
                        </select>
                    </div>
                    <div class="input-group">
                        <label for="billing-period">Billing period</label>
                        <input id="billing-period" name="billing_period" maxlength="30" placeholder="June 2026" required>
                    </div>
                    <div class="form-grid two-col">
                        <div class="input-group">
                            <label for="units">Units (kWh)</label>
                            <input id="units" name="units_consumed" type="number" min="0.01" step="0.01" required>
                        </div>
                        <div class="input-group">
                            <label for="amount">Amount (UGX)</label>
                            <input id="amount" name="amount_due" type="number" min="1" step="1" required>
                        </div>
                    </div>
                    <div class="input-group">
                        <label for="due-date">Due date</label>
                        <input id="due-date" name="due_date" type="date" required>
                    </div>
                    <button class="primary-btn" type="submit">Create bill</button>
                </form>
            <?php endif; ?>
        </section>
    </div>

    <section class="table-panel section-spacing" id="admin-complaints" aria-labelledby="complaints-admin-heading">
        <h2 id="complaints-admin-heading">Service complaints</h2>
        <?php if (!$viewData['complaints']): ?>
            <p class="empty-state">No customer complaints to review.</p>
        <?php else: ?>
            <div class="table-wrapper">
                <table>
                    <thead><tr><th>Reference</th><th>Customer</th><th>Issue</th><th>Reported</th><th>Update status</th></tr></thead>
                    <tbody>
                        <?php foreach ($viewData['complaints'] as $complaint): ?>
                            <tr>
                                <td><?= e($complaint['complaint_id']) ?></td>
                                <td><?= e($complaint['business_name']) ?></td>
                                <td><?= e($complaint['issue_category']) ?></td>
                                <td><?= e($complaint['date_reported']) ?></td>
                                <td>
                                    <form method="post" action="index.php" class="inline-form">
                                        <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>">
                                        <input type="hidden" name="action" value="update_complaint">
                                        <input type="hidden" name="complaint_id" value="<?= e($complaint['complaint_id']) ?>">
                                        <select name="status" aria-label="Status for <?= e($complaint['complaint_id']) ?>">
                                            <?php foreach (['Pending', 'In Progress', 'Resolved'] as $status): ?>
                                                <option value="<?= e($status) ?>" <?= $complaint['status'] === $status ? 'selected' : '' ?>><?= e($status) ?></option>
                                            <?php endforeach; ?>
                                        </select>
                                        <input name="admin_note" maxlength="4000" placeholder="Optional note">
                                        <button class="action-btn" type="submit">Save</button>
                                    </form>
                                </td>
                            </tr>
                        <?php endforeach; ?>
                    </tbody>
                </table>
            </div>
        <?php endif; ?>
    </section>

    <div class="content-grid section-spacing">
        <section class="summary-card" aria-labelledby="job-create-heading">
            <h2 id="job-create-heading">Assign field job</h2>
            <?php if (!$viewData['customers'] || !$viewData['wiremen']): ?>
                <p class="empty-state">At least one customer and one active wireman account are needed to assign a job.</p>
            <?php else: ?>
                <form method="post" action="index.php" class="form-grid">
                    <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>">
                    <input type="hidden" name="action" value="create_job">
                    <div class="input-group">
                        <label for="job-customer">Customer</label>
                        <select id="job-customer" name="customer_id" required>
                            <?php foreach ($viewData['customers'] as $customer): ?>
                                <option value="<?= e($customer['user_id']) ?>"><?= e($customer['business_name']) ?></option>
                            <?php endforeach; ?>
                        </select>
                    </div>
                    <div class="input-group">
                        <label for="job-wireman">Assign wireman</label>
                        <select id="job-wireman" name="wireman_id" required>
                            <?php foreach ($viewData['wiremen'] as $wireman): ?>
                                <option value="<?= e($wireman['user_id']) ?>"><?= e($wireman['owner_name']) ?></option>
                            <?php endforeach; ?>
                        </select>
                    </div>
                    <div class="input-group">
                        <label for="job-issue">Issue</label>
                        <input id="job-issue" name="issue" maxlength="120" required>
                    </div>
                    <div class="input-group">
                        <label for="job-location">Location</label>
                        <input id="job-location" name="location" maxlength="180" required>
                    </div>
                    <div class="form-grid two-col">
                        <div class="input-group">
                            <label for="job-priority">Priority</label>
                            <select id="job-priority" name="priority">
                                <option>Routine</option><option>High</option><option>Urgent</option>
                            </select>
                        </div>
                        <div class="input-group">
                            <label for="job-time">Scheduled date and time</label>
                            <input id="job-time" name="scheduled_for" type="datetime-local" required>
                        </div>
                    </div>
                    <div class="input-group">
                        <label for="job-description">Details</label>
                        <textarea id="job-description" name="description" rows="3" maxlength="4000"></textarea>
                    </div>
                    <button class="primary-btn" type="submit">Assign job</button>
                </form>
            <?php endif; ?>
        </section>

        <section class="table-panel" aria-labelledby="staff-heading">
            <h2 id="staff-heading">Staff accounts</h2>
            <?php if (!$viewData['staff']): ?>
                <p class="empty-state">No staff accounts are configured.</p>
            <?php else: ?>
                <div class="table-wrapper">
                    <table>
                        <thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead>
                        <tbody>
                            <?php foreach ($viewData['staff'] as $staff): ?>
                                <tr>
                                    <td><?= e($staff['owner_name']) ?></td>
                                    <td><?= e($staff['email']) ?></td>
                                    <td><?= e(ucfirst($staff['role'])) ?></td>
                                </tr>
                            <?php endforeach; ?>
                        </tbody>
                    </table>
                </div>
            <?php endif; ?>
        </section>
    </div>

    <section class="table-panel section-spacing" id="admin-jobs" aria-labelledby="jobs-admin-heading">
        <h2 id="jobs-admin-heading">Field jobs</h2>
        <?php if (!$viewData['jobs']): ?>
            <p class="empty-state">No field jobs have been assigned.</p>
        <?php else: ?>
            <div class="table-wrapper">
                <table>
                    <thead><tr><th>Job</th><th>Customer</th><th>Wireman</th><th>Issue</th><th>Priority</th><th>Scheduled</th><th>Status</th></tr></thead>
                    <tbody>
                        <?php foreach ($viewData['jobs'] as $job): ?>
                            <tr>
                                <td><?= e($job['job_id']) ?></td>
                                <td><?= e($job['customer_name']) ?></td>
                                <td><?= e($job['wireman_name'] ?: 'Unassigned') ?></td>
                                <td><?= e($job['issue']) ?></td>
                                <td><?= e($job['priority']) ?></td>
                                <td><?= e($job['scheduled_for']) ?></td>
                                <td><?= e($job['status']) ?></td>
                            </tr>
                        <?php endforeach; ?>
                    </tbody>
                </table>
            </div>
        <?php endif; ?>
    </section>

    <section class="table-panel section-spacing" id="admin-audit" aria-labelledby="audit-heading">
        <h2 id="audit-heading">Audit trail</h2>
        <?php if (!$viewData['audit_events']): ?>
            <p class="empty-state">No audited activity has been recorded.</p>
        <?php else: ?>
            <div class="table-wrapper">
                <table>
                    <thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Entity</th><th>Source IP</th></tr></thead>
                    <tbody>
                        <?php foreach ($viewData['audit_events'] as $event): ?>
                            <tr>
                                <td><?= e($event['created_at']) ?></td>
                                <td><?= e($event['actor_name'] ?: 'System') ?></td>
                                <td><?= e($event['action']) ?></td>
                                <td><?= e($event['entity_type']) ?> <?= e($event['entity_id'] ?: '') ?></td>
                                <td><?= e($event['ip_address']) ?></td>
                            </tr>
                        <?php endforeach; ?>
                    </tbody>
                </table>
            </div>
        <?php endif; ?>
    </section>
</section>
