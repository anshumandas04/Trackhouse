/**
 * Timeline Math Utilities for HeisenCore Canvas
 *
 * Provides functions to convert between:
 * - Dates ↔ X-coordinates on the canvas
 * - X-coordinates ↔ Dates
 *
 * Uses a fixed epoch and configurable day width for consistent positioning.
 */

// Epoch: January 1, 2024 (anchor point for all date calculations)
export const TIMELINE_EPOCH = new Date(2024, 0, 1)

// Pixels per day at zoom = 1
export const DAY_WIDTH = 100

/**
 * Calculate the number of days between two dates
 */
export function differenceInDays(date1: Date, date2: Date): number {
    const diffTime = date1.getTime() - date2.getTime()
    return Math.floor(diffTime / (1000 * 60 * 60 * 24))
}

/**
 * Convert a date string to X-coordinate on the canvas
 *
 * @param date - ISO date string (e.g., "2024-03-15")
 * @param zoom - Current zoom level (default: 1)
 * @returns X coordinate in canvas space
 */
export function dateToX(date: string | Date, zoom: number = 1): number {
    const d = typeof date === 'string' ? new Date(date) : date
    const days = differenceInDays(d, TIMELINE_EPOCH)
    return days * DAY_WIDTH * zoom
}

/**
 * Convert an X-coordinate to a Date
 *
 * @param x - X coordinate in canvas space
 * @param zoom - Current zoom level (default: 1)
 * @returns Date object corresponding to the X position
 */
export function xToDate(x: number, zoom: number = 1): Date {
    const days = Math.round(x / (DAY_WIDTH * zoom))
    const date = new Date(TIMELINE_EPOCH)
    date.setDate(date.getDate() + days)
    return date
}

/**
 * Format a date for display in the timeline grid
 *
 * @param date - Date to format
 * @param viewMode - 'day' | 'week' | 'sprint'
 * @returns Formatted string for display
 */
export function formatTimelineDate(date: Date, viewMode: 'day' | 'week' | 'sprint'): string {
    const options: Intl.DateTimeFormatOptions = {
        month: 'short',
        day: 'numeric',
    }

    if (viewMode === 'day') {
        return date.toLocaleDateString('en-US', { weekday: 'short', ...options })
    } else if (viewMode === 'week') {
        // Show "Week of Mar 15"
        return `Week of ${date.toLocaleDateString('en-US', options)}`
    } else {
        // Sprint: "Sprint 3" (compute sprint number from epoch)
        const days = differenceInDays(date, TIMELINE_EPOCH)
        const sprintNumber = Math.floor(days / 14) + 1 // 2-week sprints
        return `Sprint ${sprintNumber}`
    }
}

/**
 * Get the width of a time unit in pixels
 *
 * @param viewMode - 'day' | 'week' | 'sprint'
 * @param zoom - Current zoom level (default: 1)
 * @returns Width in pixels
 */
export function getTimeUnitWidth(viewMode: 'day' | 'week' | 'sprint', zoom: number = 1): number {
    switch (viewMode) {
        case 'day':
            return DAY_WIDTH * zoom
        case 'week':
            return DAY_WIDTH * 7 * zoom
        case 'sprint':
            return DAY_WIDTH * 14 * zoom // 2-week sprints
    }
}

/**
 * Calculate block width based on start and end dates
 *
 * @param startDate - Start date string
 * @param endDate - End date string
 * @param zoom - Current zoom level
 * @param minWidth - Minimum width in pixels (default: 100)
 * @returns Width in pixels
 */
export function calculateBlockWidth(
    startDate: string | Date,
    endDate: string | Date,
    zoom: number = 1,
    minWidth: number = 100
): number {
    const startX = dateToX(startDate, zoom)
    const endX = dateToX(endDate, zoom)
    return Math.max(endX - startX, minWidth)
}

/**
 * Snap an X coordinate to the nearest grid line
 *
 * @param x - X coordinate
 * @param viewMode - 'day' | 'week' | 'sprint'
 * @param zoom - Current zoom level
 * @returns Snapped X coordinate
 */
export function snapToGrid(x: number, viewMode: 'day' | 'week' | 'sprint', zoom: number = 1): number {
    const unitWidth = getTimeUnitWidth(viewMode, zoom)
    return Math.round(x / unitWidth) * unitWidth
}

/**
 * Get an array of grid lines for the visible canvas area
 *
 * @param viewportX - Current viewport X offset
 * @param viewportWidth - Width of the visible area
 * @param viewMode - 'day' | 'week' | 'sprint'
 * @param zoom - Current zoom level
 * @returns Array of { x, date, label } objects
 */
export function getGridLines(
    viewportX: number,
    viewportWidth: number,
    viewMode: 'day' | 'week' | 'sprint',
    zoom: number = 1
): { x: number; date: Date; label: string }[] {
    const unitWidth = getTimeUnitWidth(viewMode, zoom)
    const lines: { x: number; date: Date; label: string }[] = []

    // Calculate start and end in canvas coordinates
    const startX = -viewportX / zoom
    const endX = (-viewportX + viewportWidth) / zoom

    // Round to nearest unit
    const firstLineX = Math.floor(startX / unitWidth) * unitWidth - unitWidth
    const lastLineX = Math.ceil(endX / unitWidth) * unitWidth + unitWidth

    for (let x = firstLineX; x <= lastLineX; x += unitWidth / zoom) {
        const date = xToDate(x, 1) // Use zoom 1 for date calculation
        lines.push({
            x,
            date,
            label: formatTimelineDate(date, viewMode),
        })
    }

    return lines
}
