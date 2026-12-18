import axios from 'axios';

// Create an Axios instance pointing to your local backend server
const API = axios.create({
    baseURL: 'https://lifepulse-backend-s4z9.onrender.com/api',
});

// Automatically attach token to requests if user is logged in
API.interceptors.request.use((req) => {
    const token = sessionStorage.getItem('token');
    if (token) {
        req.headers.Authorization = `Bearer ${token}`;
    }
    return req;
});

// Auth endpoints
export const registerUser = (formData) => API.post('/auth/register', formData);
export const loginUser = (formData) => API.post('/auth/login', formData);

// Donor & Request endpoints
export const fetchDonors = (filters) => API.get('/donors', { params: filters });
export const fetchCompatibleDonors = (params) => API.get('/donors/compatible', { params });
export const completeDonation = (donorId, data = {}) => API.put(`/donors/${donorId}/complete-donation`, data);
export const getDonorStatus = (donorId) => API.get(`/donors/${donorId}/status`);

export const createBloodRequest = (requestData) => API.post('/requests', requestData);
export const fetchBloodRequests = () => API.get('/requests');
export const respondToBloodRequest = (requestId, payload) => API.put(`/requests/${requestId}/respond`, payload);
export const updateBloodRequestStatus = (requestId, status) => API.put(`/requests/${requestId}/status`, { status });

// User Profile endpoints
export const getUserProfile = (id) => API.get('/auth/profile/' + id);
export const updateUserProfile = (id, data) => API.put('/auth/profile/' + id, data);

// Aliases
export const getBloodRequests = fetchBloodRequests;

// Chatbot endpoint
export const sendChatMessage = (message) => API.post('/chat', { message });

export default API;