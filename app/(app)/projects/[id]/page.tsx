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
        <div className="p-8">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <Link href="/projects" className="text-blue-400 hover:underline text-sm">
                        ← Back to Projects
                    </Link>
                    <h1 className="text-3xl font-bold mt-2">{project.name}</h1>
                    <p className="text-gray-400 mt-2">{project.description || 'No description'}</p>
                </div>
                <div className="flex gap-2 items-center">
                    <span className={`text-xs px-2 py-1 rounded ${project.status === 'active' ? 'bg-green-600' : 'bg-gray-600'}`}>
                        {project.status}
                    </span>
                    {canvas && (
                        <Link
                            href={`/canvas/${canvas.id}`}
                            className="bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded text-sm flex items-center gap-2"
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
                            </svg>
                            Canvas
                        </Link>
                    )}
                    {isAdmin && (
                        <>
                            <Link
                                href={`/projects/${id}/edit`}
                                className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded text-sm"
                            >
                                Edit
                            </Link>
                            <DeleteButton action={deleteProjectWithId} itemName="project" />
                        </>
                    )}
                </div>
            </div>

            {/* Sprints Section */}
            <section className="mb-8">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-semibold">Sprints</h2>
                    {isAdmin && (
                        <Link
                            href={`/projects/${id}/sprints/new`}
                            className="bg-green-600 hover:bg-green-700 px-3 py-1 rounded text-sm"
                        >
                            + New Sprint
                        </Link>
                    )}
                </div>
                {!sprints || sprints.length === 0 ? (
                    <p className="text-gray-400">No sprints yet.</p>
                ) : (
                    <div className="grid gap-3">
                        {sprints.map((sprint) => (
                            <Link
                                key={sprint.id}
                                href={`/projects/${id}/sprints/${sprint.id}`}
                                className="block bg-slate-800 hover:bg-slate-700 p-4 rounded border border-slate-700"
                            >
                                <div className="flex justify-between items-center">
                                    <span className="font-medium">{sprint.name}</span>
                                    <span className={`text-xs px-2 py-1 rounded ${sprint.status === 'active' ? 'bg-blue-600' :
                                        sprint.status === 'completed' ? 'bg-green-600' : 'bg-gray-600'
                                        }`}>
                                        {sprint.status}
                                    </span>
                                </div>
                                <div className="text-xs text-gray-500 mt-2">
                                    {new Date(sprint.start_date).toLocaleDateString()} - {new Date(sprint.end_date).toLocaleDateString()}
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </section>

            {/* Features Section */}
            <section className="mb-8">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-semibold">Features</h2>
                    <Link
                        href={`/projects/${id}/features`}
                        className="text-blue-400 hover:underline text-sm"
                    >
                        View All →
                    </Link>
                </div>
            </section>

            {/* Recent Tasks Section */}
            <section>
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-semibold">Recent Tasks</h2>
                    <Link
                        href={`/projects/${id}/tasks/new`}
                        className="bg-green-600 hover:bg-green-700 px-3 py-1 rounded text-sm"
                    >
                        + New Task
                    </Link>
                </div>
                {!tasks || tasks.length === 0 ? (
                    <p className="text-gray-400">No tasks yet.</p>
                ) : (
                    <div className="grid gap-2">
                        {tasks.map((task) => (
                            <Link
                                key={task.id}
                                href={`/projects/${id}/tasks/${task.id}`}
                                className="block bg-slate-800 hover:bg-slate-700 p-3 rounded border border-slate-700"
                            >
                                <div className="flex justify-between items-center">
                                    <span>{task.title}</span>
                                    <span className={`text-xs px-2 py-1 rounded ${task.status === 'done' ? 'bg-green-600' :
                                        task.status === 'in_progress' ? 'bg-blue-600' :
                                            task.status === 'review' ? 'bg-yellow-600' : 'bg-gray-600'
                                        }`}>
                                        {task.status}
                                    </span>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </section>
        </div>
    )
}
