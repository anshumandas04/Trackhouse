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
        <div className="p-8">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <Link href={`/projects/${projectId}`} className="text-blue-400 hover:underline text-sm">
                        ← Back to Project
                    </Link>
                    <h1 className="text-3xl font-bold mt-2">{sprint.name}</h1>
                    <p className="text-gray-400 mt-2">
                        {new Date(sprint.start_date).toLocaleDateString()} - {new Date(sprint.end_date).toLocaleDateString()}
                    </p>
                </div>
                <div className="flex gap-2 items-center">
                    <span className={`text-xs px-2 py-1 rounded ${sprint.status === 'active' ? 'bg-blue-600' :
                        sprint.status === 'completed' ? 'bg-green-600' : 'bg-gray-600'
                        }`}>
                        {sprint.status}
                    </span>
                    {isAdmin && (
                        <>
                            <Link
                                href={`/projects/${projectId}/sprints/${sprintId}/edit`}
                                className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded text-sm"
                            >
                                Edit
                            </Link>
                            <DeleteButton action={deleteSprintWithIds} itemName="sprint" />
                        </>
                    )}
                </div>
            </div>

            {/* Kanban Board */}
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold">Sprint Board</h2>
                <Link
                    href={`/projects/${projectId}/tasks/new?sprint=${sprintId}`}
                    className="bg-green-600 hover:bg-green-700 px-3 py-1 rounded text-sm"
                >
                    + Add Task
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
