import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { examAPI } from '../services/api';
import GradeEditModal from '../components/GradeEditModal';

const ExamResults = () => {
  const params = useParams();
  const examId = params.id || params.examId; // Support both :id and :examId
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [exam, setExam] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [averageScore, setAverageScore] = useState(0);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showGradeModal, setShowGradeModal] = useState(false);
  const [detailData, setDetailData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    console.log('ExamResults - params:', params, 'examId:', examId);
    if (examId) {
      fetchSubmissions();
    } else {
      console.error('ExamResults - examId is undefined!', params);
      setError('Sınav ID bulunamadı');
      setLoading(false);
    }
  }, [examId, params]);

  const fetchSubmissions = async () => {
    if (!examId) {
      setError('Sınav ID bulunamadı');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError('');
      const data = await examAPI.getSubmissions(examId);
      setExam(data.exam);
      setSubmissions(data.submissions || []);
      setAverageScore(data.average_score || 0);
    } catch (err) {
      console.error('Sonuçlar alınamadı:', err);
      setError(err.response?.data?.error || 'Sonuçlar yüklenirken bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetail = async (submission) => {
    if (!examId) {
      setError('Sınav ID bulunamadı');
      return;
    }

    try {
      setLoading(true);
      const data = await examAPI.getSubmissionDetail(examId, submission.id);
      setDetailData(data);
      setShowDetailModal(true);
    } catch (err) {
      console.error('Detay alınamadı:', err);
      setError(err.response?.data?.error || 'Detay yüklenirken bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const handleEditGrade = (submission) => {
    if (!examId) {
      setError('Sınav ID bulunamadı');
      return;
    }

    setSelectedSubmission(submission);
    setShowGradeModal(true);
  };

  const handleGradeUpdated = () => {
    fetchSubmissions();
    setShowGradeModal(false);
    setSelectedSubmission(null);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading && !exam) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error && !exam) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="max-w-4xl mx-auto p-6">
          <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg p-6">
            <p className="text-red-600 dark:text-red-400">{error}</p>
            <button
              onClick={() => navigate('/')}
              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Dashboard'a Dön
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto p-6">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => navigate('/')}
            className="mb-4 text-blue-600 dark:text-blue-400 hover:underline"
          >
            ← Dashboard'a Dön
          </button>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            {exam?.title || 'Sınav Sonuçları'}
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            {exam?.course_title && `Ders: ${exam.course_title}`}
            {exam?.duration_minutes && ` • Süre: ${exam.duration_minutes} dakika`}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg">
            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
          </div>
        )}

        {/* İstatistikler */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-blue-50 dark:bg-blue-900/30 p-4 rounded-lg">
            <p className="text-sm text-gray-600 dark:text-gray-400">Katılan Öğrenci Sayısı</p>
            <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {submissions.length}
            </p>
          </div>
          <div className="bg-green-50 dark:bg-green-900/30 p-4 rounded-lg">
            <p className="text-sm text-gray-600 dark:text-gray-400">Sınıf Ortalaması</p>
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">
              {averageScore.toFixed(2)} / 100
            </p>
          </div>
          <div className="bg-purple-50 dark:bg-purple-900/30 p-4 rounded-lg">
            <p className="text-sm text-gray-600 dark:text-gray-400">Teslim Edilen</p>
            <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
              {submissions.filter(s => s.submitted_at).length} / {submissions.length}
            </p>
          </div>
        </div>

        {/* Öğrenci Listesi Tablosu */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-100 dark:bg-gray-700">
              <tr>
                <th className="px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-medium">
                  Öğrenci Adı
                </th>
                <th className="px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-medium">
                  Teslim Tarihi
                </th>
                <th className="px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-medium">
                  Puan
                </th>
                <th className="px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-medium">
                  İşlemler
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
              {submissions.length === 0 ? (
                <tr>
                  <td colSpan="4" className="p-8 text-center text-gray-500 dark:text-gray-400">
                    Henüz teslim edilen sınav yok
                  </td>
                </tr>
              ) : (
                submissions.map((submission) => {
                  const finalScore = submission.final_score || 0;
                  const isManual = submission.manual_score !== null && submission.manual_score !== undefined;
                  
                  return (
                    <tr 
                      key={submission.id} 
                      className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                    >
                      <td className="px-4 py-3 text-gray-900 dark:text-white font-medium">
                        {submission.student_name || 'Bilinmeyen Öğrenci'}
                      </td>
                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                        {formatDate(submission.submitted_at)}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`font-semibold ${
                          finalScore >= 70 ? 'text-green-600 dark:text-green-400' :
                          finalScore >= 50 ? 'text-yellow-600 dark:text-yellow-400' :
                          'text-red-600 dark:text-red-400'
                        }`}>
                          {finalScore.toFixed(2)} / 100
                          {isManual && (
                            <span className="ml-2 text-xs text-purple-600 dark:text-purple-400" title="Manuel not">
                              (M)
                            </span>
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => handleViewDetail(submission)}
                            className="text-blue-600 dark:text-blue-400 hover:underline"
                          >
                            Detay
                          </button>
                          <span className="text-gray-300 dark:text-gray-600">|</span>
                          <button
                            onClick={() => handleEditGrade(submission)}
                            className="text-green-600 dark:text-green-400 hover:underline"
                          >
                            Düzenle
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Detay Modal */}
        {showDetailModal && detailData && (
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
            onClick={() => setShowDetailModal(false)}
          >
            <div 
              className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  {detailData.submission?.student_name || 'Öğrenci'} - Sınav Detayı
                </h2>
                <button
                  onClick={() => setShowDetailModal(false)}
                  className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                >
                  ✕
                </button>
              </div>

              <div className="mb-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Puan</p>
                    <p className="text-xl font-bold text-gray-900 dark:text-white">
                      {detailData.submission?.final_score?.toFixed(2) || 0} / 100
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Teslim Tarihi</p>
                    <p className="text-sm text-gray-900 dark:text-white">
                      {formatDate(detailData.submission?.submitted_at)}
                    </p>
                  </div>
                  {detailData.submission?.teacher_comment && (
                    <div className="col-span-2">
                      <p className="text-sm text-gray-600 dark:text-gray-400">Öğretmen Notu</p>
                      <p className="text-sm text-gray-900 dark:text-white">
                        {detailData.submission.teacher_comment}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Soru Detayları
                </h3>
                {detailData.questions?.map((question, idx) => {
                  const isCorrect = question.is_correct;
                  return (
                    <div
                      key={question.id}
                      className={`p-4 rounded-lg border-2 ${
                        isCorrect
                          ? 'border-green-500 bg-green-50 dark:bg-green-900/20'
                          : 'border-red-500 bg-red-50 dark:bg-red-900/20'
                      }`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="font-medium text-gray-900 dark:text-white">
                          Soru {idx + 1}: {question.question_text}
                        </span>
                        <span className={`px-2 py-1 rounded text-sm font-bold ${
                          isCorrect ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
                        }`}>
                          {isCorrect ? '✓ Doğru' : '✗ Yanlış'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-sm mt-2">
                        <div>
                          <p className="text-gray-500 dark:text-gray-400">Öğrenci Cevabı:</p>
                          <p className={`font-medium ${isCorrect ? 'text-green-600' : 'text-red-600'}`}>
                            {question.student_answer || 'Cevap verilmedi'}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-500 dark:text-gray-400">Doğru Cevap:</p>
                          <p className="font-medium text-green-600">{question.correct_answer}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Not Düzenleme Modal */}
        {showGradeModal && selectedSubmission && (
          <GradeEditModal
            isOpen={showGradeModal}
            onClose={() => {
              setShowGradeModal(false);
              setSelectedSubmission(null);
            }}
            submission={selectedSubmission}
            examId={examId}
            onSuccess={handleGradeUpdated}
          />
        )}
      </div>
    </div>
  );
};

export default ExamResults;

