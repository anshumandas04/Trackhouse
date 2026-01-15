import { createClient } from '@/utils/supabase/server'
import { getCurrentUserProfile } from '@/lib/auth'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { deleteSprint } from '../actions'
import KanbanBoard from '@/components/KanbanBoard'
import DeleteButton from '@/components/forms/DeleteButton'

interface SprintDetailPageProps {
    params: Promise<{ id: string; sprintId: string }>
}

export default async function SprintDetailPage({ params }: SprintDetailPageProps) {
    const { id: projectId, sprintId } = await params
    const profile = await getCurrentUserProfile()
    if (!profile) {
        return redirect('/login')
    }

    const supabase = await createClient()

    const { data: sprint, error } = await supabase
        .from('sprints')
        .select('*')
        .eq('id', sprintId)
        .single()

    if (error || !sprint) {
        return notFound()
    }

    // Fetch tasks for this sprint with assignee info
    const { data: tasks } = await supabase
        .from('tasks')
        .select(`
            id, title, status, priority, due_date,
            assignee:profiles!tasks_assignee_id_fkey(email, full_name)
        `)
        .eq('sprint_id', sprintId)
        .order('created_at', { ascending: false })

    const isAdmin = profile.role === 'admin'
    const deleteSprintWithIds = deleteSprint.bind(null, projectId, sprintId)

    return (
        <div className="p-8 font-sans">
            {/* Mission Header */}
            <div className="flex justify-between items-start mb-12 border-b border-[#333] pb-6">
                <div>
                    <Link href={`/projects/${projectId}`} className="text-[#666] hover:text-[#D4A853] text-xs font-mono uppercase tracking-widest mb-2 inline-block transition-colors">
                        &lt; Return to Operation
                    </Link>
                    <div className="flex items-center gap-4 mt-2">
                        <h1 className="text-4xl font-bold text-slate-100 tracking-tight">
                            {sprint.name}
                        </h1>
                        <span className={`text-[10px] px-2 py-0.5 rounded border uppercase tracking-widest font-mono ${sprint.status === 'active' ? 'bg-blue-500/10 text-blue-400 border-blue-500/30' :
                                sprint.status === 'completed' ? 'bg-green-500/10 text-green-400 border-green-500/30' :
                                    'bg-gray-500/10 text-gray-400 border-gray-500/30'
                            }`}>
                            {sprint.status}
                        </span>
                    </div>
                    <p className="text-[#666] font-mono text-xs mt-2 uppercase tracking-wide">
                        TIMEFRAME: <span className="text-slate-400">{new Date(sprint.start_date).toLocaleDateString()}</span> — <span className="text-slate-400">{new Date(sprint.end_date).toLocaleDateString()}</span>
                    </p>
                </div>

                <div className="flex gap-3">
                    {isAdmin && (
                        <>
                            <Link
                                href={`/projects/${projectId}/sprints/${sprintId}/edit`}
                                className="border border-[#333] hover:border-[#D4A853] text-slate-400 hover:text-[#D4A853] px-4 py-2 rounded-sm text-xs font-mono uppercase tracking-wider transition-all"
                            >
                                Configure
                            </Link>
                            <DeleteButton action={deleteSprintWithIds} itemName="sprint" />
                        </>
                    )}
                </div>
            </div>

            {/* Board Controls */}
            <div className="flex justify-between items-end mb-6">
                <div>
                    <h2 className="text-[#D4A853] text-sm font-mono uppercase tracking-[0.2em] mb-1">Tactical Board</h2>
                    <p className="text-[#444] text-xs">Drag and drop assets to update status</p>
                </div>
                <Link
                    href={`/projects/${projectId}/tasks/new?sprint=${sprintId}`}
                    className="bg-[#D4A853] text-black hover:bg-[#E5B964] px-4 py-2 rounded-sm text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-[0_0_15px_-3px_rgba(212,168,83,0.3)] transition-all"
                >
                    <span>+ Deploy Asset</span>
                </Link>
            </div>

            <KanbanBoard
                projectId={projectId}
                sprintId={sprintId}
                initialTasks={tasks as any || []}
            />
        </div>
    )
}
