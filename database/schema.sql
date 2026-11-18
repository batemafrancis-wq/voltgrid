CREATE DATABASE IF NOT EXISTS electricity_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE electricity_db;

CREATE TABLE IF NOT EXISTS users (
    user_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    business_name VARCHAR(120) NOT NULL,
    owner_name VARCHAR(100) NOT NULL,
    business_type ENUM('Retail Shop', 'Salon', 'Restaurant', 'Other') NOT NULL DEFAULT 'Retail Shop',
    meter_number VARCHAR(30) NOT NULL UNIQUE,
    email VARCHAR(190) NOT NULL UNIQUE,
    phone VARCHAR(25) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('customer', 'wireman', 'admin') NOT NULL DEFAULT 'customer',
    account_status ENUM('Active', 'Suspended') NOT NULL DEFAULT 'Active',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS bills (
    bill_id VARCHAR(32) PRIMARY KEY,
    customer_id BIGINT UNSIGNED NOT NULL,
    billing_period VARCHAR(30) NOT NULL,
    units_consumed DECIMAL(10, 2) NOT NULL,
    amount_due DECIMAL(12, 2) NOT NULL,
    due_date DATE NOT NULL,
    status ENUM('Unpaid', 'Paid') NOT NULL DEFAULT 'Unpaid',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX bills_customer_due_date (customer_id, due_date),
    CONSTRAINT bills_customer_fk FOREIGN KEY (customer_id)
        REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS payments (
    payment_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    bill_id VARCHAR(32) NOT NULL,
    amount_paid DECIMAL(12, 2) NOT NULL,
    payment_method VARCHAR(50) NOT NULL,
    transaction_reference VARCHAR(100) NOT NULL UNIQUE,
    payment_status ENUM('demo', 'confirmed', 'failed') NOT NULL DEFAULT 'demo',
    payment_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT payments_bill_fk FOREIGN KEY (bill_id)
        REFERENCES bills(bill_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS complaints (
    complaint_id VARCHAR(24) PRIMARY KEY,
    customer_id BIGINT UNSIGNED NOT NULL,
    issue_category VARCHAR(80) NOT NULL,
    description TEXT NOT NULL,
    status ENUM('Pending', 'In Progress', 'Resolved') NOT NULL DEFAULT 'Pending',
    admin_note TEXT NULL,
    date_reported TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX complaints_customer_date (customer_id, date_reported),
    CONSTRAINT complaints_customer_fk FOREIGN KEY (customer_id)
        REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS jobs (
    job_id VARCHAR(24) PRIMARY KEY,
    customer_id BIGINT UNSIGNED NOT NULL,
    wireman_id BIGINT UNSIGNED NOT NULL,
    issue VARCHAR(120) NOT NULL,
    location VARCHAR(180) NOT NULL,
    priority ENUM('Routine', 'High', 'Urgent') NOT NULL DEFAULT 'Routine',
    scheduled_for DATETIME NOT NULL,
    status ENUM('Assigned', 'Accepted', 'Completed') NOT NULL DEFAULT 'Assigned',
    description TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX jobs_wireman_schedule (wireman_id, scheduled_for),
    CONSTRAINT jobs_customer_fk FOREIGN KEY (customer_id)
        REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT jobs_wireman_fk FOREIGN KEY (wireman_id)
        REFERENCES users(user_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS schema_migrations (
    migration_name VARCHAR(190) PRIMARY KEY,
    applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS audit_logs (
    audit_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    actor_user_id BIGINT UNSIGNED NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(60) NOT NULL,
    entity_id VARCHAR(64) NULL,
    old_values JSON NULL,
    new_values JSON NULL,
    ip_address VARCHAR(45) NOT NULL,
    user_agent VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX audit_actor_created (actor_user_id, created_at),
    INDEX audit_entity (entity_type, entity_id),
    CONSTRAINT audit_actor_fk FOREIGN KEY (actor_user_id)
        REFERENCES users(user_id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS login_attempts (
    attempt_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(190) NOT NULL,
    ip_address VARCHAR(45) NOT NULL,
    successful BOOLEAN NOT NULL DEFAULT FALSE,
    attempted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX login_attempt_email_time (email, attempted_at),
    INDEX login_attempt_ip_time (ip_address, attempted_at)
) ENGINE=InnoDB;
