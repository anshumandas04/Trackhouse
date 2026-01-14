import { getCurrentUserProfile } from '@/lib/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createFeature } from '../actions'

interface NewFeaturePageProps {
    params: Promise<{ id: string }>
}

export default async function NewFeaturePage({ params }: NewFeaturePageProps) {
    const { id: projectId } = await params
    const profile = await getCurrentUserProfile()
    if (!profile) {
        return redirect('/login')
    }

    if (profile.role !== 'admin') {
        return redirect(`/projects/${projectId}/features`)
    }

    const createFeatureWithProjectId = createFeature.bind(null, projectId)

    return (
        <div className="p-8 max-w-2xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold">Create New Feature</h1>
                <Link href={`/projects/${projectId}/features`} className="text-blue-400 hover:underline">
                    ← Back to Features
                </Link>
            </div>

            <form action={createFeatureWithProjectId} className="space-y-6">
                <div>
                    <label htmlFor="title" className="block text-sm font-medium mb-2">
                        Feature Title *
                    </label>
                    <input
                        type="text"
                        id="title"
                        name="title"
                        required
                        className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="e.g., User Authentication"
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
                        placeholder="Describe the feature"
                    />
                </div>

                <div className="flex gap-4">
                    <button
                        type="submit"
                        className="bg-green-600 hover:bg-green-700 px-6 py-2 rounded font-medium"
                    >
                        Create Feature
                    </button>
                    <Link
                        href={`/projects/${projectId}/features`}
                        className="bg-slate-600 hover:bg-slate-700 px-6 py-2 rounded font-medium"
                    >
                        Cancel
                    </Link>
                </div>
            </form>
        </div>
    )
}
