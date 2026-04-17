import axios from 'axios'

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
})

// Auto-attach JWT token to every request
api.interceptors.request.use(config => {
    const token = localStorage.getItem('access_token')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
})

// Handle 401 Unauthorized globally
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response && error.response.status === 401) {
            localStorage.removeItem('access_token');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
)

// Auth
export const login = (username, password) => api.post('/auth/login/', { username, password })
export const getMe  = () => api.get('/auth/me/')

// Dashboard
export const getStats = () => api.get('/dashboard/stats/')

// Services
export const getServices = () => api.get('/services/')

// Clients
export const getClients     = (params) => api.get('/clients/', { params })
export const getClient      = (id)     => api.get(`/clients/${id}/`)
export const createClient   = (data)   => api.post('/clients/', data)
export const updateClient   = (id, data) => api.patch(`/clients/${id}/`, data)

// Conversations
export const getConversations = (clientId) => api.get(`/conversations/${clientId}/`)
export const sendMessage      = (clientId, text) =>
    api.post('/conversations/send/', { client_id: clientId, message: text })

// Bot
export const toggleBot = (clientId) => api.post(`/clients/${clientId}/toggle-bot/`)
export const getBotTestHistory = () => api.get('/bot-test/')
export const testBotMessage = (text) => api.post('/bot-test/', { message: text })
export const clearBotTestHistory = () => api.post('/bot-test/clear/')

// Invoices
export const getInvoices    = ()       => api.get('/invoices/')
export const createInvoice  = (data)   => api.post('/invoices/', data)
export const getInvoice     = (id)     => api.get(`/invoices/${id}/`)
export const generatePDF    = (id)     => api.get(`/invoices/${id}/pdf/`)
export const sendInvoice    = (id)     => api.post(`/invoices/${id}/send/`)

export default api
