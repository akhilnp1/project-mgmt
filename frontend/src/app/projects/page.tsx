'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import Navbar from '@/components/Navbar'
import { projectsApi } from '@/lib/api'
import type { Project } from '@/types'

const PROJECT_COLORS = [
  'from-blue-600 to-blue-800',
  'from-violet-600 to-violet-800',
  'from-cyan-600 to-cyan-800',
  'from-indigo-600 to-indigo-800',
  'from-sky-600 to-sky-800',
  'from-purple-600 to-purple-800',
]

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ name: '', description: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [deleteId, setDeleteId] = useState<number | null>(null)

  async function fetchProjects() {
    try {
      const { data } = await projectsApi.list()
      setProjects(data.items)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchProjects() }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      await projectsApi.create(form)
      setForm({ name: '', description: '' })
      setShowModal(false)
      fetchProjects()
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to create project')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: number) {
    setDeleteId(id)
    await projectsApi.delete(id)
    setDeleteId(null)
    fetchProjects()
  }

  return (
    <>
      <Navbar />
      <div className="page-bg">
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

          {/* Header */}
          <div className="flex items-center justify-between mb-8 animate-fade-in">
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight">Projects</h1>
              <p className="text-slate-400 text-sm mt-0.5">
                {loading ? '…' : `${projects.length} project${projects.length !== 1 ? 's' : ''}`}
              </p>
            </div>
            <button
              onClick={() => setShowModal(true)}
              className="btn-primary flex items-center gap-2 text-sm"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
              </svg>
              New Project
            </button>
          </div>

          {/* Grid */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="card p-5 h-44">
                  <div className="shimmer-bg h-3 rounded w-2/3 mb-3" />
                  <div className="shimmer-bg h-3 rounded w-full mb-2" />
                  <div className="shimmer-bg h-3 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : projects.length === 0 ? (
            <div className="text-center py-28 animate-fade-in">
              <div className="w-16 h-16 bg-navy-800 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-white/10">
                <svg className="w-8 h-8 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
              <p className="text-slate-400 text-sm mb-1">No projects yet</p>
              <p className="text-slate-600 text-xs">Create your first project to get started</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {projects.map((proj, idx) => (
                <div
                  key={proj.id}
                  className="card-hover p-5 group animate-slide-up"
                  style={{ animationDelay: `${idx * 60}ms` }}
                >
                  {/* Card header */}
                  <div className="flex items-start justify-between mb-4">
                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${PROJECT_COLORS[idx % PROJECT_COLORS.length]} flex items-center justify-center text-white font-bold text-sm shadow-lg`}>
                      {proj.name.charAt(0).toUpperCase()}
                    </div>
                    <button
                      onClick={() => handleDelete(proj.id)}
                      disabled={deleteId === proj.id}
                      className="opacity-0 group-hover:opacity-100 text-slate-600 hover:text-red-400 transition-all duration-200 p-1 rounded hover:bg-red-950/40"
                    >
                      {deleteId === proj.id ? (
                        <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                        </svg>
                      ) : (
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      )}
                    </button>
                  </div>

                  <h3 className="font-semibold text-white mb-1.5 leading-tight">{proj.name}</h3>
                  {proj.description ? (
                    <p className="text-sm text-slate-400 mb-4 line-clamp-2 leading-relaxed">{proj.description}</p>
                  ) : (
                    <p className="text-sm text-slate-600 mb-4 italic">No description</p>
                  )}

                  {/* Footer */}
                  <div className="flex items-center justify-between pt-3 border-t border-white/10">
                    <div className="flex items-center gap-1.5">
                      <div className="w-1.5 h-1.5 rounded-full bg-brand-400" />
                      <span className="text-xs text-slate-500">
                        {proj.task_count ?? 0} task{(proj.task_count ?? 0) !== 1 ? 's' : ''}
                      </span>
                    </div>
                    <Link
                      href={`/tasks?project_id=${proj.id}`}
                      className="text-xs font-medium text-brand-400 hover:text-brand-300 flex items-center gap-1 group/link transition-colors"
                    >
                      View tasks
                      <svg className="w-3 h-3 group-hover/link:translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Create Project Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="card w-full max-w-md p-6 animate-scale-in border-white/10 relative">
            <div className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-brand-500/60 to-transparent" />

            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="font-semibold text-white">New Project</h2>
                <p className="text-xs text-slate-500 mt-0.5">Add a project to your workspace</p>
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
                <label className="label">Project name</label>
                <input
                  className="input"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Website Redesign"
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
                  rows={3}
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="What is this project about?"
                />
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
                  ) : 'Create project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
