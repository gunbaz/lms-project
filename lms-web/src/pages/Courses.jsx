import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../hooks/useAuth';
import { ROLES } from '../utils/constants';
import api from '../services/api';
import Loading from '../components/Loading';

export default function Courses() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchCourses();
  }, [user]);

  const fetchCourses = async () => {
    try {
      let courseList = [];

      if (user?.role === ROLES.STUDENT) {
        // Get enrolled courses for students
        const response = await api.get('/enrollments/my');
        // API returns { enrollments: [...] }
        const enrollments = response.data?.enrollments || response.data || [];
        // Extract course data from each enrollment
        courseList = (Array.isArray(enrollments) ? enrollments : [])
          .map(enrollment => {
            // Enrollment may have course object or course fields directly
            const course = enrollment.course || enrollment;
            return {
              id: course.course_id || course.id,
              name: course.course_title || course.title || course.name,
              description: course.description,
              instructor_name: course.instructor_name,
              ...course
            };
          })
          .filter(Boolean);
      } else if (user?.role === ROLES.INSTRUCTOR) {
        // Get instructor's own courses
        const response = await api.get('/courses/instructor');
        const data = response.data;
        courseList = Array.isArray(data) ? data : (data?.courses || data?.data || []);
      } else {
        // Admin - get all courses
        const response = await api.get('/courses');
        const data = response.data;
        courseList = Array.isArray(data) ? data : (data?.courses || data?.data || []);
      }

      setCourses(courseList);
    } catch (error) {
      console.error('Error fetching courses:', error);
      setCourses([]);
    } finally {
      setLoading(false);
    }
  };

  // Ensure courses is an array before filtering
  const coursesArray = Array.isArray(courses) ? courses : [];
  const filteredCourses = coursesArray.filter(course => {
    const courseName = course?.name || course?.title || '';
    const courseDesc = course?.description || '';
    const searchLower = searchTerm.toLowerCase();
    return courseName.toLowerCase().includes(searchLower) || courseDesc.toLowerCase().includes(searchLower);
  });

  if (loading) {
    return <Loading />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            {user?.role === ROLES.ADMIN ? t('nav.allCourses') : t('nav.myCourses')}
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            {filteredCourses.length} {t('courses.title').toLowerCase()}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Search */}
          <div className="relative">
            <input
              type="text"
              placeholder={t('common.search')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full sm:w-64 pl-10 pr-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>

          {/* Create Course Button - Admin/Instructor only */}
          {(user?.role === ROLES.ADMIN || user?.role === ROLES.INSTRUCTOR) && (
            <Link
              to="/courses/new"
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-colors whitespace-nowrap"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              <span className="hidden sm:inline">{t('courses.create')}</span>
            </Link>
          )}
        </div>
      </div>

      {/* Course Grid */}
      {filteredCourses.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-12 text-center">
          <svg
            className="w-16 h-16 mx-auto mb-4 text-gray-300 dark:text-gray-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            {t('courses.noCourses')}
          </h3>
          <p className="text-gray-500 dark:text-gray-400">
            {searchTerm ? t('common.noData') : t('courses.noCourses')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCourses.map((course) => {
            // Ensure we use the correct course ID (course_id for enrollments, id for regular courses)
            const courseId = course.course_id || course.id;
            return (
              <Link
                key={courseId}
                to={`/courses/${courseId}`}
                className="group bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-lg hover:border-blue-300 dark:hover:border-blue-600 transition-all duration-300"
              >
                {/* Course Header */}
                <div className="h-32 bg-gradient-to-br from-blue-500 to-indigo-600 relative overflow-hidden">
                  <div className="absolute inset-0 bg-black/10"></div>
                  <div className="absolute bottom-4 left-4 right-4">
                    <h3 className="text-lg font-bold text-white truncate">
                      {course.name || course.title}
                    </h3>
                  </div>
                  {/* Decorative elements */}
                  <div className="absolute -right-8 -top-8 w-32 h-32 bg-white/10 rounded-full"></div>
                  <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-white/10 rounded-full"></div>
                </div>

                {/* Course Content */}
                <div className="p-4">
                  <p className="text-gray-600 dark:text-gray-400 text-sm line-clamp-2 mb-4">
                    {course.description || t('courses.description')}
                  </p>

                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      <span>{course.instructor_name || t('courses.instructor')}</span>
                    </div>

                    <div className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <span>12 {t('courses.weeks')}</span>
                    </div>
                  </div>

                  {/* Action Button */}
                  <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
                    {user?.role !== ROLES.INSTRUCTOR && user?.role !== ROLES.ADMIN ? (
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          window.location.href = `/courses/${courseId}`;
                        }}
                        className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {t('courses.startCourse', 'Derse Başla')}
                      </button>
                    ) : (
                      <span className="flex items-center justify-center gap-2 text-blue-600 dark:text-blue-400 font-medium text-sm group-hover:gap-3 transition-all">
                        {t('dashboard.viewAll')}
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

