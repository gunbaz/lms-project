-- Courses tablosuna zoom_link sütunu ekle
ALTER TABLE courses ADD COLUMN IF NOT EXISTS zoom_link VARCHAR(500);

-- Örnek güncelleme (opsiyonel)
-- UPDATE courses SET zoom_link = 'https://zoom.us/j/example' WHERE id = 1;

