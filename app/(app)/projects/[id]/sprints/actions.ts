'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { isCurrentUserAdmin } from '@/lib/auth'

export async function createSprint(projectId: string, formData: FormData) {
    const supabase = await createClient()

    const isAdmin = await isCurrentUserAdmin()
    if (!isAdmin) {
        throw new Error('Permission denied: Only admins can create sprints')
    }

    const name = formData.get('name') as string
    const start_date = formData.get('start_date') as string
    const end_date = formData.get('end_date') as string
    const status = formData.get('status') as string || 'planned'

    const { error } = await supabase
        .from('sprints')
        .insert({ project_id: projectId, name, start_date, end_date, status })

    if (error) {
        throw new Error(`Failed to create sprint: ${error.message}`)
    }

    revalidatePath(`/projects/${projectId}`)
    redirect(`/projects/${projectId}`)
}

export async function updateSprint(projectId: string, sprintId: string, formData: FormData) {
    const supabase = await createClient()

    const isAdmin = await isCurrentUserAdmin()
    if (!isAdmin) {
        throw new Error('Permission denied: Only admins can update sprints')
    }

    const name = formData.get('name') as string
    const start_date = formData.get('start_date') as string
    const end_date = formData.get('end_date') as string
    const status = formData.get('status') as string

    const { error } = await supabase
        .from('sprints')
        .update({ name, start_date, end_date, status, updated_at: new Date().toISOString() })
        .eq('id', sprintId)

    if (error) {
        throw new Error(`Failed to update sprint: ${error.message}`)
    }

    revalidatePath(`/projects/${projectId}`)
    revalidatePath(`/projects/${projectId}/sprints/${sprintId}`)
    redirect(`/projects/${projectId}/sprints/${sprintId}`)
}

export async function deleteSprint(projectId: string, sprintId: string) {
    const supabase = await createClient()

    const isAdmin = await isCurrentUserAdmin()
    if (!isAdmin) {
        throw new Error('Permission denied: Only admins can delete sprints')
    }

    const { error } = await supabase
        .from('sprints')
        .delete()
        .eq('id', sprintId)

    if (error) {
        throw new Error(`Failed to delete sprint: ${error.message}`)
    }

    revalidatePath(`/projects/${projectId}`)
    redirect(`/projects/${projectId}`)
}
