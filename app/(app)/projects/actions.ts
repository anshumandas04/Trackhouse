'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { isCurrentUserAdmin } from '@/lib/auth'

export async function createProject(formData: FormData) {
    const supabase = await createClient()

    // Only admin can create projects
    const isAdmin = await isCurrentUserAdmin()
    if (!isAdmin) {
        throw new Error('Permission denied: Only admins can create projects')
    }

    const name = formData.get('name') as string
    const description = formData.get('description') as string

    const { error } = await supabase
        .from('projects')
        .insert({ name, description })

    if (error) {
        throw new Error(`Failed to create project: ${error.message}`)
    }

    revalidatePath('/projects')
    redirect('/projects')
}

export async function updateProject(projectId: string, formData: FormData) {
    const supabase = await createClient()

    const isAdmin = await isCurrentUserAdmin()
    if (!isAdmin) {
        throw new Error('Permission denied: Only admins can update projects')
    }

    const name = formData.get('name') as string
    const description = formData.get('description') as string
    const status = formData.get('status') as string

    const { error } = await supabase
        .from('projects')
        .update({ name, description, status, updated_at: new Date().toISOString() })
        .eq('id', projectId)

    if (error) {
        throw new Error(`Failed to update project: ${error.message}`)
    }

    revalidatePath('/projects')
    revalidatePath(`/projects/${projectId}`)
    redirect(`/projects/${projectId}`)
}

export async function deleteProject(projectId: string) {
    const supabase = await createClient()

    const isAdmin = await isCurrentUserAdmin()
    if (!isAdmin) {
        throw new Error('Permission denied: Only admins can delete projects')
    }

    const { error } = await supabase
        .from('projects')
        .delete()
        .eq('id', projectId)

    if (error) {
        throw new Error(`Failed to delete project: ${error.message}`)
    }

    revalidatePath('/projects')
    redirect('/projects')
}
