'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'

export default function HeisenHeader() {
    const pathname = usePathname()

    return (
        <header className="fixed top-0 left-0 right-0 h-14 bg-[#0C0C0C]/95 backdrop-blur-sm border-b border-[rgba(212,168,83,0.2)] z-50 flex items-center px-4 justify-between select-none tactical-scanline">
            {/* === LEFT: COMMAND INSIGNIA === */}
            <div className="flex items-center gap-3">
                {/* Tactical Logo */}
                <div className="relative w-10 h-10 flex items-center justify-center">
                    {/* Outer Ring */}
                    <div className="absolute inset-0 border-2 border-[#D4A853]/40 rounded-full" />
                    {/* Inner Hexagon Shape */}
                    <div className="w-7 h-7 bg-gradient-to-br from-[#D4A853] to-[#8B6914] flex items-center justify-center clip-hexagon">
                        <svg className="w-4 h-4 text-black" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                        </svg>
                    </div>
                    {/* Targeting Dots */}
                    <div className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-1 h-1 bg-[#D4A853]" />
                    <div className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 bg-[#D4A853]" />
                </div>

                {/* Brand Text */}
                <div>
                    <h1 className="text-base font-bold tracking-[0.2em] text-[#D4A853] uppercase">
                        HEISENCORE
                    </h1>
                    <p className="text-[9px] text-[#6B6B6B] font-mono tracking-[0.3em] uppercase">
                        TACTICAL COMMAND
                    </p>
                </div>
            </div>

            {/* === CENTER: NAVIGATION CONSOLE === */}
            <nav className="flex items-center gap-1 bg-[#141414] border border-[rgba(212,168,83,0.15)] px-1 py-1">
                <NavLink href="/dashboard" active={pathname === '/dashboard'}>
                    DASHBOARD
                </NavLink>
                <NavLink href="/projects" active={pathname?.startsWith('/projects')}>
                    OPERATIONS
                </NavLink>
                <NavLink href="/upload" active={pathname?.startsWith('/upload')}>
                    INTEL UPLOAD
                </NavLink>
                <NavLink href="/analytics" active={pathname?.startsWith('/analytics')}>
                    METRICS
                </NavLink>
                <NavLink href="/settings" active={pathname?.startsWith('/settings')}>
                    CONFIG
                </NavLink>
            </nav>

            {/* === RIGHT: AI COMMAND & STATUS === */}
            <div className="flex items-center gap-3">
                {/* AI Command Button */}
                <Link
                    href="/upload"
                    className="flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-[#D4A853]/20 to-[#D4A853]/10 border border-[#D4A853]/50 hover:border-[#D4A853] hover:shadow-[0_0_15px_rgba(212,168,83,0.3)] transition-all group"
                >
                    <span className="text-sm group-hover:animate-pulse">🤖</span>
                    <span className="text-[10px] font-mono tracking-wider text-[#D4A853] uppercase">
                        AI INTEL
                    </span>
                </Link>

                {/* System Status */}
                <div className="flex items-center gap-2 px-3 py-1 bg-[#141414] border border-[rgba(74,222,128,0.3)]">
                    <div className="h-2 w-2 rounded-full bg-[#4ADE80] status-online" />
                    <span className="text-[10px] text-[#4ADE80] font-mono tracking-wider uppercase">
                        ONLINE
                    </span>
                </div>

                {/* User Badge */}
                <Link href="/settings" className="w-8 h-8 bg-[#1E1E1E] border border-[rgba(212,168,83,0.3)] flex items-center justify-center hover:bg-[#D4A853] hover:text-[#0C0C0C] transition-colors group">
                    <span className="text-[10px] font-bold text-[#D4A853] group-hover:text-[#0C0C0C]">OP</span>
                </Link>
            </div>
        </header>
    )
}

function NavLink({ href, active, children }: { href: string; active?: boolean; children: React.ReactNode }) {
    return (
        <Link
            href={href}
            className={`
                px-3 py-1.5 text-[10px] font-mono tracking-[0.15em] uppercase transition-all
                ${active
                    ? 'bg-[#D4A853]/20 text-[#D4A853] border-b-2 border-[#D4A853]'
                    : 'text-[#6B6B6B] hover:text-[#D4A853] hover:bg-[#1E1E1E]'
                }
            `}
        >
            {children}
        </Link>
    )
}

function TimeDisplay() {
    // Simple time display - in production, use state with interval
    const now = new Date()
    const hours = now.getHours().toString().padStart(2, '0')
    const minutes = now.getMinutes().toString().padStart(2, '0')
    return <span>{hours}:{minutes} UTC</span>
}
