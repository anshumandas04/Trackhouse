/**
 * Canvas Store - Production-grade Zustand store for HeisenCore canvas.
 *
 * This file was empty and causing build errors due to missing exports.
 * Rebuilt from scratch based on usages in:
 * - WireLayer.tsx
 * - CanvasViewport.tsx
 * - Block.tsx
 * - BlockLayer.tsx
 */

import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import { createClient } from '@/utils/supabase/client'

// ============================================================================
// Types
// ============================================================================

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

export interface CanvasViewport {
    x: number
    y: number
    zoom: number
    viewMode: 'day' | 'week' | 'sprint'
}

export interface DrawingWire {
    sourceBlockId: string
    sourceAnchor: 'top' | 'bottom' | 'left' | 'right'
    mouseX: number
    mouseY: number
    snappedAnchor?: {
        blockId: string
        anchor: 'top' | 'bottom' | 'left' | 'right'
        x: number
        y: number
    }
}

export interface Interaction {
    mode: 'select' | 'pan' | 'draw_wire'
    selectedBlockId: string | null
    selectedWireId: string | null
    isDragging: boolean
    draggingBlockId: string | null
    drawingWire: DrawingWire | null
}

// ============================================================================
// Constants
// ============================================================================

export const WIRE_COLORS: Record<Wire['wire_type'], string> = {
    depends_on: '#3B82F6',  // Blue
    blocked_by: '#EF4444',  // Red
    related: '#8B5CF6',     // Purple
    sequence: '#10B981',    // Green
}

// ============================================================================
// Store Interface
// ============================================================================

interface CanvasState {
    // Data
    canvasId: string | null
    blocks: Block[]
    wires: Wire[]
    viewport: CanvasViewport
    interaction: Interaction

    // Initialization
    initialize: (canvasId: string, blocks: Block[], wires: Wire[]) => void
    initCanvas: (canvasId: string, data: { blocks: Block[]; wires: Wire[] }) => void
    reset: () => void

    // Viewport Actions
    pan: (dx: number, dy: number) => void
    zoom: (delta: number, clientX: number, clientY: number, rect: DOMRect) => void
    setViewMode: (viewMode: CanvasViewport['viewMode']) => void
    setViewport: (viewport: Partial<CanvasViewport>) => void

    // Block Actions
    addBlock: (block: Block) => void
    updateBlock: (blockId: string, updates: Partial<Block>) => void
    deleteBlock: (blockId: string) => void
    selectBlock: (blockId: string | null) => void
    startDragBlock: (blockId: string) => void
    endDragBlock: () => void

    // Wire Actions
    addWire: (wire: Wire) => void
    updateWire: (wireId: string, updates: Partial<Wire>) => void
    deleteWire: (wireId: string) => void
    selectWire: (wireId: string | null) => void

    // Wire Drawing
    startDrawingWire: (sourceBlockId: string, sourceAnchor: DrawingWire['sourceAnchor'], mouseX: number, mouseY: number) => void
    updateDrawingWire: (mouseX: number, mouseY: number, snappedAnchor?: DrawingWire['snappedAnchor']) => void
    completeDrawingWire: (targetBlockId: string, targetAnchor: Wire['target_anchor']) => void
    cancelDrawingWire: () => void
    autoConnectNeighbor: () => void
}

// ============================================================================
// Initial State
// ============================================================================

const initialInteraction: Interaction = {
    mode: 'select',
    selectedBlockId: null,
    selectedWireId: null,
    isDragging: false,
    draggingBlockId: null,
    drawingWire: null,
}

const initialViewport: CanvasViewport = {
    x: 100,
    y: 100,
    zoom: 1,
    viewMode: 'day',
}

// ============================================================================
// Store Implementation
// ============================================================================

export const useCanvasStore = create<CanvasState>()(
    immer((set, get) => ({
        // Initial State
        canvasId: null,
        blocks: [],
        wires: [],
        viewport: { ...initialViewport },
        interaction: { ...initialInteraction },

        // Initialization
        initialize: (canvasId, blocks, wires) => {
            set((state) => {
                state.canvasId = canvasId
                state.blocks = blocks
                state.wires = wires
                state.viewport = { ...initialViewport }
                state.interaction = { ...initialInteraction }
            })
        },

        // Alias for CanvasContainer.tsx compatibility
        initCanvas: (canvasId, data) => {
            set((state) => {
                state.canvasId = canvasId
                // Deduplicate blocks just in case data coming in has issues, though less likely.
                // Main fix is in addBlock above.
                state.blocks = data.blocks
                state.wires = data.wires
                // Only reset viewport if it's default to avoid jarring jumps if we repurpose this for sync
                if (state.viewport.x === initialViewport.x && state.viewport.y === initialViewport.y) {
                    state.viewport = { ...initialViewport }
                }
                state.interaction = { ...initialInteraction }
            })
        },

        reset: () => {
            set((state) => {
                state.canvasId = null
                state.blocks = []
                state.wires = []
                state.viewport = { ...initialViewport }
                state.interaction = { ...initialInteraction }
            })
        },

        // Viewport Actions
        pan: (dx, dy) => {
            set((state) => {
                state.viewport.x += dx
                state.viewport.y += dy
            })
        },

        zoom: (delta, clientX, clientY, rect) => {
            set((state) => {
                const zoomFactor = delta > 0 ? 0.9 : 1.1
                const newZoom = Math.min(Math.max(0.1, state.viewport.zoom * zoomFactor), 4)

                // Zoom towards mouse position
                const mouseX = clientX - rect.left
                const mouseY = clientY - rect.top

                const canvasX = (mouseX - state.viewport.x) / state.viewport.zoom
                const canvasY = (mouseY - state.viewport.y) / state.viewport.zoom

                state.viewport.x = mouseX - canvasX * newZoom
                state.viewport.y = mouseY - canvasY * newZoom
                state.viewport.zoom = newZoom
            })
        },

        setViewport: (viewport) => {
            set((state) => {
                Object.assign(state.viewport, viewport)
            })
        },

        setViewMode: (viewMode) => {
            set((state) => {
                state.viewport.viewMode = viewMode
            })
        },

        // Block Actions
        addBlock: (block) => {
            set((state) => {
                // Prevent duplicate blocks
                if (state.blocks.some(b => b.id === block.id)) {
                    return
                }
                state.blocks.push(block)
            })

            // Persist to database
            const supabase = createClient()
            const payload = {
                canvas_id: block.canvas_id,
                block_type: block.block_type,
                title: block.title,
                x: block.x,
                y: block.y,
                width: block.width,
                height: block.height,
                is_time_locked: block.is_time_locked,
                owner_id: block.owner_id ?? null,
            }

            supabase
                .from('blocks')
                .insert(payload)
                .select()
                .single()
                .then(({ data, error }) => {
                    if (error) {
                        console.error('Failed to persist block:', error)
                        set((state) => {
                            state.blocks = state.blocks.filter((b) => b.id !== block.id)
                        })
                    } else if (data) {
                        // Replace temp block with DB block
                        set((state) => {
                            const idx = state.blocks.findIndex((b) => b.id === block.id)
                            if (idx !== -1) {
                                state.blocks[idx] = data as Block
                            }
                        })
                    }
                })
        },

        updateBlock: (blockId, updates) => {
            set((state) => {
                const block = state.blocks.find((b) => b.id === blockId)
                if (block) {
                    Object.assign(block, updates)
                }
            })
        },

        deleteBlock: (blockId) => {
            set((state) => {
                state.blocks = state.blocks.filter((b) => b.id !== blockId)
                // Also remove connected wires
                state.wires = state.wires.filter(
                    (w) => w.source_block_id !== blockId && w.target_block_id !== blockId
                )
                if (state.interaction.selectedBlockId === blockId) {
                    state.interaction.selectedBlockId = null
                }
            })

            // Persist delete
            const supabase = createClient()
            supabase.from('blocks').delete().eq('id', blockId).then(({ error }) => {
                if (error) console.error('Failed to delete block:', error)
                else console.log('🗑️ Block deleted from DB:', blockId)
            })
        },

        selectBlock: (blockId) => {
            set((state) => {
                state.interaction.selectedBlockId = blockId
                state.interaction.selectedWireId = null // Deselect wire when selecting block
            })
        },

        startDragBlock: (blockId) => {
            set((state) => {
                state.interaction.isDragging = true
                state.interaction.draggingBlockId = blockId
            })
        },

        endDragBlock: () => {
            const state = get()
            const blockId = state.interaction.draggingBlockId
            const block = state.blocks.find((b) => b.id === blockId)

            set((stateImmer) => {
                stateImmer.interaction.isDragging = false
                stateImmer.interaction.draggingBlockId = null
            })

            // Persist position to database
            if (block) {
                const supabase = createClient()
                supabase
                    .from('blocks')
                    .update({
                        x: block.x,
                        y: block.y,
                        width: block.width,
                        height: block.height,
                        start_time: block.start_time ?? null,
                        end_time: block.end_time ?? null,
                        updated_at: new Date().toISOString(),
                    })
                    .eq('id', block.id)
                    .then(({ error }) => {
                        if (error) console.error('Failed to update block position:', error)
                        else console.log('📍 Block position persisted:', block.id)
                    })
            }
        },

        // Wire Actions
        addWire: (wire) => {
            set((state) => {
                state.wires.push(wire)
            })
        },

        updateWire: (wireId, updates) => {
            set((state) => {
                const wire = state.wires.find((w) => w.id === wireId)
                if (wire) {
                    Object.assign(wire, updates)
                }
            })
        },

        deleteWire: (wireId) => {
            set((state) => {
                state.wires = state.wires.filter((w) => w.id !== wireId)
                if (state.interaction.selectedWireId === wireId) {
                    state.interaction.selectedWireId = null
                }
            })

            // Persist delete
            const supabase = createClient()
            supabase.from('wires').delete().eq('id', wireId).then(({ error }) => {
                if (error) console.error('Failed to delete wire:', error)
                else console.log('🗑️ Wire deleted from DB:', wireId)
            })
        },

        selectWire: (wireId) => {
            set((state) => {
                state.interaction.selectedWireId = wireId
                state.interaction.selectedBlockId = null // Deselect block when selecting wire
            })
        },

        // Wire Drawing
        startDrawingWire: (sourceBlockId, sourceAnchor, mouseX, mouseY) => {
            console.log('🔌 Starting wire drawing from:', sourceBlockId, sourceAnchor)
            set((state) => {
                state.interaction.mode = 'draw_wire'
                state.interaction.drawingWire = {
                    sourceBlockId,
                    sourceAnchor,
                    mouseX,
                    mouseY,
                }
            })
        },

        updateDrawingWire: (mouseX, mouseY, snappedAnchor) => {
            set((state) => {
                if (state.interaction.drawingWire) {
                    state.interaction.drawingWire.mouseX = mouseX
                    state.interaction.drawingWire.mouseY = mouseY
                    state.interaction.drawingWire.snappedAnchor = snappedAnchor
                }
            })
        },

        completeDrawingWire: (targetBlockId, targetAnchor) => {
            const state = get()
            const drawingWire = state.interaction.drawingWire

            if (!drawingWire) {
                console.warn('No drawing wire to complete')
                return
            }

            // Prevent self-connection
            if (drawingWire.sourceBlockId === targetBlockId) {
                console.log('Cannot connect block to itself')
                set((stateImmer) => {
                    stateImmer.interaction.mode = 'select'
                    stateImmer.interaction.drawingWire = null
                })
                return
            }

            // Check for duplicate
            const exists = state.wires.some(
                (w) =>
                    w.source_block_id === drawingWire.sourceBlockId &&
                    w.target_block_id === targetBlockId
            )

            if (exists) {
                console.log('Wire already exists')
                set((stateImmer) => {
                    stateImmer.interaction.mode = 'select'
                    stateImmer.interaction.drawingWire = null
                })
                return
            }

            const newWireId = crypto.randomUUID()
            const newWire: Wire = {
                id: newWireId,
                canvas_id: state.canvasId || '',
                source_block_id: drawingWire.sourceBlockId,
                target_block_id: targetBlockId,
                source_anchor: drawingWire.sourceAnchor,
                target_anchor: targetAnchor,
                wire_type: 'depends_on',
                line_style: 'solid',
            }

            console.log('✅ Creating wire:', newWire)

            set((stateImmer) => {
                stateImmer.wires.push(newWire)
                stateImmer.interaction.mode = 'select'
                stateImmer.interaction.drawingWire = null
            })

            // Persist to database
            const supabase = createClient()
            supabase
                .from('wires')
                .insert({
                    canvas_id: newWire.canvas_id,
                    source_block_id: newWire.source_block_id,
                    target_block_id: newWire.target_block_id,
                    source_anchor: newWire.source_anchor,
                    target_anchor: newWire.target_anchor,
                    wire_type: newWire.wire_type,
                    line_style: newWire.line_style,
                })
                .select()
                .single()
                .then(({ data, error }) => {
                    if (error) {
                        console.error('Failed to persist wire:', error)
                        // Rollback
                        set((stateImmer) => {
                            stateImmer.wires = stateImmer.wires.filter((w) => w.id !== newWireId)
                        })
                    } else if (data) {
                        // Replace temp ID with real ID
                        set((stateImmer) => {
                            const wire = stateImmer.wires.find((w) => w.id === newWireId)
                            if (wire) {
                                wire.id = data.id
                            }
                        })
                    }
                })
        },

        autoConnectNeighbor: () => {
            const state = get()
            const selectedId = state.interaction.selectedBlockId
            if (!selectedId) return

            const sourceBlock = state.blocks.find(b => b.id === selectedId)
            if (!sourceBlock) return

            // Find nearest neighbor to the RIGHT (temporal flow)
            let nearest: Block | null = null
            let minDist = Infinity

            state.blocks.forEach(target => {
                if (target.id === sourceBlock.id) return

                // Only look for blocks to the right (approx)
                if (target.x < sourceBlock.x + sourceBlock.width) return

                const dist = Math.hypot(target.x - sourceBlock.x, target.y - sourceBlock.y)
                if (dist < minDist) {
                    minDist = dist
                    nearest = target
                }
            })

            if (nearest) {
                // Check if connection already exists
                const exists = state.wires.some(w =>
                    w.source_block_id === sourceBlock.id &&
                    w.target_block_id === (nearest as Block).id // cast safe because we found it
                )

                if (!exists) {
                    // Create wire
                    const newWireId = crypto.randomUUID()
                    const newWire: Wire = {
                        id: newWireId,
                        canvas_id: state.canvasId || '',
                        source_block_id: sourceBlock.id,
                        target_block_id: (nearest as Block).id,
                        source_anchor: 'right',
                        target_anchor: 'left',
                        wire_type: 'sequence',
                        line_style: 'solid',
                    }

                    set(stateImmer => {
                        stateImmer.wires.push(newWire)
                    })

                    // Persist
                    const supabase = createClient()
                    supabase.from('wires').insert(newWire).then(({ error }) => {
                        if (error) {
                            console.error('Auto-connect persistence failed:', error)
                            set(stateImmer => {
                                stateImmer.wires = stateImmer.wires.filter(w => w.id !== newWireId)
                            })
                        }
                    })

                    console.log('⚡ Auto-connected:', sourceBlock.title, '->', (nearest as Block).title)
                }
            }
        },

        cancelDrawingWire: () => {
            console.log('❌ Canceling wire drawing')
            set((state) => {
                state.interaction.mode = 'select'
                state.interaction.drawingWire = null
            })
        },
    }))
)