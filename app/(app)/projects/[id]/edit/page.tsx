import { createClient } from '@/utils/supabase/server'
import { getCurrentUserProfile } from '@/lib/auth'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { updateProject } from '../../actions'

interface EditProjectPageProps {
    params: Promise<{ id: string }>
}

export default async function EditProjectPage({ params }: EditProjectPageProps) {
    const { id } = await params
    const profile = await getCurrentUserProfile()
    if (!profile) {
        return redirect('/login')
    }

    if (profile.role !== 'admin') {
        return redirect(`/projects/${id}`)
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

    const updateProjectWithId = updateProject.bind(null, id)

    return (
        <div className="p-8 max-w-2xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold">Edit Project</h1>
                <Link href={`/projects/${id}`} className="text-blue-400 hover:underline">
                    ← Back to Project
                </Link>
            </div>

            <form action={updateProjectWithId} className="space-y-6">
                <div>
                    <label htmlFor="name" className="block text-sm font-medium mb-2">
                        Project Name *
                    </label>
                    <input
                        type="text"
                        id="name"
                        name="name"
                        required
                        defaultValue={project.name}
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
                        defaultValue={project.description || ''}
                        className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>

                <div>
                    <label htmlFor="status" className="block text-sm font-medium mb-2">
                        Status
                    </label>
                    <select
                        id="status"
                        name="status"
                        defaultValue={project.status}
                        className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                        <option value="active">Active</option>
                        <option value="paused">Paused</option>
                        <option value="completed">Completed</option>
                        <option value="archived">Archived</option>
                    </select>
                </div>

                <div className="flex gap-4">
                    <button
                        type="submit"
                        className="bg-blue-600 hover:bg-blue-700 px-6 py-2 rounded font-medium"
                    >
                        Save Changes
                    </button>
                    <Link
                        href={`/projects/${id}`}
                        className="bg-slate-600 hover:bg-slate-700 px-6 py-2 rounded font-medium"
                    >
                        Cancel
                    </Link>
                </div>
            </form>
        </div>
    )
}
