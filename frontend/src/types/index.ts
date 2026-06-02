export type UserRole = 'admin' | 'developer'
export type TaskStatus = 'todo' | 'in_progress' | 'in_review' | 'done'

export interface User {
  id: number
  name: string
  email: string
  role: UserRole
  created_at: string
}

export interface Project {
  id: number
  name: string
  description?: string
  created_by: number
  creator: User
  created_at: string
  updated_at: string
  task_count?: number
}

export interface Task {
  id: number
  title: string
  description?: string
  status: TaskStatus
  project_id: number
  assigned_to?: number
  assignee?: User
  due_date?: string
  created_at: string
  updated_at: string
}

export interface PaginatedResponse<T> {
  total: number
  page: number
  page_size: number
  total_pages: number
  items: T[]
}

export interface AuthState {
  user: User | null
  token: string | null
}
