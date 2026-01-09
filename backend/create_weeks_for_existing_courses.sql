-- Mevcut dersler için 12 hafta oluştur (eğer yoksa)

DO $$
DECLARE
    course_record RECORD;
    week_count INTEGER;
BEGIN
    -- Tüm dersleri döngüye al
    FOR course_record IN SELECT id FROM courses LOOP
        -- Bu ders için hafta sayısını kontrol et
        SELECT COUNT(*) INTO week_count
        FROM course_weeks
        WHERE course_id = course_record.id;
        
        -- Eğer hafta yoksa 12 hafta oluştur
        IF week_count = 0 THEN
            FOR i IN 1..12 LOOP
                INSERT INTO course_weeks (course_id, week_number, title)
                VALUES (course_record.id, i, i || '. Hafta');
            END LOOP;
            
            RAISE NOTICE 'Ders % için 12 hafta oluşturuldu', course_record.id;
        END IF;
    END LOOP;
END $$;

