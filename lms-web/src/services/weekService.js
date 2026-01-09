import api from './api';

// Get all weeks for a course
// GET /courses/:courseId/weeks - returns { weeks: [] }
export const getWeeksByCourse = async (courseId) => {
    const response = await api.get(`/courses/${courseId}/weeks`);
    return response.data;
};

// Initialize 12 weeks for a course
// POST /courses/:courseId/weeks/init
export const initWeeks = async (courseId) => {
    const response = await api.post(`/courses/${courseId}/weeks/init`);
    return response.data;
};

// Get contents for a week
// GET /weeks/:weekId/contents - returns { contents: [] }
export const getWeekContents = async (weekId) => {
    const response = await api.get(`/weeks/${weekId}/contents`);
    return response.data;
};

// Get assignments for a week
// GET /weeks/:weekId/assignments - returns { assignments: [] }
export const getWeekAssignments = async (weekId) => {
    const response = await api.get(`/weeks/${weekId}/assignments`);
    return response.data;
};

export default {
    getWeeksByCourse,
    initWeeks,
    getWeekContents,
    getWeekAssignments,
};
