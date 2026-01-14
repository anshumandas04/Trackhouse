'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { getCurrentUserProfile } from '@/lib/auth'

export async function createTask(projectId: string, formData: FormData) {
    const supabase = await createClient()

    const profile = await getCurrentUserProfile()
    if (!profile) {
        throw new Error('Authentication required')
    }

    const title = formData.get('title') as string
    const description = formData.get('description') as string
    const sprint_id = formData.get('sprint_id') as string || null
    const feature_id = formData.get('feature_id') as string || null
    const assignee_id = formData.get('assignee_id') as string || null
    const status = formData.get('status') as string || 'todo'
    const priority = formData.get('priority') as string || 'medium'
    const due_date = formData.get('due_date') as string || null

    const { error } = await supabase
        .from('tasks')
        .insert({
            project_id: projectId,
            title,
            description,
            sprint_id: sprint_id || null,
            feature_id: feature_id || null,
            assignee_id: assignee_id || null,
            status,
            priority,
            due_date: due_date || null,
        })

    if (error) {
        throw new Error(`Failed to create task: ${error.message}`)
    }

    revalidatePath(`/projects/${projectId}`)
    if (sprint_id) {
        revalidatePath(`/projects/${projectId}/sprints/${sprint_id}`)
    }
    redirect(`/projects/${projectId}`)
}

export async function updateTask(projectId: string, taskId: string, formData: FormData) {
    const supabase = await createClient()

    const profile = await getCurrentUserProfile()
    if (!profile) {
        throw new Error('Authentication required')
    }

    const title = formData.get('title') as string
    const description = formData.get('description') as string
    const sprint_id = formData.get('sprint_id') as string || null
    const feature_id = formData.get('feature_id') as string || null
    const assignee_id = formData.get('assignee_id') as string || null
    const status = formData.get('status') as string
    const priority = formData.get('priority') as string
    const due_date = formData.get('due_date') as string || null

    const { error } = await supabase
        .from('tasks')
        .update({
            title,
            description,
            sprint_id: sprint_id || null,
            feature_id: feature_id || null,
            assignee_id: assignee_id || null,
            status,
            priority,
            due_date: due_date || null,
            updated_at: new Date().toISOString(),
        })
        .eq('id', taskId)

    if (error) {
        throw new Error(`Failed to update task: ${error.message}`)
    }

    revalidatePath(`/projects/${projectId}`)
    revalidatePath(`/projects/${projectId}/tasks/${taskId}`)
    redirect(`/projects/${projectId}/tasks/${taskId}`)
}

export async function updateTaskStatus(taskId: string, status: string, projectId: string, sprintId?: string) {
    const supabase = await createClient()

    const profile = await getCurrentUserProfile()
    if (!profile) {
        throw new Error('Authentication required')
    }

    const { error } = await supabase
        .from('tasks')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', taskId)

    if (error) {
        throw new Error(`Failed to update task status: ${error.message}`)
    }

    revalidatePath(`/projects/${projectId}`)
    if (sprintId) {
        revalidatePath(`/projects/${projectId}/sprints/${sprintId}`)
    }
}

export async function deleteTask(projectId: string, taskId: string) {
    const supabase = await createClient()

    const profile = await getCurrentUserProfile()
    if (!profile) {
        throw new Error('Authentication required')
    }

    const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', taskId)

    if (error) {
        throw new Error(`Failed to delete task: ${error.message}`)
    }

    revalidatePath(`/projects/${projectId}`)
    redirect(`/projects/${projectId}`)
}
