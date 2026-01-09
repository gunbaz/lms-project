const pool = require('./src/config/db');

async function migrate() {
    const client = await pool.connect();
    try {
        console.log('Starting migration...');
        await client.query('BEGIN');

        // 1. Add course_id to questions table
        console.log('Adding course_id to questions table...');
        await client.query(`
      ALTER TABLE questions 
      ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES courses(id);
    `);

        // 2. Make exam_id nullable in questions table
        console.log('Making exam_id nullable in questions table...');
        await client.query(`
      ALTER TABLE questions 
      ALTER COLUMN exam_id DROP NOT NULL;
    `);

        // 3. Create exam_questions table
        console.log('Creating exam_questions table...');
        await client.query(`
      CREATE TABLE IF NOT EXISTS exam_questions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        exam_id UUID REFERENCES exams(id) ON DELETE CASCADE,
        question_id UUID REFERENCES questions(id) ON DELETE CASCADE,
        question_order INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(exam_id, question_id)
      );
    `);

        await client.query('COMMIT');
        console.log('Migration completed successfully.');
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Migration failed:', error);
    } finally {
        client.release();
        pool.end();
    }
}

migrate();
