CREATE TABLE IF NOT EXISTS exam_types (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 name TEXT NOT NULL UNIQUE CHECK(length(name) BETWEEN 1 AND 40),
 default_total INTEGER NOT NULL CHECK(default_total BETWEEN 1 AND 10000),
 sort_order INTEGER NOT NULL DEFAULT 0,
 active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1))
);
CREATE TABLE IF NOT EXISTS study_sessions (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 date TEXT NOT NULL UNIQUE,
 note TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS exam_results (
 session_id INTEGER NOT NULL REFERENCES study_sessions(id) ON DELETE CASCADE,
 type_id INTEGER NOT NULL REFERENCES exam_types(id) ON DELETE RESTRICT,
 correct INTEGER NOT NULL CHECK(correct>=0),
 total INTEGER NOT NULL CHECK(total BETWEEN 1 AND 10000 AND correct<=total),
 label TEXT NOT NULL DEFAULT '',
 PRIMARY KEY(session_id,type_id)
);
CREATE INDEX IF NOT EXISTS exam_results_type ON exam_results(type_id);
CREATE TABLE IF NOT EXISTS login_attempts (
 key TEXT NOT NULL,
 bucket INTEGER NOT NULL,
 attempts INTEGER NOT NULL,
 PRIMARY KEY(key,bucket)
);
INSERT OR IGNORE INTO exam_types(id,name,default_total,sort_order,active) VALUES
(1,'영어 듣기',17,10,1),(2,'독해',13,20,1),(3,'문법',10,30,1);
