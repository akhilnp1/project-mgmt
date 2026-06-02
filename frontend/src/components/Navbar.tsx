'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import Cookies from 'js-cookie'

export default function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const userStr = typeof window !== 'undefined' ? Cookies.get('user') : null
  const user = userStr ? JSON.parse(userStr) : null

  function logout() {
    Cookies.remove('token')
    Cookies.remove('user')
    router.push('/login')
  }

  const navItems = [
    {
      href: '/projects', label: 'Projects',
      icon: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
      ),
    },
    {
      href: '/tasks', label: 'Tasks',
      icon: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
        </svg>
      ),
    },
  ]

  return (
    <nav className="bg-navy-900/90 border-b border-white/10 sticky top-0 z-40 backdrop-blur-md">
      {/* Top glow line */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-500/40 to-transparent" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">

          {/* Logo + Nav */}
          <div className="flex items-center gap-6">
            <Link href="/projects" className="flex items-center gap-2.5 group">
              <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center shadow-lg shadow-brand-900/50 group-hover:shadow-brand-600/40 group-hover:scale-105 transition-all duration-200">
                <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <span className="font-semibold text-white tracking-tight">ProjectFlow</span>
            </Link>

            <div className="flex gap-1">
              {navItems.map(item => {
                const active = pathname.startsWith(item.href)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                      active
                        ? 'text-white bg-brand-600/20 border border-brand-500/30'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                    }`}
                  >
                    {item.icon}
                    {item.label}
                    {active && (
                      <span className="absolute inset-x-3 -bottom-px h-px bg-brand-400" />
                    )}
                  </Link>
                )
              })}
            </div>
          </div>

          {/* User info + logout */}
          <div className="flex items-center gap-3">
            {user && (
              <div className="flex items-center gap-2.5">
                <div className="hidden sm:flex items-center gap-2">
                  <span className="text-sm text-slate-400">{user.name}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium border ${
                    user.role === 'admin'
                      ? 'bg-accent-500/15 text-accent-400 border-accent-500/30'
                      : 'bg-brand-600/15 text-brand-400 border-brand-500/30'
                  }`}>
                    {user.role}
                  </span>
                </div>
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center text-white text-xs font-bold shadow-lg">
                  {user.name?.charAt(0).toUpperCase()}
                </div>
              </div>
            )}
            <button
              onClick={logout}
              className="flex items-center gap-1.5 text-slate-500 hover:text-red-400 transition-colors p-1.5 rounded-lg hover:bg-red-950/30 group"
              title="Sign out"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span className="text-xs hidden sm:block">Sign out</span>
            </button>
          </div>
        </div>
      </div>
    </nav>
  )
}
