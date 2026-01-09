import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { examAPI, courseAPI } from '../services/api';
import { downloadSEBConfig } from '../utils/sebUtils';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [exams, setExams] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [examsData, coursesData] = await Promise.all([
        examAPI.getAll(),
        courseAPI.getAll(),
      ]);
      
      setExams(examsData.exams || examsData || []);
      setCourses(coursesData.courses || coursesData || []);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleDownloadSEBConfig = async (exam) => {
    try {
      if (!exam || !exam.id) {
        alert('Sınav bilgisi bulunamadı');
        return;
      }

      const apiUrl = await window.electronAPI.getApiUrl();
      // API URL'den base URL'i çıkar (örn: http://localhost:3000/api -> http://localhost:3000)
      const baseUrl = apiUrl.replace('/api', '');
      
      console.log('Downloading SEB config for exam:', exam.id);
      const result = await downloadSEBConfig(exam, baseUrl);
      
      if (result && result.success) {
        alert(`SEB Config dosyası başarıyla indirildi:\n${result.path}`);
      } else {
        throw new Error('İndirme başarısız oldu');
      }
    } catch (error) {
      console.error('Error downloading SEB config:', error);
      alert('SEB Config dosyası indirilirken bir hata oluştu:\n' + (error.message || error));
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              LMS Desktop
            </h1>
            <div className="flex items-center gap-4">
              <span className="text-gray-600 dark:text-gray-300">
                {user?.name}
              </span>
              <button
                onClick={() => navigate('/settings')}
                className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
              >
                Ayarlar
              </button>
              <button
                onClick={handleLogout}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Çıkış
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Exams */}
        <section className="mb-8">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Sınavlar
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Sınavlarınızı yönetin ve soruları düzenleyin
            </p>
          </div>

          {/* Table */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-100 dark:bg-gray-700">
                <tr>
                  <th className="px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-medium">
                    Sınav Başlığı
                  </th>
                  <th className="px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-medium">
                    Ders
                  </th>
                  <th className="px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-medium">
                    Süre
                  </th>
                  <th className="px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-medium">
                    Soru Sayısı
                  </th>
                  <th className="px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-medium">
                    İşlemler
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
                {exams.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="p-8 text-center text-gray-500 dark:text-gray-400">
                      Veri bulunamadı
                    </td>
                  </tr>
                ) : exams.map((exam) => (
                  <tr key={exam.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                    <td className="px-4 py-3 text-gray-900 dark:text-white font-medium">
                      {exam.title}
                    </td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                      {exam.course_title || '-'}
                    </td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                      {exam.duration_minutes} dk
                    </td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                      {exam.question_count || 0}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/exam/${exam.id}`);
                          }}
                          className="text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          Düzenle
                        </button>
                        <span className="text-gray-300 dark:text-gray-600">|</span>
                        <Link
                          to={`/exam/${exam.id}`}
                          className="text-purple-600 dark:text-purple-400 hover:underline"
                        >
                          Soruları Yönet
                        </Link>
                        <span className="text-gray-300 dark:text-gray-600">|</span>
                        <Link
                          to={`/exam/${exam.id}/results`}
                          className="text-green-600 dark:text-green-400 hover:underline"
                        >
                          📊 Sonuçları Gör
                        </Link>
                        <span className="text-gray-300 dark:text-gray-600">|</span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDownloadSEBConfig(exam);
                          }}
                          className="text-purple-500 dark:text-purple-400 hover:text-purple-600 dark:hover:text-purple-500 hover:underline"
                          title="SEB Config İndir"
                        >
                          🔒 SEB Config
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Courses */}
        <section>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            Kurslar
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {courses.map((course) => (
              <div
                key={course.id}
                className="bg-white dark:bg-gray-800 rounded-lg shadow p-6"
              >
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  {course.title}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {course.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};

export default Dashboard;

