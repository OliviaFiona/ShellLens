import Database from "better-sqlite3";
import path from "path";

const db = new Database(path.join(process.cwd(), "data.db"));

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    platform TEXT NOT NULL,
    creator_id INTEGER NOT NULL,
    result_json TEXT NOT NULL,
    user_input TEXT DEFAULT '',
    image_path TEXT NOT NULL,
    allow_download INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (creator_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS permissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    report_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin', 'editor', 'viewer')),
    granted_by INTEGER,
    expires_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (granted_by) REFERENCES users(id),
    UNIQUE(report_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS share_links (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    token TEXT UNIQUE NOT NULL,
    report_id INTEGER NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin', 'editor', 'viewer')),
    created_by INTEGER NOT NULL,
    expires_at DATETIME,
    max_uses INTEGER,
    use_count INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS access_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    report_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    action TEXT NOT NULL CHECK(action IN ('view', 'download')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_reports_creator ON reports(creator_id);
  CREATE INDEX IF NOT EXISTS idx_permissions_report ON permissions(report_id);
  CREATE INDEX IF NOT EXISTS idx_permissions_user ON permissions(user_id);
  CREATE INDEX IF NOT EXISTS idx_permissions_granted_by ON permissions(granted_by);
  CREATE INDEX IF NOT EXISTS idx_share_links_token ON share_links(token);
  CREATE INDEX IF NOT EXISTS idx_share_links_report ON share_links(report_id);
  CREATE INDEX IF NOT EXISTS idx_access_log_report ON access_log(report_id);
  CREATE INDEX IF NOT EXISTS idx_access_log_user ON access_log(user_id);
`);

// ── Incremental migrations for existing databases ──────────────────────────

const addColSafe = (sql: string) => {
  try { db.exec(sql); } catch (_) { /* column already exists */ }
};

addColSafe(`ALTER TABLE reports ADD COLUMN allow_download INTEGER DEFAULT 1`);
addColSafe(`ALTER TABLE reports ADD COLUMN thumbnail TEXT`);
addColSafe(`ALTER TABLE reports ADD COLUMN type TEXT DEFAULT 'analysis'`);
addColSafe(`ALTER TABLE reports ADD COLUMN compare_items TEXT`);
addColSafe(`ALTER TABLE reports ADD COLUMN user_input TEXT DEFAULT ''`);
addColSafe(`ALTER TABLE permissions ADD COLUMN expires_at DATETIME`);

// Migrate permissions table if it still uses the old schema (no 'admin' role)
try {
  const info = db.prepare(
    "SELECT sql FROM sqlite_master WHERE type='table' AND name='permissions'"
  ).get() as any;

  if (info && !info.sql.includes("'admin'")) {
    db.exec(`
      BEGIN TRANSACTION;

      CREATE TABLE permissions_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        report_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('admin', 'editor', 'viewer')),
        granted_by INTEGER,
        expires_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (granted_by) REFERENCES users(id),
        UNIQUE(report_id, user_id)
      );

      INSERT INTO permissions_new (id, report_id, user_id, role, created_at)
      SELECT id, report_id, user_id, role, created_at FROM permissions;

      DROP TABLE permissions;
      ALTER TABLE permissions_new RENAME TO permissions;

      COMMIT;
    `);
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_permissions_report ON permissions(report_id);
      CREATE INDEX IF NOT EXISTS idx_permissions_user ON permissions(user_id);
      CREATE INDEX IF NOT EXISTS idx_permissions_granted_by ON permissions(granted_by);
    `);
  } else {
    addColSafe(`ALTER TABLE permissions ADD COLUMN granted_by INTEGER`);
  }
} catch (e) {
  addColSafe(`ALTER TABLE permissions ADD COLUMN granted_by INTEGER`);
}

export default db;
