-- Mevcut soruların correct_answer'larını düzelt
-- "D: cevapd" formatındaki cevapları "D" formatına çevir

UPDATE questions 
SET correct_answer = UPPER(TRIM(SPLIT_PART(correct_answer, ':', 1)))
WHERE correct_answer LIKE '%:%';

-- Sonucu kontrol et
SELECT id, question_text, correct_answer 
FROM questions 
WHERE correct_answer LIKE '%:%'
LIMIT 10;
