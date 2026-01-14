'use client'

import { useState, useCallback } from 'react'
import { createClient } from '@/utils/supabase/client'

export interface Wire {
    id: string
    canvas_id: string
    source_block_id: string
    target_block_id: string
    source_anchor: 'top' | 'bottom' | 'left' | 'right'
    target_anchor: 'top' | 'bottom' | 'left' | 'right'
    wire_type: 'depends_on' | 'blocked_by' | 'related' | 'sequence'
    label?: string | null
    line_style: 'solid' | 'dashed'
}

interface UseWiresOptions {
    canvasId: string
    initialWires?: Wire[]
}

export function useWires({ canvasId, initialWires = [] }: UseWiresOptions) {
    const [wires, setWires] = useState<Wire[]>(initialWires)
    const [isDrawing, setIsDrawing] = useState(false)
    const [drawingWire, setDrawingWire] = useState<{
        sourceBlockId: string
        sourceAnchor: Wire['source_anchor']
        mouseX: number
        mouseY: number
    } | null>(null)

    const supabase = createClient()

    // Start drawing a wire from a block anchor
    const startDrawing = useCallback((
        sourceBlockId: string,
        sourceAnchor: Wire['source_anchor'],
        mouseX: number,
        mouseY: number
    ) => {
        setIsDrawing(true)
        setDrawingWire({ sourceBlockId, sourceAnchor, mouseX, mouseY })
    }, [])

    // Update drawing position
    const updateDrawing = useCallback((mouseX: number, mouseY: number) => {
        if (!isDrawing || !drawingWire) return
        setDrawingWire((prev) => prev ? { ...prev, mouseX, mouseY } : null)
    }, [isDrawing, drawingWire])

    // Complete wire connection
    const completeDrawing = useCallback(async (
        targetBlockId: string,
        targetAnchor: Wire['target_anchor']
    ) => {
        if (!isDrawing || !drawingWire) return

        // Don't connect to self
        if (drawingWire.sourceBlockId === targetBlockId) {
            setIsDrawing(false)
            setDrawingWire(null)
            return
        }

        // Check for duplicate
        const exists = wires.some(
            (w) =>
                w.source_block_id === drawingWire.sourceBlockId &&
                w.target_block_id === targetBlockId
        )
        if (exists) {
            setIsDrawing(false)
            setDrawingWire(null)
            return
        }

        const newWire: Partial<Wire> = {
            canvas_id: canvasId,
            source_block_id: drawingWire.sourceBlockId,
            target_block_id: targetBlockId,
            source_anchor: drawingWire.sourceAnchor,
            target_anchor: targetAnchor,
            wire_type: 'depends_on',
            line_style: 'solid',
        }

        // Optimistic add
        const tempId = `temp-${Date.now()}`
        const optimisticWire = { ...newWire, id: tempId } as Wire
        setWires((prev) => [...prev, optimisticWire])

        setIsDrawing(false)
        setDrawingWire(null)

        // Persist
        const { data, error } = await supabase
            .from('wires')
            .insert(newWire)
            .select()
            .single()

        if (error) {
            console.error('Failed to create wire:', error)
            setWires((prev) => prev.filter((w) => w.id !== tempId))
            return
        }

        // Replace temp with real
        setWires((prev) =>
            prev.map((w) => (w.id === tempId ? (data as Wire) : w))
        )
    }, [isDrawing, drawingWire, canvasId, wires])

    // Cancel drawing
    const cancelDrawing = useCallback(() => {
        setIsDrawing(false)
        setDrawingWire(null)
    }, [])

    // Delete wire
    const deleteWire = useCallback(async (wireId: string) => {
        setWires((prev) => prev.filter((w) => w.id !== wireId))

        const { error } = await supabase
            .from('wires')
            .delete()
            .eq('id', wireId)

        if (error) {
            console.error('Failed to delete wire:', error)
        }
    }, [])

    // Update wire
    const updateWire = useCallback(async (wireId: string, updates: Partial<Wire>) => {
        setWires((prev) =>
            prev.map((w) => (w.id === wireId ? { ...w, ...updates } : w))
        )

        const { error } = await supabase
            .from('wires')
            .update(updates)
            .eq('id', wireId)

        if (error) {
            console.error('Failed to update wire:', error)
        }
    }, [])

    // Get wires for a specific block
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
