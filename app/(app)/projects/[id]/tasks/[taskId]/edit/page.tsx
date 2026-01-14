import { createClient } from '@/utils/supabase/server'
import { getCurrentUserProfile } from '@/lib/auth'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { updateTask } from '../../actions'

interface EditTaskPageProps {
    params: Promise<{ id: string; taskId: string }>
}

export default async function EditTaskPage({ params }: EditTaskPageProps) {
    const { id: projectId, taskId } = await params
    const profile = await getCurrentUserProfile()
    if (!profile) {
        return redirect('/login')
    }

    const supabase = await createClient()

    const { data: task, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('id', taskId)
        .single()

    if (error || !task) {
        return notFound()
    }

    // Fetch sprints for dropdown
    const { data: sprints } = await supabase
        .from('sprints')
        .select('id, name')
        .eq('project_id', projectId)
        .order('start_date', { ascending: false })

    // Fetch features for dropdown
    const { data: features } = await supabase
        .from('features')
        .select('id, title')
        .eq('project_id', projectId)
        .order('title')

    // Fetch users for assignee dropdown
    const { data: users } = await supabase
        .from('profiles')
        .select('id, email, full_name')
        .order('email')

    const updateTaskWithIds = updateTask.bind(null, projectId, taskId)

    // Format due_date for datetime-local input
    const formattedDueDate = task.due_date
        ? new Date(task.due_date).toISOString().slice(0, 16)
        : ''

    return (
        <div className="p-8 max-w-2xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold">Edit Task</h1>
                <Link href={`/projects/${projectId}/tasks/${taskId}`} className="text-blue-400 hover:underline">
                    ← Back to Task
                </Link>
            </div>

            <form action={updateTaskWithIds} className="space-y-6">
                <div>
                    <label htmlFor="title" className="block text-sm font-medium mb-2">
                        Task Title *
                    </label>
                    <input
                        type="text"
                        id="title"
                        name="title"
                        required
                        defaultValue={task.title}
                        className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>

                <div>
                    <label htmlFor="description" className="block text-sm font-medium mb-2">
                        Description
                    </label>
                    <textarea
                        id="description"
                        name="description"
                        rows={4}
                        defaultValue={task.description || ''}
                        className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="sprint_id" className="block text-sm font-medium mb-2">
                            Sprint
                        </label>
                        <select
                            id="sprint_id"
                            name="sprint_id"
                            defaultValue={task.sprint_id || ''}
                            className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                            <option value="">No Sprint</option>
                            {sprints?.map((sprint) => (
                                <option key={sprint.id} value={sprint.id}>{sprint.name}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="feature_id" className="block text-sm font-medium mb-2">
                            Feature
                        </label>
                        <select
                            id="feature_id"
                            name="feature_id"
                            defaultValue={task.feature_id || ''}
                            className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                            <option value="">No Feature</option>
                            {features?.map((feature) => (
                                <option key={feature.id} value={feature.id}>{feature.title}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="status" className="block text-sm font-medium mb-2">
                            Status
                        </label>
                        <select
                            id="status"
                            name="status"
                            defaultValue={task.status}
                            className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                            <option value="todo">Todo</option>
                            <option value="in_progress">In Progress</option>
                            <option value="review">Review</option>
                            <option value="done">Done</option>
                            <option value="canceled">Canceled</option>
                        </select>
                    </div>
                    <div>
                        <label htmlFor="priority" className="block text-sm font-medium mb-2">
                            Priority
                        </label>
                        <select
                            id="priority"
                            name="priority"
                            defaultValue={task.priority}
                            className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                            <option value="urgent">Urgent</option>
                        </select>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="assignee_id" className="block text-sm font-medium mb-2">
                            Assignee
                        </label>
                        <select
                            id="assignee_id"
                            name="assignee_id"
                            defaultValue={task.assignee_id || ''}
                            className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                            <option value="">Unassigned</option>
                            {users?.map((user) => (
                                <option key={user.id} value={user.id}>{user.full_name || user.email}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="due_date" className="block text-sm font-medium mb-2">
                            Due Date
                        </label>
                        <input
                            type="datetime-local"
                            id="due_date"
                            name="due_date"
                            defaultValue={formattedDueDate}
                            className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                </div>

                <div className="flex gap-4">
                    <button
                        type="submit"
                        className="bg-blue-600 hover:bg-blue-700 px-6 py-2 rounded font-medium"
                    >
                        Save Changes
                    </button>
                    <Link
                        href={`/projects/${projectId}/tasks/${taskId}`}
                        className="bg-slate-600 hover:bg-slate-700 px-6 py-2 rounded font-medium"
                    >
                        Cancel
                    </Link>
                </div>
            </form>
        </div>
    )
}
