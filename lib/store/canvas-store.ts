import { create } from 'zustand'
import { v4 as uuidv4 } from 'uuid'
import type { Block } from '@/lib/hooks/use-blocks'
import type { Wire } from '@/lib/hooks/use-wires'
import { createClient } from '@/utils/supabase/client'

// Constants
export const WIRE_COLORS: Record<Wire['wire_type'], string> = {
    depends_on: '#3B82F6', // Blue
    blocked_by: '#EF4444', // Red
    related: '#8B5CF6',    // Purple
    sequence: '#10B981',   // Green
}

const supabase = createClient()

interface CanvasState {
    // Data
    canvasId: string | null
    blocks: Block[]
    wires: Wire[]

    // Viewport
    viewport: { x: number; y: number; zoom: number; viewMode: 'day' | 'week' | 'sprint' }

    // Interaction
    interaction: {
        mode: 'select' | 'pan'
        selectedBlockId: string | null
        selectedWireId: string | null
        isDragging: boolean
        draggingBlockId: string | null
        hoveredBlockId: string | null
        drawingWire: {
            sourceBlockId: string
            sourceAnchor: Wire['source_anchor']
            mouseX: number
            mouseY: number
            snappedAnchor?: { // New: Optional snap target
                blockId: string
                anchor: Wire['target_anchor']
                x: number
                y: number
            }
        } | null
    }

    // Actions
    initCanvas: (canvasId: string, buffers: { blocks: Block[], wires: Wire[] }) => void
    setViewport: (viewport: { x: number; y: number; zoom: number; viewMode: 'day' | 'week' | 'sprint' }) => void
    setViewMode: (mode: 'day' | 'week' | 'sprint') => void
    pan: (dx: number, dy: number) => void
    zoom: (delta: number, clientX: number, clientY: number, containerRect: DOMRect) => void

    // Block Actions
    addBlock: (block: Block) => void
    updateBlock: (blockId: string, updates: Partial<Block>) => void
    deleteBlock: (blockId: string) => void
    selectBlock: (blockId: string | null) => void
    startDragBlock: (blockId: string) => void
    endDragBlock: () => void

    // Wire Actions
    startDrawingWire: (sourceBlockId: string, sourceAnchor: Wire['source_anchor'], mouseX: number, mouseY: number) => void
    updateDrawingWire: (mouseX: number, mouseY: number, snappedAnchor?: { blockId: string, anchor: Wire['target_anchor'], x: number, y: number }) => void
    completeDrawingWire: (targetBlockId: string, targetAnchor: Wire['target_anchor']) => void
    cancelDrawingWire: () => void
    selectWire: (wireId: string | null) => void
    deleteWire: (wireId: string) => void
    updateWire: (wireId: string, updates: Partial<Wire>) => void
}

export const useCanvasStore = create<CanvasState>((set, get) => ({
    // Initial State
    canvasId: null,
    blocks: [],
    wires: [],
    viewport: { x: 0, y: 0, zoom: 1, viewMode: 'day' },
    interaction: {
        mode: 'select',
        selectedBlockId: null,
        selectedWireId: null,
        isDragging: false,
        draggingBlockId: null,
        hoveredBlockId: null,
        drawingWire: null
    },

    // Initialization
    initCanvas: (canvasId, { blocks, wires }) => set({
        canvasId,
        blocks,
        wires
    }),

    // Viewport Actions
    setViewport: (viewport) => set({ viewport }),
    setViewMode: (mode) => set((state) => ({ viewport: { ...state.viewport, viewMode: mode } })),

    pan: (dx, dy) => set((state) => ({
        viewport: { ...state.viewport, x: state.viewport.x + dx, y: state.viewport.y + dy }
    })),

    zoom: (delta, clientX, clientY, containerRect) => set((state) => {
        const ZOOM_SENSITIVITY = 0.001
        const MIN_ZOOM = 0.1
        const MAX_ZOOM = 5

        const newZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, state.viewport.zoom - delta * ZOOM_SENSITIVITY))

        // Calculate zoom around cursor
        const mouseX = clientX - containerRect.left
        const mouseY = clientY - containerRect.top

        // Canvas coordinates before zoom
        const canvasX = (mouseX - state.viewport.x) / state.viewport.zoom
        const canvasY = (mouseY - state.viewport.y) / state.viewport.zoom

        // New viewport position to keep cursor fixed
        const newX = mouseX - canvasX * newZoom
        const newY = mouseY - canvasY * newZoom

        return {
            viewport: { ...state.viewport, x: newX, y: newY, zoom: newZoom }
        }
    }),

    // Block Actions
    addBlock: (block) => set((state) => ({ blocks: [...state.blocks, block] })),

    updateBlock: (blockId, updates) => {
        set((state) => ({
            blocks: state.blocks.map((b) => b.id === blockId ? { ...b, ...updates } : b)
        }))

        // Debounced persistence is handled in the UI layer calling this, 
        // OR we can add a side-effect subscriber. For now, we update local state fast.
    },

    deleteBlock: (blockId) => {
        set((state) => ({
            blocks: state.blocks.filter((b) => b.id !== blockId),
            wires: state.wires.filter((w) => w.source_block_id !== blockId && w.target_block_id !== blockId),
            interaction: {
                ...state.interaction,
                selectedBlockId: state.interaction.selectedBlockId === blockId ? null : state.interaction.selectedBlockId
            }
        }))
        // Persist delete
        supabase.from('blocks').delete().eq('id', blockId).then()
    },

    selectBlock: (blockId) => set((state) => ({
        interaction: { ...state.interaction, selectedBlockId: blockId, selectedWireId: null }
    })),

    startDragBlock: (blockId) => set((state) => ({
        interaction: { ...state.interaction, isDragging: true, draggingBlockId: blockId }
    })),

    endDragBlock: () => {
        const state = get()
        const blockId = state.interaction.draggingBlockId

        if (blockId) {
            const block = state.blocks.find(b => b.id === blockId)
            if (block) {
                // Persist new position immediately on end drag
                supabase.from('blocks').update({ x: block.x, y: block.y, updated_at: new Date().toISOString() }).eq('id', blockId).then()
            }
        }

        set((state) => ({
            interaction: { ...state.interaction, isDragging: false, draggingBlockId: null }
        }))
    },

    // Wire Actions
    startDrawingWire: (sourceBlockId, sourceAnchor, mouseX, mouseY) => {
        console.log('startDrawingWire called:', { sourceBlockId, sourceAnchor, mouseX, mouseY })
        set((state) => ({
            interaction: {
                ...state.interaction,
                drawingWire: { sourceBlockId, sourceAnchor, mouseX, mouseY }
            }
        }))
    },

    updateDrawingWire: (mouseX, mouseY, snappedAnchor) => {
        const state = get()
        if (!state.interaction.drawingWire) {
            console.warn('updateDrawingWire called but no wire drawing active')
            return
        }
        set((state) => {
            if (!state.interaction.drawingWire) return {}
            return {
                interaction: {
                    ...state.interaction,
                    drawingWire: {
                        ...state.interaction.drawingWire,
                        mouseX,
                        mouseY,
                        snappedAnchor // Update snap (can be undefined - that's OK)
                    }
                }
            }
        })
    },

    completeDrawingWire: (targetBlockId, targetAnchor) => {
        const state = get()
        const drawing = state.interaction.drawingWire
        console.log('completeDrawingWire called:', { targetBlockId, targetAnchor, drawing })
        
        if (!drawing || !state.canvasId) {
            console.warn('Cannot complete wire: no drawing wire or canvasId')
            return
        }

        // Validate connection
        if (drawing.sourceBlockId === targetBlockId) {
            console.warn('Cannot connect wire to itself')
            get().cancelDrawingWire()
            return
        }

        // Check for duplicate wire - database only allows one wire per block pair
        // So we need to check if a wire already exists between these blocks
        const existingWire = state.wires.find(w =>
            w.source_block_id === drawing.sourceBlockId &&
            w.target_block_id === targetBlockId
        )
        if (existingWire) {
            // If exact same wire (same anchors), cancel
            if (existingWire.source_anchor === drawing.sourceAnchor && 
                existingWire.target_anchor === targetAnchor) {
                console.warn('Exact duplicate wire already exists - same anchors:', existingWire)
                get().cancelDrawingWire()
                return
            }
            
            // Wire exists but with different anchors - update it instead of creating new
            console.log('Wire exists between blocks with different anchors - updating existing wire:', existingWire.id)
            const updatedWire = {
                ...existingWire,
                source_anchor: drawing.sourceAnchor,
                target_anchor: targetAnchor,
                wire_type: existingWire.wire_type, // Keep existing type
                line_style: existingWire.line_style, // Keep existing style
            }
            
            set((state) => ({
                wires: state.wires.map(w => w.id === existingWire.id ? updatedWire : w),
                interaction: { ...state.interaction, drawingWire: null }
            }))
            
            // Persist update
            supabase.from('wires').update({
                source_anchor: drawing.sourceAnchor,
                target_anchor: targetAnchor
            }).eq('id', existingWire.id).then(({ error }) => {
                if (error) {
                    console.error('Failed to update wire:', error)
                } else {
                    console.log('✅ Wire updated successfully')
                }
            })
            
            return
        }

        const newWire: Wire = {
            id: uuidv4(),
            canvas_id: state.canvasId,
            source_block_id: drawing.sourceBlockId,
            target_block_id: targetBlockId,
            source_anchor: drawing.sourceAnchor,
            target_anchor: targetAnchor,
            wire_type: 'depends_on',
            line_style: 'solid'
        }

        console.log('Creating new wire:', newWire)
        
        // Add wire optimistically first
        set((state) => ({
            wires: [...state.wires, newWire],
            interaction: { ...state.interaction, drawingWire: null }
        }))

        console.log('Wire added to store, persisting to database...')

        // Persist to database
        supabase.from('wires').insert(newWire).then(({ data, error }) => {
            if (error) {
                console.error('❌ Failed to persist wire to database:', error)
                console.error('Error details:', JSON.stringify(error, null, 2))
                // Remove the wire from store if persistence failed
                set((state) => ({ wires: state.wires.filter(w => w.id !== newWire.id) }))
            } else {
                console.log('✅ Wire persisted successfully to database:', data)
                // Optionally update with database-assigned ID if needed
                if (data && data[0] && data[0].id !== newWire.id) {
                    set((state) => ({
                        wires: state.wires.map(w => 
                            w.id === newWire.id ? { ...w, id: data[0].id } : w
                        )
                    }))
                }
            }
        }).catch((err) => {
            console.error('❌ Exception while persisting wire:', err)
        })
    },

    cancelDrawingWire: () => {
        console.log('⚠️ CANCEL DRAWING WIRE CALLED - Stack trace:', new Error().stack)
        set((state) => ({
            interaction: { ...state.interaction, drawingWire: null }
        }))
    },

    selectWire: (wireId) => set((state) => ({
        interaction: { ...state.interaction, selectedWireId: wireId, selectedBlockId: null }
    })),

    deleteWire: (wireId) => {
        set((state) => ({
            wires: state.wires.filter(w => w.id !== wireId),
            interaction: {
                ...state.interaction,
                selectedWireId: state.interaction.selectedWireId === wireId ? null : state.interaction.selectedWireId
            }
        }))
        supabase.from('wires').delete().eq('id', wireId).then()
    },

    updateWire: (wireId, updates) => {
        set((state) => ({
            wires: state.wires.map((w) => w.id === wireId ? { ...w, ...updates } : w)
        }))
        supabase.from('wires').update(updates).eq('id', wireId).then()
    }
}))
