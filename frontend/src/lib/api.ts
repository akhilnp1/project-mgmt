import axios from 'axios'
import Cookies from 'js-cookie'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export const api = axios.create({
  baseURL: `${API_URL}/api/v1`,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = Cookies.get('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      Cookies.remove('token')
      if (typeof window !== 'undefined') window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

// Auth
export const authApi = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
}

// Users
export const usersApi = {
  list: (page = 1, pageSize = 50) =>
    api.get(`/users?page=${page}&page_size=${pageSize}`),
  create: (data: { name: string; email: string; password: string; role: string }) =>
    api.post('/users', data),
}

// Projects
export const projectsApi = {
  list: (page = 1, pageSize = 20) =>
    api.get(`/projects?page=${page}&page_size=${pageSize}`),
  create: (data: { name: string; description?: string }) =>
    api.post('/projects', data),
  update: (id: number, data: { name?: string; description?: string }) =>
    api.patch(`/projects/${id}`, data),
  delete: (id: number) =>
    api.delete(`/projects/${id}`),
}

// Tasks
export const tasksApi = {
  list: (params: { project_id?: number; status?: string; assigned_to?: number; page?: number; page_size?: number }) =>
    api.get('/tasks', { params }),
  create: (data: { title: string; description?: string; project_id: number; assigned_to?: number; due_date?: string; status?: string }) =>
    api.post('/tasks', data),
  updateStatus: (id: number, status: string) =>
    api.patch(`/tasks/${id}/status`, { status }),
  assign: (id: number, assigned_to: number | null) =>
    api.patch(`/tasks/${id}/assign`, { assigned_to }),
  update: (id: number, data: Partial<{ title: string; description: string; status: string; assigned_to: number; due_date: string }>) =>
    api.patch(`/tasks/${id}`, data),
}
