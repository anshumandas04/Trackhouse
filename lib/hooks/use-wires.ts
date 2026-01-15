'use client'

import { useCallback } from 'react'
import { useCanvasStore } from '@/lib/store/canvas-store'
import type { Wire } from '@/lib/store/canvas-store'
export type { Wire }

interface UseWiresOptions {
    canvasId: string
    initialWires?: Wire[]
}

export function useWires({ canvasId }: UseWiresOptions) {
    // Select state
    const wires = useCanvasStore((state) => state.wires)
    const isDrawing = useCanvasStore((state) => state.interaction.mode === 'draw_wire')
    const drawingWire = useCanvasStore((state) => state.interaction.drawingWire)

    // Select actions
    const addWire = useCanvasStore((state) => state.addWire)
    const deleteWireStore = useCanvasStore((state) => state.deleteWire)
    const updateWireStore = useCanvasStore((state) => state.updateWire)
    const startDrawingWire = useCanvasStore((state) => state.startDrawingWire)
    const updateDrawingWire = useCanvasStore((state) => state.updateDrawingWire)
    const completeDrawingWire = useCanvasStore((state) => state.completeDrawingWire)
    const cancelDrawingWire = useCanvasStore((state) => state.cancelDrawingWire)

    // Handlers
    const startDrawing = useCallback((
        sourceBlockId: string,
        sourceAnchor: Wire['source_anchor'],
        mouseX: number,
        mouseY: number
    ) => {
        startDrawingWire(sourceBlockId, sourceAnchor, mouseX, mouseY)
    }, [startDrawingWire])

    const updateDrawing = useCallback((mouseX: number, mouseY: number) => {
        // Note: CanvasViewport typically handles this for the active wire visual,
        // but we expose it if needed manually.
        updateDrawingWire(mouseX, mouseY)
    }, [updateDrawingWire])

    const completeDrawing = useCallback(async (
        targetBlockId: string,
        targetAnchor: Wire['target_anchor']
    ) => {
        completeDrawingWire(targetBlockId, targetAnchor)
    }, [completeDrawingWire])

    const cancelDrawing = useCallback(() => {
        cancelDrawingWire()
    }, [cancelDrawingWire])

    const deleteWire = useCallback((wireId: string) => {
        deleteWireStore(wireId)
    }, [deleteWireStore])

    const updateWire = useCallback((wireId: string, updates: Partial<Wire>) => {
        updateWireStore(wireId, updates)
    }, [updateWireStore])

    const getWiresForBlock = useCallback((blockId: string) => {
        return {
            outgoing: wires.filter((w) => w.source_block_id === blockId),
            incoming: wires.filter((w) => w.target_block_id === blockId),
        }
    }, [wires])

    return {
        wires,
        isDrawing,
        drawingWire,
        startDrawing,
        updateDrawing,
        completeDrawing,
        cancelDrawing,
        deleteWire,
        updateWire,
        getWiresForBlock,
    }
}
