import { createClient } from '@/utils/supabase/server'
import { getCurrentUserProfile } from '@/lib/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export default async function ProjectsPage() {
    const profile = await getCurrentUserProfile()
    if (!profile) {
        return redirect('/login')
    }

    const supabase = await createClient()
    const { data: projects, error } = await supabase
        .from('projects')
        .select('*')
        .order('created_at', { ascending: false })

    if (error) {
        console.error('Error fetching projects:', error)
    }

    const isAdmin = profile.role === 'admin'

    return (
        <div className="p-8 min-h-screen bg-[#0C0C0C] tactical-grid">
            <div className="flex justify-between items-end mb-8 border-b border-[rgba(212,168,83,0.2)] pb-4">
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <div className="w-2 h-2 bg-[#D4A853] animate-pulse" />
                        <span className="text-[10px] font-mono text-[#D4A853] tracking-[0.2em] uppercase">
                            COMMAND DIRECTORY
                        </span>
                    </div>
                    <h1 className="text-3xl font-bold text-[#E5E5E5] uppercase tracking-tight">Active Operations</h1>
                </div>
                <div className="flex gap-4">
                    <Link
                        href="/dashboard"
                        className="px-4 py-2 text-[11px] text-[#6B6B6B] border border-[rgba(212,168,83,0.2)] hover:border-[#D4A853]/50 hover:text-[#D4A853] uppercase tracking-wider transition-all"
                    >
                        ← RETURN TO HQ
                    </Link>
                    {isAdmin && (
                        <Link
                            href="/projects/new"
                            className="px-4 py-2 bg-[#D4A853] text-[#0C0C0C] text-[11px] font-bold uppercase tracking-wider hover:bg-[#B8942A] transition-all"
                        >
                            + INITIATE OP
                        </Link>
                    )}
                </div>
            </div>

            {!projects || projects.length === 0 ? (
                <div className="tactical-panel p-12 text-center">
                    <div className="text-[#6B6B6B] font-mono text-sm tracking-widest uppercase mb-4">
                        NO ACTIVE OPERATIONS FOUND
                    </div>
                    {isAdmin && (
                        <p className="text-xs text-[#4ADE80] font-mono">
                            AWAITING NEW DIRECTIVES
                        </p>
                    )}
                </div>
            ) : (
                <div className="grid gap-4">
                    {projects.map((project) => (
                        <Link
                            key={project.id}
                            href={`/projects/${project.id}`}
                            className="tactical-panel p-6 group block hover:translate-x-1 transition-transform"
                        >
                            <div className="flex justify-between items-start">
                                <div>
                                    <h2 className="text-xl font-bold text-[#E5E5E5] font-mono group-hover:text-[#D4A853] transition-colors uppercase">
                                        {project.name}
                                    </h2>
                                    <p className="text-sm text-[#6B6B6B] mt-2 font-mono max-w-2xl line-clamp-1">
                                        {project.description || 'NO INTEL AVAILABLE'}
                                    </p>
                                </div>
                                <div className="flex flex-col items-end gap-2">
                                    <span className={`text-[10px] font-mono px-2 py-0.5 border ${project.status === 'active'
                                        ? 'text-[#4ADE80] border-[#4ADE80]/30 bg-[#4ADE80]/10'
                                        : 'text-[#6B6B6B] border-[#6B6B6B]/30 bg-[#1E1E1E]'
                                        } uppercase tracking-wider`}>
                                        [{project.status === 'active' ? 'OPERATIONAL' : project.status}]
                                    </span>
                                    <span className="text-[10px] font-mono text-[#6B6B6B]">
                                        ID: {project.id.slice(0, 8).toUpperCase()}
                                    </span>
                                </div>
                            </div>
                            <div className="mt-4 pt-4 border-t border-[rgba(212,168,83,0.1)] flex justify-between items-center">
                                <div className="text-[10px] font-mono text-[#6B6B6B]">
                                    ESTABLISHED: {new Date(project.created_at).toLocaleDateString().toUpperCase()}
                                </div>
                                <div className="text-[10px] text-[#D4A853] opacity-0 group-hover:opacity-100 transition-opacity uppercase tracking-wider">
                                    ACCESS DATA TERMINAL →
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    )
}
