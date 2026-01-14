'use client'

import { useState, useCallback, useRef } from 'react'
import { createClient } from '@/utils/supabase/client'

export interface Block {
    id: string
    canvas_id: string
    task_id?: string | null
    block_type: 'task' | 'bug' | 'feature' | 'meeting' | 'note' | 'idea'
    title: string
    description?: string | null
    status: string
    priority: string
    x: number
    y: number
    width: number
    height: number
    start_time?: string | null
    end_time?: string | null
    is_time_locked: boolean
    owner_id?: string | null
    created_at?: string
    updated_at?: string
    metadata: Record<string, unknown>
}

interface UseBlocksOptions {
    canvasId: string
    initialBlocks?: Block[]
}

export function useBlocks({ canvasId, initialBlocks = [] }: UseBlocksOptions) {
    const [blocks, setBlocks] = useState<Block[]>(initialBlocks)
    const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null)
    const [isDragging, setIsDragging] = useState(false)
    const dragStartRef = useRef<{ x: number; y: number; blockX: number; blockY: number } | null>(null)

    const supabase = createClient()

    // Optimistic block update (for instant drag feedback)
    const updateBlockLocal = useCallback((blockId: string, updates: Partial<Block>) => {
        setBlocks((prev) =>
            prev.map((block) =>
                block.id === blockId ? { ...block, ...updates } : block
            )
        )
    }, [])

    // Persist block to database
    const persistBlock = useCallback(async (blockId: string, updates: Partial<Block>) => {
        const { error } = await supabase
            .from('blocks')
            .update({ ...updates, updated_at: new Date().toISOString() })
            .eq('id', blockId)

        if (error) {
            console.error('Failed to persist block:', error)
            // Could add rollback logic here
        }
    }, [])

    // Start dragging
    const startDrag = useCallback((blockId: string, clientX: number, clientY: number, canvasX: number, canvasY: number) => {
        const block = blocks.find((b) => b.id === blockId)
        if (!block) return

        setIsDragging(true)
        setSelectedBlockId(blockId)
        dragStartRef.current = {
            x: canvasX,
            y: canvasY,
            blockX: block.x,
            blockY: block.y,
        }
    }, [blocks])

    // Update drag position (local only for performance)
    const updateDrag = useCallback((canvasX: number, canvasY: number) => {
        if (!isDragging || !dragStartRef.current || !selectedBlockId) return

        const dx = canvasX - dragStartRef.current.x
        const dy = canvasY - dragStartRef.current.y

        updateBlockLocal(selectedBlockId, {
            x: dragStartRef.current.blockX + dx,
            y: dragStartRef.current.blockY + dy,
        })
    }, [isDragging, selectedBlockId, updateBlockLocal])

    // End drag and persist
    const endDrag = useCallback(async () => {
        if (!isDragging || !selectedBlockId) return

        setIsDragging(false)
        dragStartRef.current = null

        const block = blocks.find((b) => b.id === selectedBlockId)
        if (block) {
            await persistBlock(selectedBlockId, { x: block.x, y: block.y })
        }
    }, [isDragging, selectedBlockId, blocks, persistBlock])

    // Create new block
    const createBlock = useCallback(async (
        blockType: Block['block_type'],
        x: number,
        y: number,
        title: string = 'New Block'
    ) => {
        // Fetch current user
        const { data: { user }, error: userError } = await supabase.auth.getUser()

        if (!user || userError) {
            console.error('User not authenticated')
            return null
        }

        const newBlock: Partial<Block> = {
            canvas_id: canvasId,
            block_type: blockType,
            title,
            status: 'todo',
            priority: 'medium',
            x,
            y,
            width: 220,
            height: 120,
            is_time_locked: blockType === 'meeting',
            metadata: {},
            owner_id: user.id, // Explicitly set owner
        }

        // Optimistic add
        const tempId = `temp-${Date.now()}`
        const optimisticBlock = { ...newBlock, id: tempId } as Block
        setBlocks((prev) => [...prev, optimisticBlock])
        setSelectedBlockId(tempId)

        // Persist
        const { data, error } = await supabase
            .from('blocks')
            .insert(newBlock)
            .select()
            .single()

        if (error) {
            console.error('Failed to create block. Error details:', JSON.stringify(error, null, 2))
            console.error('Payload attempted:', JSON.stringify(newBlock, null, 2))
            setBlocks((prev) => prev.filter((b) => b.id !== tempId))
            return null
        }

        // Replace temp with real
        setBlocks((prev) =>
            prev.map((b) => (b.id === tempId ? (data as Block) : b))
        )
        setSelectedBlockId(data.id)

        return data as Block
    }, [canvasId])

    // Delete block
    const deleteBlock = useCallback(async (blockId: string) => {
        // Optimistic delete
        setBlocks((prev) => prev.filter((b) => b.id !== blockId))
        if (selectedBlockId === blockId) {
            setSelectedBlockId(null)
        }

        const { error } = await supabase
            .from('blocks')
            .delete()
            .eq('id', blockId)

        if (error) {
            console.error('Failed to delete block:', error)
            // Could refetch here
        }
    }, [selectedBlockId])

    // Resize block
    const resizeBlock = useCallback(async (blockId: string, width: number, height: number) => {
        updateBlockLocal(blockId, { width, height })
        await persistBlock(blockId, { width, height })
    }, [updateBlockLocal, persistBlock])

    // Update block content
    const updateBlock = useCallback(async (blockId: string, updates: Partial<Block>) => {
        updateBlockLocal(blockId, updates)
        await persistBlock(blockId, updates)
    }, [updateBlockLocal, persistBlock])

    const selectedBlock = blocks.find((b) => b.id === selectedBlockId) || null

    return {
        blocks,
        selectedBlock,
        selectedBlockId,
        setSelectedBlockId,
        isDragging,
        startDrag,
        updateDrag,
        endDrag,
        createBlock,
        deleteBlock,
        resizeBlock,
        updateBlock,
    }
}
