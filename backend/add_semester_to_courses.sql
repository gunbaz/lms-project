-- Courses tablosuna semester sütunu ekle
ALTER TABLE courses ADD COLUMN IF NOT EXISTS semester VARCHAR(10);

-- Mevcut tüm dersleri Güz dönemine kaydet
UPDATE courses SET semester = 'Güz' WHERE semester IS NULL;

-- Semester sütununu NOT NULL yap (artık zorunlu)
ALTER TABLE courses ALTER COLUMN semester SET NOT NULL;

