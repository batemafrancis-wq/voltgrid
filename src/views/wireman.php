<section class="view-panel" id="wireman-overview">
    <div class="dashboard-header">
        <div>
            <p class="eyebrow">Field services</p>
            <h1>Assigned jobs</h1>
            <p>Review and update jobs assigned to your account.</p>
        </div>

        <?php
            $activeJobs = 0;
            $completedJobs = 0;
            foreach ($viewData['jobs'] as $job) {
                if ($job['status'] === 'Completed') {
                    $completedJobs++;
                } else {
                    $activeJobs++;
                }
            }
        ?>
        <div class="metrics-grid wireman-metrics">
            <article class="metric-card">
                <div class="metric-header"><span>Total assigned</span><span class="metric-icon">01</span></div>
                <p class="metric-value"><?= e(count($viewData['jobs'])) ?></p>
            </article>
            <article class="metric-card" id="wireman-active">
                <div class="metric-header"><span>Active work</span><span class="metric-icon">02</span></div>
                <p class="metric-value"><?= e($activeJobs) ?></p>
            </article>
            <article class="metric-card" id="wireman-completed">
                <div class="metric-header"><span>Completed</span><span class="metric-icon">03</span></div>
                <p class="metric-value"><?= e($completedJobs) ?></p>
            </article>
        </div>
    </div>

    <?php if (!$viewData['jobs']): ?>
        <p class="empty-state">There are no jobs assigned to you.</p>
    <?php else: ?>
        <div class="table-wrapper">
            <table>
                <thead><tr><th>Job</th><th>Customer</th><th>Issue</th><th>Location</th><th>Priority</th><th>Scheduled</th><th>Update status</th></tr></thead>
                <tbody>
                    <?php foreach ($viewData['jobs'] as $job): ?>
                        <tr>
                            <td><?= e($job['job_id']) ?></td>
                            <td><?= e($job['customer_name']) ?></td>
                            <td>
                                <strong><?= e($job['issue']) ?></strong>
                                <?php if ($job['description'] !== ''): ?>
                                    <span class="table-subtext"><?= e($job['description']) ?></span>
                                <?php endif; ?>
                            </td>
                            <td><?= e($job['location']) ?></td>
                            <td><span class="badge <?= $job['priority'] === 'Urgent' ? 'badge-danger' : 'badge-neutral' ?>"><?= e($job['priority']) ?></span></td>
                            <td><?= e($job['scheduled_for']) ?></td>
                            <td>
                                <form method="post" action="index.php" class="inline-form">
                                    <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>">
                                    <input type="hidden" name="action" value="update_job">
                                    <input type="hidden" name="job_id" value="<?= e($job['job_id']) ?>">
                                    <select name="status" aria-label="Status for <?= e($job['job_id']) ?>">
                                        <?php foreach (['Assigned', 'Accepted', 'Completed'] as $status): ?>
                                            <option value="<?= e($status) ?>" <?= $job['status'] === $status ? 'selected' : '' ?>><?= e($status) ?></option>
                                        <?php endforeach; ?>
                                    </select>
                                    <button class="action-btn" type="submit">Save</button>
                                </form>
                            </td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    <?php endif; ?>

    <div class="workflow-steps" aria-label="Field job workflow">
        <div class="workflow-step"><span>1</span><strong>Review assignment</strong><small>Check customer and schedule</small></div>
        <div class="workflow-step"><span>2</span><strong>Accept and travel</strong><small>Update work status</small></div>
        <div class="workflow-step"><span>3</span><strong>Complete job</strong><small>Mark work finished</small></div>
    </div>
</section>
