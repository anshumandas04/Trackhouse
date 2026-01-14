'use client'

import { useState, useCallback, useRef, useEffect } from 'react'

interface ViewportState {
    x: number
    y: number
    zoom: number
}

interface UseCanvasOptions {
    initialViewport?: ViewportState
    minZoom?: number
    maxZoom?: number
    onViewportChange?: (viewport: ViewportState) => void
}

export function useCanvas(options: UseCanvasOptions = {}) {
    const {
        initialViewport = { x: 0, y: 0, zoom: 1 },
        minZoom = 0.25,
        maxZoom = 4,
        onViewportChange,
    } = options

    const [viewport, setViewport] = useState<ViewportState>(initialViewport)
    const [isPanning, setIsPanning] = useState(false)
    const panStartRef = useRef({ x: 0, y: 0 })
    const viewportStartRef = useRef({ x: 0, y: 0 })

    // Pan handlers
    const startPan = useCallback((clientX: number, clientY: number) => {
        setIsPanning(true)
        panStartRef.current = { x: clientX, y: clientY }
        viewportStartRef.current = { x: viewport.x, y: viewport.y }
    }, [viewport.x, viewport.y])

    const updatePan = useCallback((clientX: number, clientY: number) => {
        if (!isPanning) return

        const dx = clientX - panStartRef.current.x
        const dy = clientY - panStartRef.current.y

        setViewport((prev) => ({
            ...prev,
            x: viewportStartRef.current.x + dx,
            y: viewportStartRef.current.y + dy,
        }))
    }, [isPanning])

    const endPan = useCallback(() => {
        setIsPanning(false)
    }, [])

    // Zoom handler
    const handleZoom = useCallback((delta: number, centerX: number, centerY: number) => {
        setViewport((prev) => {
            const zoomFactor = delta > 0 ? 0.9 : 1.1
            const newZoom = Math.max(minZoom, Math.min(maxZoom, prev.zoom * zoomFactor))

            // Zoom toward cursor position
            const scale = newZoom / prev.zoom
            const newX = centerX - (centerX - prev.x) * scale
            const newY = centerY - (centerY - prev.y) * scale

            return { x: newX, y: newY, zoom: newZoom }
        })
    }, [minZoom, maxZoom])

    // Set zoom to specific level
    const setZoom = useCallback((newZoom: number) => {
        setViewport((prev) => ({
            ...prev,
            zoom: Math.max(minZoom, Math.min(maxZoom, newZoom)),
        }))
    }, [minZoom, maxZoom])

    // Reset viewport
    const resetViewport = useCallback(() => {
        setViewport({ x: 0, y: 0, zoom: 1 })
    }, [])

    // Notify on viewport change (debounced persistence)
    useEffect(() => {
        if (onViewportChange) {
            const timeout = setTimeout(() => {
                onViewportChange(viewport)
            }, 500)
            return () => clearTimeout(timeout)
        }
    }, [viewport, onViewportChange])

    // Convert screen coordinates to canvas coordinates
    const screenToCanvas = useCallback((screenX: number, screenY: number) => {
        return {
            x: (screenX - viewport.x) / viewport.zoom,
            y: (screenY - viewport.y) / viewport.zoom,
        }
    }, [viewport])

    // Convert canvas coordinates to screen coordinates
    const canvasToScreen = useCallback((canvasX: number, canvasY: number) => {
        return {
            x: canvasX * viewport.zoom + viewport.x,
            y: canvasY * viewport.zoom + viewport.y,
        }
    }, [viewport])

    return {
        viewport,
        isPanning,
        startPan,
        updatePan,
        endPan,
        handleZoom,
        setZoom,
        resetViewport,
        screenToCanvas,
        canvasToScreen,
    }
}
