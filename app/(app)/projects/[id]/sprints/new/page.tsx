import { getCurrentUserProfile } from '@/lib/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createSprint } from '../actions'

interface NewSprintPageProps {
    params: Promise<{ id: string }>
}

export default async function NewSprintPage({ params }: NewSprintPageProps) {
    const { id: projectId } = await params
    const profile = await getCurrentUserProfile()
    if (!profile) {
        return redirect('/login')
    }

    if (profile.role !== 'admin') {
        return redirect(`/projects/${projectId}`)
    }

    const createSprintWithProjectId = createSprint.bind(null, projectId)

    return (
        <div className="p-8 max-w-2xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold">Create New Sprint</h1>
                <Link href={`/projects/${projectId}`} className="text-blue-400 hover:underline">
                    ← Back to Project
                </Link>
            </div>

            <form action={createSprintWithProjectId} className="space-y-6">
                <div>
                    <label htmlFor="name" className="block text-sm font-medium mb-2">
                        Sprint Name *
                    </label>
                    <input
                        type="text"
                        id="name"
                        name="name"
                        required
                        className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="e.g., Sprint 1"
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
                        defaultValue="planned"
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
                        className="bg-green-600 hover:bg-green-700 px-6 py-2 rounded font-medium"
                    >
                        Create Sprint
                    </button>
                    <Link
                        href={`/projects/${projectId}`}
                        className="bg-slate-600 hover:bg-slate-700 px-6 py-2 rounded font-medium"
                    >
                        Cancel
                    </Link>
                </div>
            </form>
        </div>
    )
}
