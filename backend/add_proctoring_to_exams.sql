-- Add proctoring columns to exams table
ALTER TABLE exams ADD COLUMN IF NOT EXISTS proctoring_enabled BOOLEAN DEFAULT false;
ALTER TABLE exams ADD COLUMN IF NOT EXISTS seb_key VARCHAR(255);

-- Update existing SEB columns if needed
ALTER TABLE exams ADD COLUMN IF NOT EXISTS require_seb BOOLEAN DEFAULT false;

-- Add index for better query performance
CREATE INDEX IF NOT EXISTS idx_exams_proctoring_enabled ON exams(proctoring_enabled);
CREATE INDEX IF NOT EXISTS idx_exams_require_seb ON exams(require_seb);

