-- Add SEB (Safe Exam Browser) columns to exams table
ALTER TABLE exams ADD COLUMN IF NOT EXISTS require_seb BOOLEAN DEFAULT false;
ALTER TABLE exams ADD COLUMN IF NOT EXISTS seb_config_key VARCHAR(255);

-- Add index for better query performance
CREATE INDEX IF NOT EXISTS idx_exams_require_seb ON exams(require_seb);

