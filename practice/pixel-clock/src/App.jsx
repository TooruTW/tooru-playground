import { useEffect, useState } from 'react'
import { WORLD, ZONES } from './zones'
import './App.css'

const FALLBACK_ID = 'taipei'

const MAP_COLS = WORLD[0].length
const MAP_ROWS = WORLD.length

const LAND_PATH = WORLD.flatMap((row, y) =>
  [...row.matchAll(/#+/g)].map((m) => `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`),
).join('')

const formatOffset = (offset) => `UTC${offset < 0 ? '-' : '+'}${Math.abs(offset)}`

function initialZoneId() {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
  return (ZONES.find((z) => z.timeZone === tz) ?? ZONES.find((z) => z.id === FALLBACK_ID)).id
}

function describe(zone, now) {
  const fmt = (locale, opts) =>
    new Intl.DateTimeFormat(locale, { timeZone: zone.timeZone, ...opts })
  const gmt = fmt('en-US', { timeZoneName: 'shortOffset' })
    .formatToParts(now)
    .find((p) => p.type === 'timeZoneName').value
  return {
    date: fmt('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(now),
    weekday: fmt('en-US', { weekday: 'short' }).format(now),
    time: fmt('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    }).format(now),
    // DST moves the live offset away from the nominal one, so read it from Intl.
    offset: gmt === 'GMT' ? 'UTC+0' : gmt.replace('GMT', 'UTC'),
  }
}

function App() {
  const [now, setNow] = useState(() => new Date())
  const [selectedId, setSelectedId] = useState(initialZoneId)

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const zone = ZONES.find((z) => z.id === selectedId)
  const { date, weekday, time, offset } = describe(zone, now)

  return (
    <main className="page">
      <h1 className="title">Testing Page</h1>

      <section className="clock" aria-label="Current time">
        <p className="clock-date">
          {date} {weekday}
        </p>
        <p className="clock-time" role="timer" aria-live="off">
          {time}
        </p>
        <p className="clock-zone">
          {zone.label} / {offset}
        </p>
      </section>

      <div className="map-scroll">
        <div className="map" style={{ aspectRatio: `${MAP_COLS} / ${MAP_ROWS}` }}>
          <svg
            className="world"
            viewBox={`0 0 ${MAP_COLS} ${MAP_ROWS}`}
            preserveAspectRatio="none"
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            <path d={LAND_PATH} />
          </svg>
          <div className="bands">
            {ZONES.map((z) => (
              <button
                key={z.id}
                type="button"
                className="band"
                aria-label={`${formatOffset(z.offset)} ${z.label}`}
                aria-pressed={z.id === selectedId}
                title={z.label}
                onClick={() => setSelectedId(z.id)}
              >
                <span className="band-label">{z.offset > 0 ? `+${z.offset}` : z.offset}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </main>
  )
}

export default App
