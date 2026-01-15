'use client'

import { useCallback } from 'react'
import { useCanvasStore } from '@/lib/store/canvas-store'
import type { Block } from '@/lib/store/canvas-store'
export type { Block }

interface UseBlocksOptions {
    canvasId: string
    initialBlocks?: Block[]
}

export function useBlocks({ canvasId }: UseBlocksOptions) {
    // Select state from store
    const blocks = useCanvasStore((state) => state.blocks)
    const selectedBlockId = useCanvasStore((state) => state.interaction.selectedBlockId)
    const isDragging = useCanvasStore((state) => state.interaction.isDragging)

    // Select actions
    const selectBlock = useCanvasStore((state) => state.selectBlock)
    const startDragBlock = useCanvasStore((state) => state.startDragBlock)
    const endDragBlock = useCanvasStore((state) => state.endDragBlock)
    const addBlock = useCanvasStore((state) => state.addBlock)
    const updateBlockStore = useCanvasStore((state) => state.updateBlock)
    const deleteBlockStore = useCanvasStore((state) => state.deleteBlock)

    // Handlers
    const startDrag = useCallback((blockId: string) => {
        startDragBlock(blockId)
    }, [startDragBlock])

    const updateDrag = useCallback(() => {
        // Handled by BlockLayer / canvas store logic internally.
        // No-op for this hook wrapper unless we move drag logic back to hooks (we won't).
    }, [])

    const endDrag = useCallback(() => {
        endDragBlock()
    }, [endDragBlock])

    const createBlock = useCallback((
        blockType: Block['block_type'],
        x: number,
        y: number,
        title = 'New Block'
    ) => {
        const id = `temp-${crypto.randomUUID()}`

        const block: Block = {
            id,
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
            owner_id: null,
        }

        addBlock(block)
        return block
    }, [canvasId, addBlock])

    const deleteBlock = useCallback((blockId: string) => {
        deleteBlockStore(blockId)
    }, [deleteBlockStore])

    const updateBlock = useCallback((blockId: string, updates: Partial<Block>) => {
        updateBlockStore(blockId, updates)
    }, [updateBlockStore])

    // Resize is just a specialized update
    const resizeBlock = useCallback((blockId: string, width: number, height: number) => {
        updateBlockStore(blockId, { width, height })
    }, [updateBlockStore])


    return {
        blocks,
        selectedBlockId,
        setSelectedBlockId: selectBlock,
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
