-- Ders kayıt istekleri tablosu
CREATE TABLE IF NOT EXISTS course_enrollments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'pending', -- pending, approved, rejected
    request_message TEXT, -- Öğrencinin isteğe ekleyebileceği mesaj
    rejection_reason TEXT, -- Eğitmenin red sebebi
    requested_at TIMESTAMP DEFAULT NOW(),
    reviewed_at TIMESTAMP,
    reviewed_by UUID REFERENCES users(id),
    UNIQUE(course_id, student_id)
);

-- İndeksler
CREATE INDEX IF NOT EXISTS idx_course_enrollments_course_id ON course_enrollments(course_id);
CREATE INDEX IF NOT EXISTS idx_course_enrollments_student_id ON course_enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_course_enrollments_status ON course_enrollments(status);

-- Öğrencinin kayıtlı olduğu dersleri hızlı sorgulamak için
CREATE INDEX IF NOT EXISTS idx_course_enrollments_student_approved 
ON course_enrollments(student_id, status) WHERE status = 'approved';

