-- Haftalık ders yapısı tabloları

-- Ders haftaları (her ders için 12 hafta)
CREATE TABLE IF NOT EXISTS course_weeks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    week_number INTEGER NOT NULL CHECK (week_number >= 1 AND week_number <= 12),
    title VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(course_id, week_number)
);

-- Hafta içerikleri (PDF ve YouTube)
CREATE TABLE IF NOT EXISTS week_contents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    week_id UUID NOT NULL REFERENCES course_weeks(id) ON DELETE CASCADE,
    content_type VARCHAR(20) NOT NULL CHECK (content_type IN ('pdf', 'youtube')),
    title VARCHAR(255) NOT NULL,
    file_path VARCHAR(500), -- PDF için dosya yolu
    youtube_url VARCHAR(500), -- YouTube için URL
    created_at TIMESTAMP DEFAULT NOW(),
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE
);

-- Ödevler
CREATE TABLE IF NOT EXISTS assignments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    week_id UUID NOT NULL REFERENCES course_weeks(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    due_date TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE
);

-- Ödev teslimleri
CREATE TABLE IF NOT EXISTS assignment_submissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    assignment_id UUID NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    file_path VARCHAR(500) NOT NULL,
    submitted_at TIMESTAMP DEFAULT NOW(),
    is_late BOOLEAN DEFAULT false,
    UNIQUE(assignment_id, student_id)
);

-- Index'ler
CREATE INDEX IF NOT EXISTS idx_course_weeks_course_id ON course_weeks(course_id);
CREATE INDEX IF NOT EXISTS idx_week_contents_week_id ON week_contents(week_id);
CREATE INDEX IF NOT EXISTS idx_assignments_week_id ON assignments(week_id);
CREATE INDEX IF NOT EXISTS idx_assignment_submissions_assignment_id ON assignment_submissions(assignment_id);
CREATE INDEX IF NOT EXISTS idx_assignment_submissions_student_id ON assignment_submissions(student_id);

