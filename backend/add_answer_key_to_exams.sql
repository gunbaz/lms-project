-- Exams tablosuna answer_key kolonu ekle
-- Bu kolon sınav için doğru cevapları JSON formatında tutar
-- Örnek: {"1": "A", "2": "B", "3": "C", "4": "D", "5": "A"}

ALTER TABLE exams 
ADD COLUMN IF NOT EXISTS answer_key JSONB;

-- Mevcut sınavlar için boş bir answer_key ekle
UPDATE exams SET answer_key = '{}'::jsonb WHERE answer_key IS NULL;

-- answer_key kolonunu NOT NULL yap (yeni sınavlar için zorunlu)
-- ALTER TABLE exams ALTER COLUMN answer_key SET NOT NULL;
-- Not: Mevcut veriler için bunu çalıştırmadan önce tüm sınavlara answer_key eklenmiş olmalı

