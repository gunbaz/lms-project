const pool = require('../config/db');

const createWeeksForExistingCourses = async () => {
  try {
    console.log('Mevcut dersler için haftalar oluşturuluyor...');

    // Tüm dersleri getir
    const coursesResult = await pool.query('SELECT id FROM courses');

    for (const course of coursesResult.rows) {
      // Bu ders için hafta sayısını kontrol et
      const weekCountResult = await pool.query(
        'SELECT COUNT(*) as count FROM course_weeks WHERE course_id = $1',
        [course.id]
      );

      const weekCount = parseInt(weekCountResult.rows[0].count);

      // Eğer hafta yoksa 12 hafta oluştur
      if (weekCount === 0) {
        console.log(`Ders ${course.id} için 12 hafta oluşturuluyor...`);

        for (let i = 1; i <= 12; i++) {
          await pool.query(
            `INSERT INTO course_weeks (course_id, week_number, title)
             VALUES ($1, $2, $3)`,
            [course.id, i, `${i}. Hafta`]
          );
        }

        console.log(`✓ Ders ${course.id} için 12 hafta oluşturuldu`);
      } else {
        console.log(`- Ders ${course.id} için zaten ${weekCount} hafta mevcut`);
      }
    }

    console.log('✓ Tüm dersler için haftalar kontrol edildi ve oluşturuldu');
    process.exit(0);
  } catch (error) {
    console.error('Hata:', error);
    process.exit(1);
  }
};

// Script'i çalıştır
createWeeksForExistingCourses();

