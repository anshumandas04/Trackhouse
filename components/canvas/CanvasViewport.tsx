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
        if (interaction.drawingWire) {
            const rect = containerRef.current?.getBoundingClientRect()
            if (rect) {
                // Calculate raw canvas position
                const rawX = (e.clientX - rect.left - viewport.x) / viewport.zoom
                const rawY = (e.clientY - rect.top - viewport.y) / viewport.zoom

                console.log('Updating wire drawing:', { rawX, rawY, mouseX: e.clientX, mouseY: e.clientY })

                let finalX = rawX
                let finalY = rawY
                let snappedAnchor = undefined

                // Snap Threshold: 30 pixels in screen space, converted to canvas space
                // This gives a more forgiving snap distance
                const SNAP_DIST = Math.max(15, 30 / viewport.zoom)

                // Check all other blocks for nearest anchor
                const anchors: ('top' | 'bottom' | 'left' | 'right')[] = ['top', 'bottom', 'left', 'right']

                let closestSnap: { blockId: string; anchor: typeof anchors[number]; x: number; y: number; dist: number } | null = null

                for (const block of state.blocks) {
                    // Don't snap to self or source block
                    if (block.id === interaction.drawingWire.sourceBlockId) continue

                    // Quick bounding box check (more lenient)
                    const blockCenterX = block.x + block.width / 2
                    const blockCenterY = block.y + block.height / 2
                    const maxDist = Math.max(block.width, block.height) / 2 + SNAP_DIST + 100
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
        // BUT: If user clicks on a block, that will handle completion via Block component
        // We only need to handle mouse up on background/canvas here
        if (interaction.drawingWire) {
            // Check if click was on a block by seeing if default was prevented or propagation stopped
            // If not, this is a background click - check for snap or cancel
            let targetSnap = interaction.drawingWire.snappedAnchor

            // Always do a final check at current mouse position (even if we had a previous snap)
            // This ensures we catch the connection even if mouse moved slightly
            const rect = containerRef.current?.getBoundingClientRect()
            if (rect) {
                // Calculate canvas position of mouse
                const rawX = (e.clientX - rect.left - viewport.x) / viewport.zoom
                const rawY = (e.clientY - rect.top - viewport.y) / viewport.zoom

                // Snap Threshold: very lenient on release - 50 pixels
                const SNAP_DIST = Math.max(30, 50 / viewport.zoom)
                const anchors: ('top' | 'bottom' | 'left' | 'right')[] = ['top', 'bottom', 'left', 'right']

                let closestSnap: { blockId: string; anchor: typeof anchors[number]; x: number; y: number; dist: number } | null = null

                for (const block of blocks) {
                    // Don't snap to self or source block
                    if (block.id === interaction.drawingWire.sourceBlockId) continue

                    // Quick bounding box check - very lenient
                    const blockCenterX = block.x + block.width / 2
                    const blockCenterY = block.y + block.height / 2
                    const maxDist = Math.max(block.width, block.height) / 2 + SNAP_DIST + 150
                    if (Math.abs(blockCenterX - rawX) > maxDist) continue
                    if (Math.abs(blockCenterY - rawY) > maxDist) continue

                    for (const anchor of anchors) {
                        // Calculate anchor pos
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

                // Use closest snap if found (overrides previous snap if closer)
                if (closestSnap) {
                    console.log('Found snap target on mouse up:', closestSnap)
                    targetSnap = { blockId: closestSnap.blockId, anchor: closestSnap.anchor, x: closestSnap.x, y: closestSnap.y }
                } else {
                    // Fallback: check if mouse is over any block (even if not on anchor)
                    // Find which block the mouse is over
                    for (const block of blocks) {
                        if (block.id === interaction.drawingWire.sourceBlockId) continue

                        // Check if mouse is within block bounds
                        if (rawX >= block.x && rawX <= block.x + block.width &&
                            rawY >= block.y && rawY <= block.y + block.height) {

                            // Mouse is over this block - determine closest anchor
                            const anchors: ('top' | 'bottom' | 'left' | 'right')[] = ['top', 'bottom', 'left', 'right']
                            let bestAnchor: typeof anchors[number] = 'right'
                            let minDist = Infinity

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
                                if (dist < minDist) {
                                    minDist = dist
                                    bestAnchor = anchor
                                }
                            }

                            console.log('Mouse is over block, using closest anchor:', { blockId: block.id, anchor: bestAnchor })
                            let ax = block.x
                            let ay = block.y
                            const w = block.width
                            const h = block.height

                            if (bestAnchor === 'top') { ax += w / 2 }
                            else if (bestAnchor === 'bottom') { ax += w / 2; ay += h }
                            else if (bestAnchor === 'left') { ay += h / 2 }
                            else if (bestAnchor === 'right') { ax += w; ay += h / 2 }

                            targetSnap = { blockId: block.id, anchor: bestAnchor, x: ax, y: ay }
                            break
                        }
                    }

                    if (!targetSnap) {
                        console.log('No block found at release position:', { rawX, rawY, SNAP_DIST })
                    }
                }
            }

            console.log('Mouse up during wire drawing, target snap:', targetSnap)

            if (targetSnap) {
                // If we have a target at mouse position, complete immediately
                console.log('✅ Completing wire connection to:', targetSnap.blockId, targetSnap.anchor)

                e.stopPropagation()
                e.preventDefault()

                const completeDrawingWire = useCanvasStore.getState().completeDrawingWire
                completeDrawingWire(targetSnap.blockId, targetSnap.anchor)

                return
            } else {
                // No snap - user dropped wire in empty space
                // OPEN QUICK CREATE MENU
                console.log('✨ Opening Quick Create Menu at:', e.clientX, e.clientY)
                setQuickMenu({
                    x: e.clientX,
                    y: e.clientY,
                    sourceBlockId: interaction.drawingWire.sourceBlockId,
                    sourceAnchor: interaction.drawingWire.sourceAnchor
                })
                // Do NOT cancel wire yet - wait for menu selection or close
                return
            }
        }

        // Handle block dragging (only if not drawing wire)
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
            className="relative w-full h-full overflow-hidden bg-[#050506] cursor-grab active:cursor-grabbing font-mono text-sm selection:bg-cyan-500/30"
            onMouseDown={handleMouseDown}
            data-canvas-bg
            onDragOver={(e) => {
                e.preventDefault()
                e.dataTransfer.dropEffect = 'copy'
            }}
            onDrop={(e) => {
                e.preventDefault()
                const type = e.dataTransfer.getData('application/react-dnd-type')

                // 1. Handle New Block Drop (from Palette) - existing logic might handle this or we add it
                // 2. Handle Existing Task Drop (from Backlog)
                if (type === 'existing_task') {
                    const taskJson = e.dataTransfer.getData('application/json-task')
                    if (taskJson) {
                        try {
                            const task = JSON.parse(taskJson)
                            const rect = containerRef.current?.getBoundingClientRect()
                            if (rect) {
                                // Calculate position
                                const x = (e.clientX - rect.left - viewport.x) / viewport.zoom
                                const y = (e.clientY - rect.top - viewport.y) / viewport.zoom

                                // Create Block from Task
                                const newBlock = {
                                    id: `block-${task.id}`, // Maintain link via ID or metadata? Better use UUID and link task_id
                                    // Actually better to use a new UUID for the block, and set task_id
                                    // But we need to import uuid here or use a helper. 
                                    // Use crypto.randomUUID() which is standard in browsers now.
                                    id: crypto.randomUUID(),
                                    canvas_id: canvasId,
                                    task_id: task.id,
                                    block_type: 'task', // Or derive from task type if we had it
                                    title: task.title,
                                    status: task.status,
                                    priority: task.priority,
                                    x: x - 110, // Center the 220px block
                                    y: y - 60,
                                    width: 220,
                                    height: 120,
                                    is_time_locked: false,
                                    metadata: {},
                                    created_at: new Date().toISOString(),
                                    updated_at: new Date().toISOString()
                                }

                                // Add to store
                                useCanvasStore.getState().addBlock(newBlock as any) // Type cast needed due to tight types

                                // Persist
                                const { createClient } = require('@/utils/supabase/client')
                                const supabase = createClient()
                                supabase.from('blocks').insert(newBlock).then()
                            }
                        } catch (err) {
                            console.error('Failed to parse dropped task', err)
                        }
                    }
                }
            }}
        >
            {/* Ambient Background Effects */}
            <div className="absolute inset-0 pointer-events-none">
                <div className="absolute top-[-50%] left-[-50%] w-[200%] h-[200%] bg-[radial-gradient(circle_at_center,rgba(56,189,248,0.03),transparent_40%)]" />
                <div className="absolute top-[20%] right-[-10%] w-[500px] h-[500px] bg-blue-900/5 blur-[100px] rounded-full" />
                <div className="absolute bottom-[-10%] left-[20%] w-[600px] h-[600px] bg-purple-900/5 blur-[120px] rounded-full" />
            </div>

            {/* Transform Container */}
            <div
                className="absolute origin-top-left will-change-transform"
                style={{
                    transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`
                }}
            >
                {/* 1. Time Grid (Bottom) */}
                <TimeGrid zoom={1} viewMode="day" />

                {/* 2. Static Wires (Z-0) */}
                <StaticWireLayer />

                {/* 3. Blocks (Z-10) */}
                <BlockLayer />

            </div>

            {/* 4. Active Wire (Screen Space Z-50) */}
            <ActiveWireLayer />

            {/* HUD Controls */}
            <div className="absolute bottom-6 right-6 bg-slate-900/90 backdrop-blur border border-slate-700/50 px-3 py-1.5 rounded-lg text-xs text-cyan-400 font-mono z-50">
                {Math.round(viewport.zoom * 100)}%
            </div>

            {/* DEBUG OVERLAY - Remove after fixing */}
            <div className="absolute top-20 right-6 pointer-events-none p-4 bg-black/50 text-[10px] text-green-400 font-mono z-[100] rounded">
                <p>Mode: {interaction.mode}</p>
                <p>Drawing: {interaction.drawingWire ? 'YES' : 'NO'}</p>
                {interaction.drawingWire && (
                    <>
                        <p>Src: {interaction.drawingWire.sourceBlockId.slice(0, 4)}</p>
                        <p>MX: {Math.round(interaction.drawingWire.mouseX)}</p>
                        <p>MY: {Math.round(interaction.drawingWire.mouseY)}</p>
                    </>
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
