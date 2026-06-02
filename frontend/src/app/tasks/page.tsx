'use client'
import { useEffect, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Navbar from '@/components/Navbar'
import { tasksApi, projectsApi, usersApi } from '@/lib/api'
import type { Task, Project, User, TaskStatus } from '@/types'

const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  in_review: 'In Review',
  done: 'Done',
}

const STATUS_CONFIG: Record<TaskStatus, { badge: string; column: string; dot: string; count: string }> = {
  todo: {
    badge: 'badge-todo',
    column: 'border-t-slate-600',
    dot: 'bg-slate-500',
    count: 'bg-slate-800 text-slate-400',
  },
  in_progress: {
    badge: 'badge-in_progress',
    column: 'border-t-blue-500',
    dot: 'bg-blue-400',
    count: 'bg-blue-950/60 text-blue-400',
  },
  in_review: {
    badge: 'badge-in_review',
    column: 'border-t-amber-500',
    dot: 'bg-amber-400',
    count: 'bg-amber-950/60 text-amber-400',
  },
  done: {
    badge: 'badge-done',
    column: 'border-t-emerald-500',
    dot: 'bg-emerald-400',
    count: 'bg-emerald-950/60 text-emerald-400',
  },
}

function TaskBadge({ status }: { status: TaskStatus }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${STATUS_CONFIG[status].badge}`}>
      {STATUS_LABELS[status]}
    </span>
  )
}

function formatDate(dateStr?: string) {
  if (!dateStr) return null
  const d = new Date(dateStr)
  const now = new Date()
  const diff = d.getTime() - now.getTime()
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24))
  if (days < 0) return { label: `${Math.abs(days)}d overdue`, overdue: true }
  if (days === 0) return { label: 'Due today', overdue: false }
  if (days <= 3) return { label: `${days}d left`, overdue: false }
  return { label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), overdue: false }
}

function TasksContent() {
  const searchParams = useSearchParams()
  const projectIdParam = searchParams.get('project_id')

  const [tasks, setTasks] = useState<Task[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [filterProject, setFilterProject] = useState(projectIdParam || '')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterUser, setFilterUser] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [updatingId, setUpdatingId] = useState<number | null>(null)

  const [form, setForm] = useState({
    title: '', description: '', project_id: projectIdParam || '',
    assigned_to: '', due_date: '', status: 'todo',
  })

  async function fetchTasks() {
    setLoading(true)
    try {
      const params: any = { page_size: 100 }
      if (filterProject) params.project_id = parseInt(filterProject)
      if (filterStatus) params.status = filterStatus
      if (filterUser) params.assigned_to = parseInt(filterUser)
      const { data } = await tasksApi.list(params)
      setTasks(data.items)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    Promise.all([projectsApi.list(1, 100), usersApi.list(1, 100)]).then(([p, u]) => {
      setProjects(p.data.items)
      setUsers(u.data.items)
    })
  }, [])

  useEffect(() => { fetchTasks() }, [filterProject, filterStatus, filterUser])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!form.project_id) return setError('Please select a project')
    setSaving(true)
    setError('')
    try {
      const payload: any = {
        title: form.title,
        project_id: parseInt(form.project_id),
        status: form.status,
      }
      if (form.description) payload.description = form.description
      if (form.assigned_to) payload.assigned_to = parseInt(form.assigned_to)
      if (form.due_date) payload.due_date = form.due_date
      await tasksApi.create(payload)
      setShowModal(false)
      setForm({ title: '', description: '', project_id: '', assigned_to: '', due_date: '', status: 'todo' })
      fetchTasks()
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to create task')
    } finally {
      setSaving(false)
    }
  }

  async function handleStatusChange(taskId: number, status: string) {
    setUpdatingId(taskId)
    try {
      await tasksApi.updateStatus(taskId, status)
      await fetchTasks()
    } finally {
      setUpdatingId(null)
    }
  }

  const grouped = (['todo', 'in_progress', 'in_review', 'done'] as TaskStatus[]).reduce((acc, s) => {
    acc[s] = tasks.filter(t => t.status === s)
    return acc
  }, {} as Record<TaskStatus, Task[]>)

  const hasFilters = filterProject || filterStatus || filterUser

  return (
    <>
      <Navbar />
      <div className="page-bg">
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

          {/* Header */}
          <div className="flex items-center justify-between mb-6 animate-fade-in">
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight">Tasks</h1>
              <p className="text-slate-400 text-sm mt-0.5">
                {loading ? '…' : `${tasks.length} task${tasks.length !== 1 ? 's' : ''}`}
                {hasFilters && <span className="text-brand-400 ml-1">· filtered</span>}
              </p>
            </div>
            <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2 text-sm">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
              </svg>
              New Task
            </button>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap gap-2 mb-6 animate-fade-in">
            <select
              className="input w-auto text-sm"
              value={filterProject}
              onChange={e => setFilterProject(e.target.value)}
            >
              <option value="">All projects</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select
              className="input w-auto text-sm"
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
            >
              <option value="">All statuses</option>
              {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <select
              className="input w-auto text-sm"
              value={filterUser}
              onChange={e => setFilterUser(e.target.value)}
            >
              <option value="">All assignees</option>
              {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
            {hasFilters && (
              <button
                onClick={() => { setFilterProject(''); setFilterStatus(''); setFilterUser('') }}
                className="btn-secondary text-sm flex items-center gap-1.5"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                Clear
              </button>
            )}
          </div>

          {/* Kanban Board */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {(['todo','in_progress','in_review','done'] as TaskStatus[]).map(s => (
                <div key={s} className={`card p-4 border-t-2 ${STATUS_CONFIG[s].column}`}>
                  <div className="flex items-center gap-2 mb-4">
                    <div className={`w-2 h-2 rounded-full ${STATUS_CONFIG[s].dot}`} />
                    <div className="shimmer-bg h-3 rounded w-24" />
                  </div>
                  {[...Array(3)].map((_, j) => (
                    <div key={j} className="card p-3 mb-2">
                      <div className="shimmer-bg h-3 rounded w-3/4 mb-2" />
                      <div className="shimmer-bg h-3 rounded w-1/2" />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {(['todo', 'in_progress', 'in_review', 'done'] as TaskStatus[]).map(status => (
                <div
                  key={status}
                  className={`card p-4 border-t-2 ${STATUS_CONFIG[status].column} animate-slide-up`}
                >
                  {/* Column header */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${STATUS_CONFIG[status].dot}`} />
                      <span className="text-sm font-medium text-slate-300">{STATUS_LABELS[status]}</span>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_CONFIG[status].count}`}>
                      {grouped[status].length}
                    </span>
                  </div>

                  {/* Task cards */}
                  <div className="space-y-2 min-h-[60px]">
                    {grouped[status].map((task, tidx) => {
                      const dateInfo = formatDate(task.due_date)
                      return (
                        <div
                          key={task.id}
                          className={`bg-navy-800/60 rounded-lg p-3 border border-white/10 hover:border-white/15 transition-all duration-200 group animate-slide-up ${
                            updatingId === task.id ? 'opacity-50' : ''
                          }`}
                          style={{ animationDelay: `${tidx * 40}ms` }}
                        >
                          <p className="text-sm font-medium text-slate-200 mb-2 leading-snug">{task.title}</p>

                          {task.description && (
                            <p className="text-xs text-slate-500 mb-2 line-clamp-2 leading-relaxed">{task.description}</p>
                          )}

                          <div className="flex items-center justify-between mb-2">
                            {task.assignee ? (
                              <div className="flex items-center gap-1.5">
                                <div className="w-5 h-5 rounded-full bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center text-white text-xs font-bold">
                                  {task.assignee.name.charAt(0)}
                                </div>
                                <span className="text-xs text-slate-500">{task.assignee.name}</span>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-700 italic">Unassigned</span>
                            )}
                            {dateInfo && (
                              <span className={`text-xs font-medium ${dateInfo.overdue ? 'text-red-400' : 'text-slate-500'}`}>
                                {dateInfo.label}
                              </span>
                            )}
                          </div>

                          {/* Status dropdown */}
                          <div className="pt-2 border-t border-white/10">
                            <select
                              className="w-full text-xs py-1 px-2 bg-navy-900/60 border border-white/10 rounded-md text-slate-400 focus:outline-none focus:ring-1 focus:ring-brand-500/50 hover:border-white/20 transition-colors"
                              value={task.status}
                              onChange={e => handleStatusChange(task.id, e.target.value)}
                              disabled={updatingId === task.id}
                            >
                              {Object.entries(STATUS_LABELS).map(([v, l]) => (
                                <option key={v} value={v}>{l}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      )
                    })}

                    {grouped[status].length === 0 && (
                      <div className="text-center py-8 text-xs text-slate-700 border border-dashed border-white/10 rounded-lg">
                        No tasks
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Create Task Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="card w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto animate-scale-in border-white/10 relative">
            <div className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-brand-500/60 to-transparent" />

            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="font-semibold text-white">New Task</h2>
                <p className="text-xs text-slate-500 mt-0.5">Add a task to a project</p>
              </div>
              <button
                onClick={() => { setShowModal(false); setError('') }}
                className="text-slate-500 hover:text-slate-300 transition-colors p-1 rounded hover:bg-white/5"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {error && (
              <div className="mb-4 px-3 py-2 bg-red-950/60 border border-red-800/50 rounded-lg text-red-400 text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="label">Title</label>
                <input
                  className="input"
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  placeholder="What needs to be done?"
                  required
                  autoFocus
                />
              </div>
              <div>
                <label className="label">
                  Description
                  <span className="normal-case text-slate-600 ml-1 font-normal">optional</span>
                </label>
                <textarea
                  className="input resize-none"
                  rows={2}
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Additional details…"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Project <span className="text-red-400 normal-case">*</span></label>
                  <select
                    className="input"
                    value={form.project_id}
                    onChange={e => setForm(f => ({ ...f, project_id: e.target.value }))}
                    required
                  >
                    <option value="">Select project</option>
                    {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Status</label>
                  <select
                    className="input"
                    value={form.status}
                    onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                  >
                    {Object.entries(STATUS_LABELS).map(([v, l]) => (
                      <option key={v} value={v}>{l}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Assignee</label>
                  <select
                    className="input"
                    value={form.assigned_to}
                    onChange={e => setForm(f => ({ ...f, assigned_to: e.target.value }))}
                  >
                    <option value="">Unassigned</option>
                    {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Due date</label>
                  <input
                    type="date"
                    className="input"
                    value={form.due_date}
                    onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))}
                  />
                </div>
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => { setShowModal(false); setError('') }}
                  className="btn-secondary flex-1 text-sm"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary flex-1 text-sm">
                  {saving ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                      </svg>
                      Creating…
                    </span>
                  ) : 'Create task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

export default function TasksPage() {
  return (
    <Suspense fallback={
      <div className="page-bg min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <svg className="w-8 h-8 text-brand-500 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
          </svg>
          <p className="text-slate-500 text-sm">Loading tasks…</p>
        </div>
      </div>
    }>
      <TasksContent />
    </Suspense>
  )
}
