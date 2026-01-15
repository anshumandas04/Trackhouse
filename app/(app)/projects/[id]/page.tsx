import { createClient } from '@/utils/supabase/server'
import { getCurrentUserProfile } from '@/lib/auth'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { deleteProject } from '../actions'
import DeleteButton from '@/components/forms/DeleteButton'

interface ProjectPageProps {
    params: Promise<{ id: string }>
}

export default async function ProjectDetailPage({ params }: ProjectPageProps) {
    const { id } = await params
    const profile = await getCurrentUserProfile()
    if (!profile) {
        return redirect('/login')
    }

    const supabase = await createClient()

    const { data: project, error } = await supabase
        .from('projects')
        .select('*')
        .eq('id', id)
        .single()

    if (error || !project) {
        return notFound()
    }

    // Fetch sprints for this project
    const { data: sprints } = await supabase
        .from('sprints')
        .select('*')
        .eq('project_id', id)
        .order('start_date', { ascending: false })

    // Fetch tasks for this project
    const { data: tasks } = await supabase
        .from('tasks')
        .select('*')
        .eq('project_id', id)
        .order('created_at', { ascending: false })
        .limit(10)

    // Fetch canvas for this project
    const { data: canvas } = await supabase
        .from('canvases')
        .select('id')
        .eq('project_id', id)
        .single()

    const isAdmin = profile.role === 'admin'

    const deleteProjectWithId = deleteProject.bind(null, id)


    return (
        <div className="p-8 min-h-screen bg-[#0C0C0C] tactical-grid">
            <div className="flex justify-between items-end mb-8 border-b border-[rgba(212,168,83,0.2)] pb-4">
                <div>
                    <Link href="/projects" className="text-[10px] text-[#D4A853] hover:underline uppercase tracking-wider mb-2 block font-mono">
                        ← RETURN TO OPERATIONS LIST
                    </Link>
                    <div className="flex items-center gap-2 mb-2">
                        <div className="w-2 h-2 bg-[#D4A853] animate-pulse" />
                        <span className="text-[10px] font-mono text-[#D4A853] tracking-[0.2em] uppercase">
                            OPERATION DETAILS
                        </span>
                    </div>
                    <h1 className="text-3xl font-bold text-[#E5E5E5] uppercase tracking-tight">
                        {project.name}
                    </h1>
                    <p className="text-sm text-[#6B6B6B] mt-2 font-mono max-w-2xl">{project.description || 'NO INTEL AVAILABLE'}</p>
                </div>
                <div className="flex gap-2 items-center">
                    <span className={`text-[10px] font-mono px-2 py-0.5 border ${project.status === 'active'
                        ? 'text-[#4ADE80] border-[#4ADE80]/30 bg-[#4ADE80]/10'
                        : 'text-[#6B6B6B] border-[#6B6B6B]/30 bg-[#1E1E1E]'
                        } uppercase tracking-wider`}>
                        [{project.status === 'active' ? 'OPERATIONAL' : project.status}]
                    </span>
                    {canvas && (
                        <Link
                            href={`/canvas/${canvas.id}`}
                            className="bg-[#D4A853]/10 border border-[#D4A853]/50 text-[#D4A853] hover:bg-[#D4A853] hover:text-[#0C0C0C] px-4 py-2 text-[11px] font-bold uppercase tracking-wider flex items-center gap-2 transition-all"
                        >
                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
                            </svg>
                            ENTER BATTLEFIELD
                        </Link>
                    )}
                    {isAdmin && (
                        <>
                            <Link
                                href={`/projects/${id}/edit`}
                                className="border border-[rgba(212,168,83,0.2)] text-[#6B6B6B] hover:text-[#D4A853] hover:border-[#D4A853] px-4 py-2 text-[11px] font-bold uppercase tracking-wider transition-all"
                            >
                                EDIT INTEL
                            </Link>
                            <DeleteButton action={deleteProjectWithId} itemName="operation" />
                        </>
                    )}
                </div>
            </div>

            {/* Sprints Section */}
            <section className="mb-8 tactical-panel p-6">
                <div className="flex justify-between items-center mb-6 border-b border-[rgba(212,168,83,0.1)] pb-2">
                    <h2 className="text-[#D4A853] font-mono text-xs tracking-widest uppercase flex items-center gap-2">
                        <span className="text-lg">⟳</span> CAMPAIGN PHASES (SPRINTS)
                    </h2>
                    {isAdmin && (
                        <Link
                            href={`/projects/${id}/sprints/new`}
                            className="text-[#4ADE80] text-[10px] uppercase tracking-wider hover:underline"
                        >
                            + INITIATE PHASE
                        </Link>
                    )}
                </div>
                {!sprints || sprints.length === 0 ? (
                    <p className="text-[#6B6B6B] text-xs font-mono uppercase tracking-wide">NO ACTIVE CAMPAIGNS</p>
                ) : (
                    <div className="grid gap-3">
                        {sprints.map((sprint) => (
                            <Link
                                key={sprint.id}
                                href={`/projects/${id}/sprints/${sprint.id}`}
                                className="block bg-[#0A0A0A] border border-[rgba(212,168,83,0.1)] hover:border-[#D4A853]/50 p-4 transition-all group"
                            >
                                <div className="flex justify-between items-center">
                                    <span className="font-mono text-[#E5E5E5] text-sm group-hover:text-[#D4A853] transition-colors uppercase font-bold">
                                        {sprint.name}
                                    </span>
                                    <span className={`text-[10px] font-mono px-2 py-0.5 border ${sprint.status === 'active' ? 'text-[#3B82F6] border-[#3B82F6]/30' :
                                        sprint.status === 'completed' ? 'text-[#4ADE80] border-[#4ADE80]/30' : 'text-[#6B6B6B] border-[#6B6B6B]/30'
                                        } uppercase tracking-wider`}>
                                        [{sprint.status}]
                                    </span>
                                </div>
                                <div className="text-[10px] text-[#6B6B6B] mt-2 font-mono">
                                    TIMEFRAME: {new Date(sprint.start_date).toLocaleDateString().toUpperCase()} - {new Date(sprint.end_date).toLocaleDateString().toUpperCase()}
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </section>

            {/* Features Section */}
            <section className="mb-8 tactical-panel p-6">
                <div className="flex justify-between items-center mb-6 border-b border-[rgba(212,168,83,0.1)] pb-2">
                    <h2 className="text-[#A855F7] font-mono text-xs tracking-widest uppercase flex items-center gap-2">
                        <span className="text-lg">◈</span> STRATEGIC ASSETS (FEATURES)
                    </h2>
                    <Link
                        href={`/projects/${id}/features`}
                        className="text-[#6B6B6B] text-[10px] uppercase tracking-wider hover:text-[#A855F7] hover:underline"
                    >
                        VIEW FULL MANIFEST →
                    </Link>
                </div>
            </section>

            {/* Recent Tasks Section */}
            <section className="tactical-panel p-6">
                <div className="flex justify-between items-center mb-6 border-b border-[rgba(212,168,83,0.1)] pb-2">
                    <h2 className="text-[#3B82F6] font-mono text-xs tracking-widest uppercase flex items-center gap-2">
                        <span className="text-lg">⚡</span> TACTICAL OBJECTIVES (TASKS)
                    </h2>
                    <Link
                        href={`/projects/${id}/tasks/new`}
                        className="text-[#4ADE80] text-[10px] uppercase tracking-wider hover:underline"
                    >
                        + ASSIGN OBJECTIVE
                    </Link>
                </div>
                {!tasks || tasks.length === 0 ? (
                    <p className="text-[#6B6B6B] text-xs font-mono uppercase tracking-wide">NO OBJECTIVES ASSIGNED</p>
                ) : (
                    <div className="grid gap-2">
                        {tasks.map((task) => (
                            <Link
                                key={task.id}
                                href={`/projects/${id}/tasks/${task.id}`}
                                className="flex items-center justify-between p-3 bg-[#0A0A0A] border border-[rgba(212,168,83,0.05)] hover:bg-[rgba(212,168,83,0.05)] transition-colors group"
                            >
                                <div className="flex items-center gap-3">
                                    <span className="text-[8px] font-mono text-[#D4A853] bg-[#D4A853]/10 px-1 border border-[#D4A853]/20">
                                        TSK-{task.id.slice(0, 4)}
                                    </span>
                                    <span className="text-sm font-medium text-[#E5E5E5] font-mono group-hover:text-[#D4A853] transition-colors">{task.title}</span>
                                </div>
                                <span className={`text-[10px] font-mono px-2 py-0.5 uppercase tracking-wider ${task.status === 'done' ? 'text-[#4ADE80]' :
                                    task.status === 'in_progress' ? 'text-[#3B82F6]' :
                                        task.status === 'review' ? 'text-[#D4A853]' : 'text-[#6B6B6B]'
                                    }`}>
                                    {task.status.replace('_', ' ')}
                                </span>
                            </Link>
                        ))}
                    </div>
                )}
            </section>
        </div >
    )
}
