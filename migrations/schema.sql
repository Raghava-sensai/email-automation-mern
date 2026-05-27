PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS workspaces (
  id TEXT PRIMARY KEY,
  owner_user_id TEXT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (owner_user_id) REFERENCES users (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS email_templates (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  name TEXT NOT NULL,
  subject TEXT NOT NULL,
  text_body TEXT NOT NULL,
  html_body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (workspace_id, event_type),
  FOREIGN KEY (workspace_id) REFERENCES workspaces (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS triggers (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  name TEXT NOT NULL,
  event_type TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
  conditions_json TEXT NOT NULL DEFAULT '{}',
  template_id TEXT,
  cooldown_seconds INTEGER NOT NULL DEFAULT 300 CHECK (cooldown_seconds >= 0),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (workspace_id) REFERENCES workspaces (id) ON DELETE CASCADE,
  FOREIGN KEY (template_id) REFERENCES email_templates (id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_triggers_workspace_created
  ON triggers (workspace_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_triggers_workspace_event
  ON triggers (workspace_id, event_type);

CREATE TABLE IF NOT EXISTS email_logs (
  id TEXT PRIMARY KEY,
  job_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  workspace_id TEXT NOT NULL DEFAULT 'default',
  event_type TEXT NOT NULL,
  recipient_email TEXT,
  status TEXT NOT NULL CHECK (
    status IN ('sent', 'retrying', 'failed', 'discarded')
  ),
  attempts INTEGER NOT NULL,
  provider_message_id TEXT,
  provider_status_code INTEGER,
  error TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (workspace_id) REFERENCES workspaces (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_email_logs_workspace_created
  ON email_logs (workspace_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_email_logs_job_created
  ON email_logs (job_id, created_at DESC);

CREATE TABLE IF NOT EXISTS event_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  status TEXT NOT NULL CHECK (
    status IN ('accepted', 'duplicate', 'cooldown', 'rejected', 'failed')
  ),
  metadata_json TEXT NOT NULL,
  event_timestamp TEXT NOT NULL,
  request_id TEXT NOT NULL,
  reason TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_event_logs_user_created
  ON event_logs (user_id, created_at DESC);

INSERT OR IGNORE INTO users (id, email, name)
VALUES ('user_default', 'owner@example.com', 'Default Owner');

INSERT OR IGNORE INTO workspaces (id, owner_user_id, name, slug)
VALUES ('default', 'user_default', 'Default Workspace', 'default');

INSERT OR IGNORE INTO email_templates (
  id, workspace_id, event_type, name, subject, text_body, html_body
) VALUES
  (
    'tmpl_user_signup',
    'default',
    'user.signup',
    'Welcome Email',
    'Welcome aboard',
    'Welcome! Your account is ready.',
    '<p>Welcome! Your account is ready.</p>'
  ),
  (
    'tmpl_user_trial_started',
    'default',
    'user.trial_started',
    'Trial Started',
    'Your trial has started',
    'Your trial is now active.',
    '<p>Your trial is now active.</p>'
  ),
  (
    'tmpl_user_trial_ending',
    'default',
    'user.trial_ending',
    'Trial Ending',
    'Your trial is ending soon',
    'Your trial is ending soon.',
    '<p>Your trial is ending soon.</p>'
  ),
  (
    'tmpl_user_subscription_created',
    'default',
    'user.subscription_created',
    'Subscription Created',
    'Subscription confirmed',
    'Your subscription is active.',
    '<p>Your subscription is active.</p>'
  ),
  (
    'tmpl_user_subscription_cancelled',
    'default',
    'user.subscription_cancelled',
    'Subscription Cancelled',
    'Subscription cancelled',
    'Your subscription has been cancelled.',
    '<p>Your subscription has been cancelled.</p>'
  ),
  (
    'tmpl_credits_low',
    'default',
    'credits.low',
    'Credits Low',
    'Credits running low',
    'Your credits are running low.',
    '<p>Your credits are running low.</p>'
  ),
  (
    'tmpl_credits_exhausted',
    'default',
    'credits.exhausted',
    'Credits Exhausted',
    'Credits exhausted',
    'Your credits are exhausted.',
    '<p>Your credits are exhausted.</p>'
  );
