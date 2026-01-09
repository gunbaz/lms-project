import api from './api';

// Get student grades
export const getMyGrades = async () => {
    const response = await api.get('/students/grades');
    return response.data;
};

// Get student exams
export const getMyExams = async () => {
    const response = await api.get('/students/exams');
    return response.data;
};

// Calculate GPA from grades
export const calculateGPA = (grades) => {
    if (!grades || grades.length === 0) return 0;

    const totalScore = grades.reduce((sum, grade) => sum + (grade.score || 0), 0);
    return (totalScore / grades.length).toFixed(2);
};

// Get letter grade from score
export const getLetterGrade = (score) => {
    if (score >= 90) return 'AA';
    if (score >= 85) return 'BA';
    if (score >= 80) return 'BB';
    if (score >= 75) return 'CB';
    if (score >= 70) return 'CC';
    if (score >= 65) return 'DC';
    if (score >= 60) return 'DD';
    if (score >= 55) return 'FD';
    return 'FF';
};

// Get grade color based on score
export const getGradeColor = (score) => {
    if (score >= 85) return 'text-green-600 dark:text-green-400';
    if (score >= 70) return 'text-blue-600 dark:text-blue-400';
    if (score >= 55) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-red-600 dark:text-red-400';
};

export default {
    getMyGrades,
    getMyExams,
    calculateGPA,
    getLetterGrade,
    getGradeColor,
};
