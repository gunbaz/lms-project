-- Ders bölümleri (haftalar)
CREATE TABLE course_sections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL, -- "1. Hafta", "2. Hafta" gibi
    week_number INTEGER NOT NULL, -- Hafta numarası (1, 2, 3...)
    description TEXT,
    order_index INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(course_id, week_number)
);

-- Ders içerikleri (PDF, Video linki vb.)
CREATE TABLE course_contents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    section_id UUID NOT NULL REFERENCES course_sections(id) ON DELETE CASCADE,
    content_type VARCHAR(20) NOT NULL CHECK (content_type IN ('pdf', 'video', 'link', 'document')),
    title VARCHAR(255) NOT NULL,
    url TEXT, -- PDF URL, YouTube linki vb.
    file_path TEXT, -- Yerel dosya yolu (opsiyonel)
    file_size BIGINT, -- Dosya boyutu (bytes)
    description TEXT,
    order_index INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- İçerik notları (öğrenciler içerik üzerine not alabilir)
CREATE TABLE content_notes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    content_id UUID NOT NULL REFERENCES course_contents(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    note_text TEXT NOT NULL,
    page_number INTEGER, -- PDF için sayfa numarası (opsiyonel)
    timestamp_seconds INTEGER, -- Video için zaman damgası (opsiyonel)
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(content_id, student_id, page_number, timestamp_seconds)
);

-- İndirme geçmişi
CREATE TABLE content_downloads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    content_id UUID NOT NULL REFERENCES course_contents(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    downloaded_at TIMESTAMP DEFAULT NOW(),
    file_path TEXT, -- İndirilen dosyanın yerel yolu
    UNIQUE(content_id, student_id)
);

-- Trigger'lar
CREATE TRIGGER update_course_sections_updated_at
    BEFORE UPDATE ON course_sections
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_course_contents_updated_at
    BEFORE UPDATE ON course_contents
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_content_notes_updated_at
    BEFORE UPDATE ON content_notes
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

