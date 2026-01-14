'use client'

import { useState } from 'react'
import Link from 'next/link'
import { signout } from '@/app/(auth)/actions'
import { RoleBadge } from '@/components/ui/Badge'

interface TopbarProps {
    user: {
        email: string
        full_name: string | null
        role: string
    }
}

export default function Topbar({ user }: TopbarProps) {
    const [showMenu, setShowMenu] = useState(false)

    return (
        <header className="fixed top-0 left-64 right-0 h-16 bg-slate-900/50 backdrop-blur-xl border-b border-slate-700/50 flex items-center justify-between px-8 z-30">
            {/* Breadcrumb area - can be enhanced later */}
            <div className="flex items-center gap-4">
                <h1 className="text-lg font-semibold text-white">Dashboard</h1>
            </div>

            {/* User menu */}
            <div className="relative">
                <button
                    onClick={() => setShowMenu(!showMenu)}
                    className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-slate-800/50 transition-colors"
                >
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                        <span className="text-white text-sm font-medium">
                            {(user.full_name || user.email).charAt(0).toUpperCase()}
                        </span>
                    </div>
                    <div className="text-left hidden sm:block">
                        <div className="text-sm font-medium text-white">
                            {user.full_name || user.email.split('@')[0]}
                        </div>
                        <RoleBadge role={user.role} />
                    </div>
                    <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                </button>

                {showMenu && (
                    <>
                        <div className="fixed inset-0" onClick={() => setShowMenu(false)} />
                        <div className="absolute right-0 top-full mt-2 w-48 bg-slate-800 border border-slate-700/50 rounded-xl shadow-xl py-2">
                            <div className="px-4 py-2 border-b border-slate-700/50">
                                <div className="text-sm font-medium text-white">{user.full_name || 'User'}</div>
                                <div className="text-xs text-slate-400">{user.email}</div>
                            </div>
                            <Link
                                href="/settings"
                                className="block px-4 py-2 text-sm text-slate-300 hover:bg-slate-700/50"
                                onClick={() => setShowMenu(false)}
                            >
                                Settings
                            </Link>
                            <form action={signout}>
                                <button
                                    type="submit"
                                    className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-slate-700/50"
                                >
                                    Sign out
                                </button>
                            </form>
                        </div>
                    </>
                )}
            </div>
        </header>
    )
}
