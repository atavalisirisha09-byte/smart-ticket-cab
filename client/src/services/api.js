import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
});

// Automatically attach JWT token if logged in
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('smartride_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth endpoints
export const registerUser = (payload) => api.post('/auth/register', payload);
export const loginUser = (payload) => api.post('/auth/login', payload);
export const fetchCurrentUser = () => api.get('/auth/me');

// Ticket & OCR endpoints
export const uploadTicket = (file, coords = null) => {
  const formData = new FormData();
  formData.append('ticket', file);
  if (coords?.lat != null && coords?.lng != null) {
    formData.append('lat', coords.lat);
    formData.append('lng', coords.lng);
  }
  return api.post('/tickets/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const updateTicketDetails = (id, payload) => api.put(`/tickets/${id}`, payload);
export const fetchTickets = () => api.get('/tickets');
export const lookupNearestStation = (payload) => api.post('/tickets/nearest-station', payload);

// Cab Booking endpoints
export const fetchFareEstimates = (distanceKm) =>
  api.post('/bookings/estimate', { distanceKm });
export const createCabBooking = (payload) => api.post('/bookings', payload);
export const fetchBookings = () => api.get('/bookings');
export const cancelCabBooking = (id) => api.patch(`/bookings/${id}/cancel`);

export default api;
