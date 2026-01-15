'use client'

import { useRef, useCallback, useEffect, useState } from 'react'
import { useCanvasStore } from '@/lib/store/canvas-store'
import TimeGrid from './TimeGrid'
import { StaticWireLayer, ActiveWireLayer } from './WireLayer'
import QuickCreateMenu from './QuickCreateMenu'
import BlockLayer from './BlockLayer'

interface CanvasViewportProps {
    canvasId: string
}

export default function CanvasViewport({ canvasId }: CanvasViewportProps) {
    const containerRef = useRef<HTMLDivElement>(null)
    const [quickMenu, setQuickMenu] = useState<{ x: number, y: number, sourceBlockId: string, sourceAnchor: any } | null>(null)

    const isPanning = useRef(false)
    const lastMousePos = useRef({ x: 0, y: 0 })

    // Store Selectors
    const viewport = useCanvasStore(state => state.viewport)
    const interaction = useCanvasStore(state => state.interaction)
    const blocks = useCanvasStore(state => state.blocks)

    // Actions
    const pan = useCanvasStore(state => state.pan)
    const zoom = useCanvasStore(state => state.zoom)
    const updateDrawingWire = useCanvasStore(state => state.updateDrawingWire)
    const completeDrawingWire = useCanvasStore(state => state.completeDrawingWire)
    const endDragBlock = useCanvasStore(state => state.endDragBlock)
    const cancelDrawingWire = useCanvasStore(state => state.cancelDrawingWire)
    const selectBlock = useCanvasStore(state => state.selectBlock)

    const handleWheel = useCallback((e: WheelEvent) => {
        if (e.ctrlKey || e.metaKey) {
            e.preventDefault()
            const rect = containerRef.current?.getBoundingClientRect()
            if (rect) {
                zoom(e.deltaY, e.clientX, e.clientY, rect)
            }
        } else {
            // Pan with scroll?
            if (!e.ctrlKey && !e.metaKey) {
                e.preventDefault()
                pan(-e.deltaX, -e.deltaY)
            }
        }
    }, [zoom, pan])

    const handleMouseDown = useCallback((e: React.MouseEvent) => {
        const state = useCanvasStore.getState()

        // Don't interfere if we're already drawing a wire
        if (state.interaction.drawingWire) {
            console.log('Canvas mouse down during wire drawing - preventing default behavior')
            e.preventDefault()
            e.stopPropagation()
            return
        }

        // Middle mouse or Space+Click
        if (e.button === 1 || (e.button === 0 && e.shiftKey)) { // Space+Click is common
            isPanning.current = true
            lastMousePos.current = { x: e.clientX, y: e.clientY }
            e.preventDefault()
        } else {
            // Click on background -> deselect (but not during wire drawing)
            if (e.target === e.currentTarget || (e.target as HTMLElement).getAttribute('data-canvas-bg')) {
                // Check again - wire drawing might have started
                const currentState = useCanvasStore.getState()
                if (!currentState.interaction.drawingWire) {
                    selectBlock(null)
                }
            }
        }
    }, [selectBlock])

    const handleMouseMove = useCallback((e: MouseEvent) => {
        // Pan
        if (isPanning.current) {
            const dx = e.clientX - lastMousePos.current.x
            const dy = e.clientY - lastMousePos.current.y
            pan(dx, dy)
            lastMousePos.current = { x: e.clientX, y: e.clientY }
            return
        }

        const state = useCanvasStore.getState()
        const { interaction, viewport } = state

        // Drawing Wire takes precedence over block dragging
        // Drawing Wire with MAGNETIC SNAPPING
        if (interaction.mode === 'draw_wire' && interaction.drawingWire) {
            const rect = containerRef.current?.getBoundingClientRect()
            if (rect) {
                // Calculate raw canvas position
                const rawX = (e.clientX - rect.left - viewport.x) / viewport.zoom
                const rawY = (e.clientY - rect.top - viewport.y) / viewport.zoom

                let finalX = rawX
                let finalY = rawY
                let snappedAnchor = undefined

                // Snap Threshold: Increased for better "Auto-lock" feeling
                // Was 30, now 50 base pixels + scale compensation
                const SNAP_DIST = Math.max(20, 50 / viewport.zoom)

                // Check all other blocks for nearest anchor
                const anchors: ('top' | 'bottom' | 'left' | 'right')[] = ['top', 'bottom', 'left', 'right']

                let closestSnap: { blockId: string; anchor: typeof anchors[number]; x: number; y: number; dist: number } | null = null

                for (const block of state.blocks) {
                    // Don't snap to self or source block
                    if (block.id === interaction.drawingWire.sourceBlockId) continue

                    // Quick bounding box check (more lenient)
                    // Increased leniency to catch fast moves
                    const blockCenterX = block.x + block.width / 2
                    const blockCenterY = block.y + block.height / 2
                    const maxDist = Math.max(block.width, block.height) / 2 + SNAP_DIST + 150
                    if (Math.abs(blockCenterX - rawX) > maxDist) continue
                    if (Math.abs(blockCenterY - rawY) > maxDist) continue

                    for (const anchor of anchors) {
                        // Calculate anchor pos (copied from WireLayer logic)
                        let ax = block.x
                        let ay = block.y
                        const w = block.width
                        const h = block.height

                        if (anchor === 'top') { ax += w / 2 }
                        else if (anchor === 'bottom') { ax += w / 2; ay += h }
                        else if (anchor === 'left') { ay += h / 2 }
                        else if (anchor === 'right') { ax += w; ay += h / 2 }

                        const dist = Math.hypot(rawX - ax, rawY - ay)

                        // Track closest snap
                        if (dist < SNAP_DIST && (!closestSnap || dist < closestSnap.dist)) {
                            closestSnap = { blockId: block.id, anchor, x: ax, y: ay, dist }
                        }
                    }
                }

                // Apply closest snap if found
                if (closestSnap) {
                    finalX = closestSnap.x
                    finalY = closestSnap.y
                    snappedAnchor = { blockId: closestSnap.blockId, anchor: closestSnap.anchor, x: closestSnap.x, y: closestSnap.y }
                } else {
                    // Auto-lock fallback: If inside a block, snap to center-ish (visual cue) or nearest border?
                    // Rely on mouseUp to do the forceful snap.
                }

                updateDrawingWire(finalX, finalY, snappedAnchor)
            }
        } else {
            // Dragging Block (only if not drawing wire)
            if (interaction.isDragging && interaction.draggingBlockId) {
                const dx = e.movementX / viewport.zoom
                const dy = e.movementY / viewport.zoom

                const block = state.blocks.find(b => b.id === interaction.draggingBlockId)
                if (block) {
                    state.updateBlock(block.id, { x: block.x + dx, y: block.y + dy })
                }
            }
        }

    }, [pan, updateDrawingWire])

    const handleMouseUp = useCallback((e: MouseEvent) => {
        isPanning.current = false
        const state = useCanvasStore.getState()
        const { interaction, viewport, blocks } = state

        // Wire drawing takes priority - handle it first
        if (interaction.mode === 'draw_wire' && interaction.drawingWire) {
            // Check if click was on a block by seeing if default was prevented or propagation stopped
            // If not, this is a background click - check for snap or cancel
            let targetSnap = interaction.drawingWire.snappedAnchor

            // Always do a final check at current mouse position (even if we had a previous snap)
            const rect = containerRef.current?.getBoundingClientRect()
            if (rect) {
                const rawX = (e.clientX - rect.left - viewport.x) / viewport.zoom
                const rawY = (e.clientY - rect.top - viewport.y) / viewport.zoom

                // Snap Threshold: VERY lenient on release - 80 pixels (Auto-lock logic)
                const SNAP_DIST = Math.max(40, 80 / viewport.zoom)
                const anchors: ('top' | 'bottom' | 'left' | 'right')[] = ['top', 'bottom', 'left', 'right']

                let closestSnap: { blockId: string; anchor: typeof anchors[number]; x: number; y: number; dist: number } | null = null

                if (!targetSnap) {
                    for (const block of blocks) {
                        if (block.id === interaction.drawingWire.sourceBlockId) continue

                        // Check if mouse is within block bounds OR close to it
                        if (rawX >= block.x - SNAP_DIST && rawX <= block.x + block.width + SNAP_DIST &&
                            rawY >= block.y - SNAP_DIST && rawY <= block.y + block.height + SNAP_DIST) {

                            // Find closest anchor on this block
                            for (const anchor of anchors) {
                                let ax = block.x
                                let ay = block.y
                                const w = block.width
                                const h = block.height

                                if (anchor === 'top') { ax += w / 2 }
                                else if (anchor === 'bottom') { ax += w / 2; ay += h }
                                else if (anchor === 'left') { ay += h / 2 }
                                else if (anchor === 'right') { ax += w; ay += h / 2 }

                                const dist = Math.hypot(rawX - ax, rawY - ay)
                                if (dist < SNAP_DIST * 1.5) { // Extra sticky on release
                                    if (!closestSnap || dist < closestSnap.dist) {
                                        closestSnap = { blockId: block.id, anchor, x: ax, y: ay, dist }
                                    }
                                }
                            }
                        }
                    }
                    if (closestSnap) {
                        targetSnap = { blockId: closestSnap.blockId, anchor: closestSnap.anchor, x: closestSnap.x, y: closestSnap.y }
                    }
                }
            }

            if (targetSnap) {
                console.log('✅ Auto-locking wire connection to:', targetSnap.blockId, targetSnap.anchor)
                e.stopPropagation()
                e.preventDefault()
                const completeDrawingWire = useCanvasStore.getState().completeDrawingWire
                completeDrawingWire(targetSnap.blockId, targetSnap.anchor)
                return
            } else {
                // No snap - user dropped wire in empty space
                console.log('✨ Opening Quick Create Menu')
                setQuickMenu({
                    x: e.clientX,
                    y: e.clientY,
                    sourceBlockId: interaction.drawingWire.sourceBlockId,
                    sourceAnchor: interaction.drawingWire.sourceAnchor
                })
                return
            }
        }

        // Handle block dragging
        if (interaction.isDragging) {
            endDragBlock()
        }
    }, [endDragBlock, cancelDrawingWire])

    // Global listeners
    useEffect(() => {
        window.addEventListener('mousemove', handleMouseMove)
        window.addEventListener('mouseup', handleMouseUp)
        return () => {
            window.removeEventListener('mousemove', handleMouseMove)
            window.removeEventListener('mouseup', handleMouseUp)
        }
    }, [handleMouseMove, handleMouseUp])

    // Keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Ignore if user is typing in an input or textarea
            if (
                document.activeElement instanceof HTMLInputElement ||
                document.activeElement instanceof HTMLTextAreaElement ||
                (document.activeElement as HTMLElement)?.isContentEditable
            ) {
                return
            }

            // Shift + C: Auto Connect
            if (e.shiftKey && (e.key === 'C' || e.key === 'c')) {
                e.preventDefault()
                useCanvasStore.getState().autoConnectNeighbor()
            }

            // Delete / Backspace: Delete selected item
            if (e.key === 'Delete' || e.key === 'Backspace') {
                const state = useCanvasStore.getState()
                if (state.interaction.selectedBlockId) {
                    e.preventDefault()
                    state.deleteBlock(state.interaction.selectedBlockId)
                } else if (state.interaction.selectedWireId) {
                    e.preventDefault()
                    state.deleteWire(state.interaction.selectedWireId)
                }
            }
        }

        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [])

    // Wheel listener
    useEffect(() => {
        const container = containerRef.current
        if (container) {
            container.addEventListener('wheel', handleWheel, { passive: false })
        }
        return () => {
            if (container) container.removeEventListener('wheel', handleWheel)
        }
    }, [handleWheel])

    return (
        <div
            ref={containerRef}
            className="relative w-full h-full overflow-hidden bg-[#0A0A0A] cursor-grab active:cursor-grabbing font-mono text-sm selection:bg-[#D4A853]/30 tactical-grid"
            onMouseDown={handleMouseDown}
            data-canvas-bg
            onDragOver={(e) => {
                e.preventDefault()
                e.dataTransfer.dropEffect = 'copy'
            }}
            onDrop={(e) => {
                e.preventDefault()
                const type = e.dataTransfer.getData('application/react-dnd-type')

                if (type === 'existing_task') {
                    const taskJson = e.dataTransfer.getData('application/json-task')
                    if (taskJson) {
                        try {
                            const task = JSON.parse(taskJson)
                            const rect = containerRef.current?.getBoundingClientRect()
                            if (rect) {
                                const x = (e.clientX - rect.left - viewport.x) / viewport.zoom
                                const y = (e.clientY - rect.top - viewport.y) / viewport.zoom

                                const newBlock = {
                                    id: crypto.randomUUID(),
                                    canvas_id: canvasId,
                                    task_id: task.id,
                                    block_type: 'task',
                                    title: task.title,
                                    status: task.status,
                                    priority: task.priority,
                                    x: x - 110,
                                    y: y - 60,
                                    width: 220,
                                    height: 120,
                                    is_time_locked: false,
                                    metadata: {},
                                    created_at: new Date().toISOString(),
                                    updated_at: new Date().toISOString()
                                }
                                // Add to store (persistence handled in store)
                                useCanvasStore.getState().addBlock(newBlock as any)
                            }
                        } catch (err) {
                            console.error('Failed to parse dropped task', err)
                        }
                    }
                } else if (type && ['task', 'bug', 'feature', 'meeting', 'note', 'idea'].includes(type)) {
                    // Handle new block creation from sidebar drag
                    const rect = containerRef.current?.getBoundingClientRect()
                    if (rect) {
                        const x = (e.clientX - rect.left - viewport.x) / viewport.zoom
                        const y = (e.clientY - rect.top - viewport.y) / viewport.zoom

                        const newBlock = {
                            id: crypto.randomUUID(),
                            canvas_id: canvasId,
                            block_type: type,
                            title: `New ${type.charAt(0).toUpperCase() + type.slice(1)}`,
                            status: 'todo',
                            priority: 'medium',
                            x: x - 110, // Center on mouse (assuming 220 width)
                            y: y - 60,  // Center on mouse (assuming 120 height)
                            width: 220,
                            height: 120,
                            is_time_locked: type === 'meeting',
                            metadata: {},
                            owner_id: null,
                            created_at: new Date().toISOString(),
                            updated_at: new Date().toISOString()
                        }

                        console.log('Dropping new block:', newBlock)
                        useCanvasStore.getState().addBlock(newBlock as any)
                    }
                }
            }}
        >
            {/* === TACTICAL BACKGROUND === */}
            <div className="absolute inset-0 pointer-events-none">
                {/* Radial Gradient - Command Center Glow */}
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(212,168,83,0.03),transparent_60%)]" />
                {/* Corner Vignette */}
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_40%,rgba(0,0,0,0.5)_100%)]" />
            </div>

            {/* === TRANSFORM CONTAINER === */}
            <div
                className="absolute origin-top-left will-change-transform"
                style={{
                    transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`
                }}
            >
                <TimeGrid zoom={1} viewMode="day" />
                <StaticWireLayer />
                <BlockLayer />
            </div>

            {/* Active Wire Layer */}
            <ActiveWireLayer />

            {/* === TACTICAL HUD === */}
            {/* Zoom Level */}
            <div className="absolute bottom-4 right-4 flex items-center gap-2 bg-[#0C0C0C]/90 border border-[rgba(212,168,83,0.2)] px-3 py-1.5 z-50">
                <span className="text-[8px] font-mono text-[#6B6B6B] tracking-wider">SCALE</span>
                <span className="text-xs font-mono text-[#D4A853] tracking-wider">
                    {Math.round(viewport.zoom * 100)}%
                </span>
            </div>

            {/* Coordinates Display */}
            <div className="absolute bottom-4 left-4 flex items-center gap-4 bg-[#0C0C0C]/90 border border-[rgba(212,168,83,0.2)] px-3 py-1.5 z-50">
                <div className="flex items-center gap-1">
                    <span className="text-[8px] font-mono text-[#6B6B6B]">X:</span>
                    <span className="text-[10px] font-mono text-[#4ADE80]">{Math.round(-viewport.x)}</span>
                </div>
                <div className="flex items-center gap-1">
                    <span className="text-[8px] font-mono text-[#6B6B6B]">Y:</span>
                    <span className="text-[10px] font-mono text-[#4ADE80]">{Math.round(-viewport.y)}</span>
                </div>
            </div>

            {/* Status Indicator */}
            <div className="absolute top-4 right-4 flex items-center gap-2 bg-[#0C0C0C]/90 border border-[rgba(74,222,128,0.3)] px-3 py-1.5 z-50">
                <div className="w-1.5 h-1.5 bg-[#4ADE80] status-online" />
                <span className="text-[9px] font-mono text-[#4ADE80] tracking-wider uppercase">
                    BATTLEFIELD ACTIVE
                </span>
            </div>

            {/* Mode Indicator */}
            <div className="absolute top-4 left-4 flex items-center gap-2 bg-[#0C0C0C]/90 border border-[rgba(212,168,83,0.2)] px-3 py-1.5 z-50">
                <span className="text-[9px] font-mono text-[#D4A853] tracking-wider uppercase">
                    MODE: {interaction.mode.toUpperCase()}
                </span>
                {interaction.drawingWire && (
                    <span className="text-[9px] font-mono text-[#3B82F6] tracking-wider">
                        [CONNECTING]
                    </span>
                )}
            </div>

            {/* Quick Create Menu */}
            {quickMenu && (
                <QuickCreateMenu
                    x={quickMenu.x}
                    y={quickMenu.y}
                    sourceBlockId={quickMenu.sourceBlockId}
                    sourceAnchor={quickMenu.sourceAnchor}
                    onClose={() => {
                        setQuickMenu(null)
                        useCanvasStore.getState().cancelDrawingWire()
                    }}
                />
            )}
        </div>
    )
}
