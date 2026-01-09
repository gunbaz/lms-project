import api from './api';

// Get all courses
export const getAllCourses = async () => {
  const response = await api.get('/courses');
  return response.data;
};

// Get courses for instructor
export const getInstructorCourses = async () => {
  const response = await api.get('/courses/instructor');
  return response.data;
};

// Get single course by ID
export const getCourseById = async (id) => {
  const response = await api.get(`/courses/${id}`);
  return response.data;
};

// Create new course
export const createCourse = async (data) => {
  const response = await api.post('/courses', data);
  return response.data;
};

// Update course
export const updateCourse = async (id, data) => {
  const response = await api.put(`/courses/${id}`, data);
  return response.data;
};

// Delete course
export const deleteCourse = async (id) => {
  const response = await api.delete(`/courses/${id}`);
  return response.data;
};

export default {
  getAllCourses,
  getInstructorCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
};
