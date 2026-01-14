'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'

export default function HeisenHeader() {
    const pathname = usePathname()

    return (
        <header className="fixed top-0 left-0 right-0 h-14 bg-[#0F1012]/80 backdrop-blur-xl border-b border-white/5 z-50 flex items-center px-4 justify-between select-none">
            {/* Logo Area */}
            <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
                    <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                    </svg>
                </div>
                <div>
                    <h1 className="text-lg font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-cyan-200 tracking-tight">
                        HeisenCore
                    </h1>
                    <p className="text-[10px] text-slate-500 font-mono leading-none tracking-widest uppercase opacity-80">
                        Visual Orchestrator
                    </p>
                </div>
            </div>

            {/* Navigation / Context */}
            <div className="flex items-center gap-1 bg-white/5 p-1 rounded-full border border-white/5">
                <nav className="flex items-center gap-1">
                    <Link
                        href="/dashboard"
                        className={`px-3 py-1 pb-1.5 text-xs font-medium rounded-full transition-all ${pathname === '/dashboard' ? 'bg-white/10 text-white shadow-sm' : 'text-slate-400 hover:text-white hover:bg-white/5'
                            }`}
                    >
                        Dashboard
                    </Link>
                    <Link
                        href="/projects"
                        className={`px-3 py-1 pb-1.5 text-xs font-medium rounded-full transition-all ${pathname?.startsWith('/projects') ? 'bg-white/10 text-white shadow-sm' : 'text-slate-400 hover:text-white hover:bg-white/5'
                            }`}
                    >
                        Projects
                    </Link>
                    <Link
                        href="/settings"
                        className={`px-3 py-1 pb-1.5 text-xs font-medium rounded-full transition-all ${pathname === '/settings' ? 'bg-white/10 text-white shadow-sm' : 'text-slate-400 hover:text-white hover:bg-white/5'
                            }`}
                    >
                        Settings
                    </Link>
                </nav>
            </div>

            {/* User / Action Area */}
            <div className="flex items-center gap-3">
                <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                <span className="text-xs text-slate-500 font-mono">Quantum State: Stable</span>
            </div>
        </header>
    )
}
