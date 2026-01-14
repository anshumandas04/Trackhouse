import { getCurrentUserProfile } from '@/lib/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createProject } from '../actions'

export default async function NewProjectPage() {
    const profile = await getCurrentUserProfile()
    if (!profile) {
        return redirect('/login')
    }

    if (profile.role !== 'admin') {
        return redirect('/projects')
    }

    return (
        <div className="p-8 max-w-2xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold">Create New Project</h1>
                <Link href="/projects" className="text-blue-400 hover:underline">
                    ← Back to Projects
                </Link>
            </div>

            <form action={createProject} className="space-y-6">
                <div>
                    <label htmlFor="name" className="block text-sm font-medium mb-2">
                        Project Name *
                    </label>
                    <input
                        type="text"
                        id="name"
                        name="name"
                        required
                        className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Enter project name"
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
                        className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Enter project description"
                    />
                </div>

                <div className="flex gap-4">
                    <button
                        type="submit"
                        className="bg-green-600 hover:bg-green-700 px-6 py-2 rounded font-medium"
                    >
                        Create Project
                    </button>
                    <Link
                        href="/projects"
                        className="bg-slate-600 hover:bg-slate-700 px-6 py-2 rounded font-medium"
                    >
                        Cancel
                    </Link>
                </div>
            </form>
        </div>
    )
}
