import { createClient } from '@/utils/supabase/server'
import { getCurrentUserProfile } from '@/lib/auth'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { updateSprint } from '../../actions'

interface EditSprintPageProps {
    params: Promise<{ id: string; sprintId: string }>
}

export default async function EditSprintPage({ params }: EditSprintPageProps) {
    const { id: projectId, sprintId } = await params
    const profile = await getCurrentUserProfile()
    if (!profile) {
        return redirect('/login')
    }

    if (profile.role !== 'admin') {
        return redirect(`/projects/${projectId}/sprints/${sprintId}`)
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

    const updateSprintWithIds = updateSprint.bind(null, projectId, sprintId)

    return (
        <div className="p-8 max-w-2xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold">Edit Sprint</h1>
                <Link href={`/projects/${projectId}/sprints/${sprintId}`} className="text-blue-400 hover:underline">
                    ← Back to Sprint
                </Link>
            </div>

            <form action={updateSprintWithIds} className="space-y-6">
                <div>
                    <label htmlFor="name" className="block text-sm font-medium mb-2">
                        Sprint Name *
                    </label>
                    <input
                        type="text"
                        id="name"
                        name="name"
                        required
                        defaultValue={sprint.name}
                        className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="start_date" className="block text-sm font-medium mb-2">
                            Start Date *
                        </label>
                        <input
                            type="date"
                            id="start_date"
                            name="start_date"
                            required
                            defaultValue={sprint.start_date}
                            className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                    <div>
                        <label htmlFor="end_date" className="block text-sm font-medium mb-2">
                            End Date *
                        </label>
                        <input
                            type="date"
                            id="end_date"
                            name="end_date"
                            required
                            defaultValue={sprint.end_date}
                            className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                </div>

                <div>
                    <label htmlFor="status" className="block text-sm font-medium mb-2">
                        Status
                    </label>
                    <select
                        id="status"
                        name="status"
                        defaultValue={sprint.status}
                        className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                        <option value="planned">Planned</option>
                        <option value="active">Active</option>
                        <option value="completed">Completed</option>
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
                        href={`/projects/${projectId}/sprints/${sprintId}`}
                        className="bg-slate-600 hover:bg-slate-700 px-6 py-2 rounded font-medium"
                    >
                        Cancel
                    </Link>
                </div>
            </form>
        </div>
    )
}
