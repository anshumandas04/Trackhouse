import { createClient } from '@/utils/supabase/server'
import { getCurrentUserProfile } from '@/lib/auth'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { deleteTask } from '../actions'
import TaskNotes from './TaskNotes'
import DeleteButton from '@/components/forms/DeleteButton'

interface TaskDetailPageProps {
    params: Promise<{ id: string; taskId: string }>
}

export default async function TaskDetailPage({ params }: TaskDetailPageProps) {
    const { id: projectId, taskId } = await params
    const profile = await getCurrentUserProfile()
    if (!profile) {
        return redirect('/login')
    }

    const supabase = await createClient()

    const { data: task, error } = await supabase
        .from('tasks')
        .select(`
      *,
      assignee:profiles!tasks_assignee_id_fkey(id, email, full_name),
      sprint:sprints(id, name),
      feature:features(id, title)
    `)
        .eq('id', taskId)
        .single()

    if (error || !task) {
        return notFound()
    }

    const deleteTaskWithIds = deleteTask.bind(null, projectId, taskId)

    const priorityColors: Record<string, string> = {
        low: 'bg-gray-600',
        medium: 'bg-blue-600',
        high: 'bg-orange-600',
        urgent: 'bg-red-600',
    }

    const statusColors: Record<string, string> = {
        todo: 'bg-gray-600',
        in_progress: 'bg-blue-600',
        review: 'bg-yellow-600',
        done: 'bg-green-600',
        canceled: 'bg-red-800',
    }

    return (
        <div className="p-8">
            <div className="flex justify-between items-start mb-8">
                <div>
                    <Link href={`/projects/${projectId}`} className="text-blue-400 hover:underline text-sm">
                        ← Back to Project
                    </Link>
                    <h1 className="text-3xl font-bold mt-2">{task.title}</h1>
                    <div className="flex gap-2 mt-3">
                        <span className={`text-xs px-2 py-1 rounded ${statusColors[task.status] || 'bg-gray-600'}`}>
                            {task.status.replace('_', ' ')}
                        </span>
                        <span className={`text-xs px-2 py-1 rounded ${priorityColors[task.priority] || 'bg-gray-600'}`}>
                            {task.priority}
                        </span>
                    </div>
                </div>
                <div className="flex gap-2">
                    <Link
                        href={`/projects/${projectId}/tasks/${taskId}/edit`}
                        className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded text-sm"
                    >
                        Edit
                    </Link>
                    <DeleteButton action={deleteTaskWithIds} itemName="task" />
                </div>
            </div>

            <div className="grid grid-cols-3 gap-8">
                {/* Main content */}
                <div className="col-span-2 space-y-6">
                    <section>
                        <h2 className="text-lg font-semibold mb-2">Description</h2>
                        <div className="bg-slate-800 p-4 rounded-lg">
                            {task.description || <span className="text-gray-500">No description</span>}
                        </div>
                    </section>

                    {/* Task Notes Section */}
                    <TaskNotes taskId={taskId} currentUserId={profile.id} />
                </div>

                {/* Sidebar */}
                <div className="space-y-6">
                    <section className="bg-slate-800 p-4 rounded-lg">
                        <h3 className="font-semibold mb-4">Details</h3>
                        <dl className="space-y-3 text-sm">
                            <div className="flex justify-between">
                                <dt className="text-gray-400">Assignee</dt>
                                <dd>{task.assignee?.full_name || task.assignee?.email || 'Unassigned'}</dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-gray-400">Sprint</dt>
                                <dd>
                                    {task.sprint ? (
                                        <Link href={`/projects/${projectId}/sprints/${task.sprint.id}`} className="text-blue-400 hover:underline">
                                            {task.sprint.name}
                                        </Link>
                                    ) : 'None'}
                                </dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-gray-400">Feature</dt>
                                <dd>{task.feature?.title || 'None'}</dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-gray-400">Due Date</dt>
                                <dd>{task.due_date ? new Date(task.due_date).toLocaleDateString() : 'Not set'}</dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-gray-400">Created</dt>
                                <dd>{new Date(task.created_at).toLocaleDateString()}</dd>
                            </div>
                        </dl>
                    </section>
                </div>
            </div>
        </div>
    )
}
