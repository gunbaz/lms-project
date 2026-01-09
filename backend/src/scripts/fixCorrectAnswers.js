const pool = require('../config/db');
require('dotenv').config();

async function fixCorrectAnswers() {
  try {
    console.log('Mevcut soruların correct_answer değerleri düzeltiliyor...');
    
    // "D: cevapd" formatındaki cevapları "D" formatına çevir
    const result = await pool.query(
      `UPDATE questions 
       SET correct_answer = UPPER(TRIM(SPLIT_PART(correct_answer, ':', 1)))
       WHERE correct_answer LIKE '%:%'
       RETURNING id, question_text, correct_answer`
    );

    console.log(`${result.rows.length} soru düzeltildi.`);
    
    if (result.rows.length > 0) {
      console.log('\nDüzeltilen sorular:');
      result.rows.forEach((row, index) => {
        console.log(`${index + 1}. ID: ${row.id}, Soru: ${row.question_text.substring(0, 50)}..., Cevap: ${row.correct_answer}`);
      });
    }

    // Kontrol et - hala ":" içeren var mı?
    const checkResult = await pool.query(
      `SELECT COUNT(*) as count FROM questions WHERE correct_answer LIKE '%:%'`
    );
    
    if (parseInt(checkResult.rows[0].count) > 0) {
      console.log(`\n⚠️  Uyarı: Hala ${checkResult.rows[0].count} soru düzeltilmemiş format içeriyor.`);
    } else {
      console.log('\n✅ Tüm sorular başarıyla düzeltildi!');
    }

    process.exit(0);
  } catch (error) {
    console.error('Hata:', error);
    process.exit(1);
  }
}

fixCorrectAnswers();

