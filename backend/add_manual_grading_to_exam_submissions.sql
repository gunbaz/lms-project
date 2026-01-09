-- exam_submissions tablosuna manuel notlandırma kolonları ekle
ALTER TABLE exam_submissions 
ADD COLUMN IF NOT EXISTS manual_score DECIMAL(5,2),
ADD COLUMN IF NOT EXISTS teacher_comment TEXT;

-- Açıklama: 
-- manual_score: Öğretmenin manuel olarak verdiği puan (0-100 arası)
-- teacher_comment: Öğretmenin eklediği açıklama/not
-- Eğer manual_score NULL ise, otomatik hesaplanan score kullanılır
-- Eğer manual_score dolu ise, bu değer kullanılır

