import { createClient } from '@/utils/supabase/server'
import { getCurrentUserProfile } from '@/lib/auth'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { updateFeature } from '../../actions'

interface EditFeaturePageProps {
    params: Promise<{ id: string; featureId: string }>
}

export default async function EditFeaturePage({ params }: EditFeaturePageProps) {
    const { id: projectId, featureId } = await params
    const profile = await getCurrentUserProfile()
    if (!profile) {
        return redirect('/login')
    }

    if (profile.role !== 'admin') {
        return redirect(`/projects/${projectId}/features`)
    }

    const supabase = await createClient()
    const { data: feature, error } = await supabase
        .from('features')
        .select('*')
        .eq('id', featureId)
        .single()

    if (error || !feature) {
        return notFound()
    }

    const updateFeatureWithIds = updateFeature.bind(null, projectId, featureId)

    return (
        <div className="p-8 max-w-2xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold">Edit Feature</h1>
                <Link href={`/projects/${projectId}/features`} className="text-blue-400 hover:underline">
                    ← Back to Features
                </Link>
            </div>

            <form action={updateFeatureWithIds} className="space-y-6">
                <div>
                    <label htmlFor="title" className="block text-sm font-medium mb-2">
                        Feature Title *
                    </label>
                    <input
                        type="text"
                        id="title"
                        name="title"
                        required
                        defaultValue={feature.title}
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
                        defaultValue={feature.description || ''}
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
                        defaultValue={feature.status}
                        className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                        <option value="open">Open</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                        <option value="closed">Closed</option>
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
