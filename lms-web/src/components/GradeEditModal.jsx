import { useState, useEffect } from 'react';
import { updateSubmissionGrade } from '../services/examService';

export default function GradeEditModal({ 
  isOpen, 
  onClose, 
  submission, 
  examId,
  onSuccess 
}) {
  const [score, setScore] = useState('');
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (submission) {
      setScore(submission.manual_score !== null && submission.manual_score !== undefined 
        ? submission.manual_score 
        : submission.final_score || '');
      setComment(submission.teacher_comment || '');
    }
  }, [submission]);

  if (!isOpen || !submission) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const scoreNum = score === '' ? null : parseFloat(score);
      
      if (scoreNum !== null && (isNaN(scoreNum) || scoreNum < 0 || scoreNum > 100)) {
        setError('Puan 0-100 arasında olmalıdır');
        setLoading(false);
        return;
      }

      await updateSubmissionGrade(examId, submission.id, {
        score: scoreNum,
        comment: comment.trim() || null
      });

      if (onSuccess) {
        onSuccess();
      }
      onClose();
    } catch (err) {
      console.error('Not güncelleme hatası:', err);
      setError(err.response?.data?.error || 'Not güncellenirken bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setError('');
    setScore('');
    setComment('');
    onClose();
  };

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
      onClick={handleClose}
    >
      <div 
        className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
          Not Düzenle
        </h2>

        {error && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg">
            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
              Öğrenci
            </label>
            <p className="text-gray-900 dark:text-white font-medium">
              {submission.student_name || 'Bilinmeyen Öğrenci'}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
              Mevcut Puan
            </label>
            <p className="text-gray-600 dark:text-gray-400">
              {submission.final_score !== null && submission.final_score !== undefined 
                ? `${submission.final_score.toFixed(2)} / 100`
                : 'Henüz puanlanmamış'}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
              Yeni Puan (0-100)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              step="0.01"
              className="w-full px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent"
              value={score}
              onChange={(e) => setScore(e.target.value)}
              placeholder="Puan girin (0-100)"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Boş bırakırsanız otomatik puan kullanılır
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
              Açıklama/Not (Opsiyonel)
            </label>
            <textarea
              rows="3"
              className="w-full px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Öğrenci için açıklama ekleyin..."
            />
          </div>

          <div className="flex justify-end gap-2 mt-6">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-white rounded-lg transition-colors"
              disabled={loading}
            >
              İptal
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={loading}
            >
              {loading ? 'Kaydediliyor...' : 'Kaydet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

