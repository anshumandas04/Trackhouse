'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { isCurrentUserAdmin } from '@/lib/auth'

export async function createFeature(projectId: string, formData: FormData) {
    const supabase = await createClient()

    const isAdmin = await isCurrentUserAdmin()
    if (!isAdmin) {
        throw new Error('Permission denied: Only admins can create features')
    }

    const title = formData.get('title') as string
    const description = formData.get('description') as string

    const { error } = await supabase
        .from('features')
        .insert({ project_id: projectId, title, description })

    if (error) {
        throw new Error(`Failed to create feature: ${error.message}`)
    }

    revalidatePath(`/projects/${projectId}`)
    redirect(`/projects/${projectId}/features`)
}

export async function updateFeature(projectId: string, featureId: string, formData: FormData) {
    const supabase = await createClient()

    const isAdmin = await isCurrentUserAdmin()
    if (!isAdmin) {
        throw new Error('Permission denied: Only admins can update features')
    }

    const title = formData.get('title') as string
    const description = formData.get('description') as string
    const status = formData.get('status') as string

    const { error } = await supabase
        .from('features')
        .update({ title, description, status, updated_at: new Date().toISOString() })
        .eq('id', featureId)

    if (error) {
        throw new Error(`Failed to update feature: ${error.message}`)
    }

    revalidatePath(`/projects/${projectId}`)
    revalidatePath(`/projects/${projectId}/features/${featureId}`)
    redirect(`/projects/${projectId}/features`)
}

export async function deleteFeature(projectId: string, featureId: string) {
    const supabase = await createClient()

    const isAdmin = await isCurrentUserAdmin()
    if (!isAdmin) {
        throw new Error('Permission denied: Only admins can delete features')
    }

    const { error } = await supabase
        .from('features')
        .delete()
        .eq('id', featureId)

    if (error) {
        throw new Error(`Failed to delete feature: ${error.message}`)
    }

    revalidatePath(`/projects/${projectId}`)
    redirect(`/projects/${projectId}/features`)
}
