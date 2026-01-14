'use client'

interface TimeGridProps {
    zoom: number
    viewMode: 'day' | 'week' | 'sprint'
}

const HOUR_HEIGHT = 60 // pixels per hour at zoom 1
const DAY_WIDTH = 300 // pixels per day at zoom 1

export default function TimeGrid({ zoom, viewMode }: TimeGridProps) {
    const hourHeight = HOUR_HEIGHT * zoom
    const dayWidth = DAY_WIDTH * zoom

    // Working hours (9 AM to 6 PM)
    const hours = Array.from({ length: 24 }, (_, i) => i)

    // Days to show based on view mode
    const daysCount = viewMode === 'day' ? 1 : viewMode === 'week' ? 7 : 14
    const days = Array.from({ length: daysCount }, (_, i) => {
        const date = new Date()
        date.setDate(date.getDate() + i)
        return date
    })

    return (
        <div className="absolute inset-0 pointer-events-none select-none">
            {/* Grid pattern background */}
            <svg
                className="absolute inset-0 w-full h-full"
                style={{ minWidth: dayWidth * daysCount + 100, minHeight: hourHeight * 24 + 60 }}
            >
                <defs>
                    {/* Small grid pattern */}
                    <pattern
                        id="smallGrid"
                        width={dayWidth / 4}
                        height={hourHeight / 4}
                        patternUnits="userSpaceOnUse"
                    >
                        <path
                            d={`M ${dayWidth / 4} 0 L 0 0 0 ${hourHeight / 4}`}
                            fill="none"
                            stroke="rgba(100, 116, 139, 0.1)"
                            strokeWidth="0.5"
                        />
                    </pattern>
                    {/* Large grid pattern */}
                    <pattern
                        id="grid"
                        width={dayWidth}
                        height={hourHeight}
                        patternUnits="userSpaceOnUse"
                    >
                        <rect width={dayWidth} height={hourHeight} fill="url(#smallGrid)" />
                        <path
                            d={`M ${dayWidth} 0 L 0 0 0 ${hourHeight}`}
                            fill="none"
                            stroke="rgba(100, 116, 139, 0.2)"
                            strokeWidth="1"
                        />
                    </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid)" />
            </svg>

            {/* Hour labels (left side) */}
            <div className="absolute left-0 top-[60px]" style={{ width: 60 }}>
                {hours.map((hour) => (
                    <div
                        key={hour}
                        className="absolute text-xs text-slate-500 font-mono"
                        style={{
                            top: hour * hourHeight,
                            height: hourHeight,
                            display: 'flex',
                            alignItems: 'flex-start',
                            paddingTop: 4,
                            paddingLeft: 8,
                        }}
                    >
                        {hour.toString().padStart(2, '0')}:00
                    </div>
                ))}
            </div>

            {/* Day headers (top) */}
            <div className="absolute top-0 left-[60px] h-[60px] flex">
                {days.map((date, i) => (
                    <div
                        key={i}
                        className="flex flex-col items-center justify-center border-b border-slate-700/30"
                        style={{ width: dayWidth }}
                    >
                        <span className="text-xs text-slate-500 uppercase">
                            {date.toLocaleDateString('en-US', { weekday: 'short' })}
                        </span>
                        <span className="text-sm text-slate-300 font-medium">
                            {date.getDate()}
                        </span>
                    </div>
                ))}
            </div>

            {/* Current time indicator */}
            <CurrentTimeIndicator
                hourHeight={hourHeight}
                dayWidth={dayWidth}
                offsetLeft={60}
                offsetTop={60}
            />
        </div>
    )
}

function CurrentTimeIndicator({
    hourHeight,
    dayWidth,
    offsetLeft,
    offsetTop,
}: {
    hourHeight: number
    dayWidth: number
    offsetLeft: number
    offsetTop: number
}) {
    const now = new Date()
    const hours = now.getHours() + now.getMinutes() / 60
    const top = offsetTop + hours * hourHeight

    return (
        <div
            className="absolute left-0 right-0 pointer-events-none z-10"
            style={{ top }}
        >
            <div className="flex items-center">
                <div
                    className="w-3 h-3 rounded-full bg-red-500 -ml-1.5"
                    style={{ marginLeft: offsetLeft - 6 }}
                />
                <div className="flex-1 h-[2px] bg-red-500/60" />
            </div>
        </div>
    )
}
