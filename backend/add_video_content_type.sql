-- week_contents tablosuna 'video' content_type ekle

ALTER TABLE week_contents 
DROP CONSTRAINT IF EXISTS week_contents_content_type_check;

ALTER TABLE week_contents 
ADD CONSTRAINT week_contents_content_type_check 
CHECK (content_type IN ('pdf', 'youtube', 'video'));

