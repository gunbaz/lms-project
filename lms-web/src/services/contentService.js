import api from './api';

// Get all contents for a week
export const getContentsByWeek = async (weekId) => {
    const response = await api.get(`/weeks/${weekId}/contents`);
    return response.data;
};

// Upload PDF file
// POST /weeks/:weekId/contents/pdf - field name: 'pdf'
export const uploadPDF = async (weekId, file, title) => {
    const formData = new FormData();
    formData.append('pdf', file); // Backend expects 'pdf' field
    formData.append('title', title);

    const response = await api.post(`/weeks/${weekId}/contents/pdf`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return response.data;
};

// Upload Video file
// POST /weeks/:weekId/contents/video - field name: 'video'
export const uploadVideo = async (weekId, file, title) => {
    const formData = new FormData();
    formData.append('video', file); // Backend expects 'video' field
    formData.append('title', title);

    const response = await api.post(`/weeks/${weekId}/contents/video`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return response.data;
};

// Add YouTube video link
// POST /weeks/:weekId/contents/youtube
export const addYouTube = async (weekId, title, youtubeUrl) => {
    const response = await api.post(`/weeks/${weekId}/contents/youtube`, {
        title,
        youtube_url: youtubeUrl, // Backend expects youtube_url
    });
    return response.data;
};

// Delete content
// DELETE /contents/:contentId
export const deleteContent = async (contentId) => {
    const response = await api.delete(`/contents/${contentId}`);
    return response.data;
};

export default {
    getContentsByWeek,
    uploadPDF,
    uploadVideo,
    addYouTube,
    deleteContent,
};
