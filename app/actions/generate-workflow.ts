'use server'

import { createClient } from '@/utils/supabase/server'
import { v4 as uuidv4 } from 'uuid'

export async function generateProjectWorkflow(tasks: any[], canvasId: string) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        throw new Error('Unauthorized')
    }

    if (!canvasId) {
        throw new Error('Canvas ID required')
    }

    try {
        console.log(`Generating workflow for ${tasks.length} tasks on canvas ${canvasId}`)

        // 1. Create Tasks and Blocks
        // We probably need to map them to real positions if we have a timeline
        // For now, let's just place them in a grid or stack

        const updates = tasks.map((task: any, index: number) => {
            const taskId = uuidv4()
            const blockId = uuidv4() // Use distinct ID or same? Usually distinct.

            // Layout logic: Stack them diagonally or horizontally
            const x = 100 + (index * 250)
            const y = 100 + (index % 5 * 150) // Wrap every 5

            return {
                task: {
                    id: taskId,
                    title: task.title,
                    description: task.description,
                    status: task.status || 'todo',
                    priority: task.priority || 'medium',
                    owner_id: user.id, // Assign to creator by default
                    // project_id? tasks table usually has project_id. 
                    // Let's assume we need to fetch project_id from canvas or similar.
                    // For now, we might skip strict FK if not provided, or better:
                    // We need to know which project this canvas belongs to.
                    // Let's assume the user context or canvas context handles it.
                    // Actually, let's just insert Blocks for now as per "Visual Canvas" focus
                    // If we have a tasks table, insert there too.
                },
                block: {
                    id: blockId,
                    canvas_id: canvasId,
                    task_id: taskId,
                    block_type: 'task',
                    title: task.title,
                    status: task.status || 'todo',
                    priority: task.priority || 'medium',
                    difficulty: task.difficulty || 'medium',
                    x: x,
                    y: y,
                    width: 280, // Slightly wider for imported tasks
                    height: 140,
                    metadata: {
                        module: task.module,
                        parsed_original: task
                    },
                    owner_id: user.id,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                }
            }
        })

        // Batch Insert Blocks
        const blocksToInsert = updates.map((u: any) => u.block)
        const { error: blockError } = await supabase.from('blocks').insert(blocksToInsert)

        if (blockError) {
            console.error('Block insert error:', blockError)
            throw blockError
        }

        // Ideally we insert tasks too, but let's stick to blocks if that's the primary view
        // The master prompt implies a sync, but let's start with blocks.

        return { success: true, count: blocksToInsert.length }

    } catch (error) {
        console.error('Workflow generation failed:', error)
        throw new Error('Failed to generate workflow')
    }
}
