import { useState } from 'react'
import { Button } from './UI'

type Entry = { id: string; date: string; name: string; time: string; status: string }
export function AppointmentCalendar<T extends Entry>({ entries, select }: { entries: T[]; select: (row: T) => void }) {
  const [month, setMonth] = useState(() => entries.length ? new Date(entries[0].date.slice(0,7)+'-01T12:00:00') : new Date())
  const year = month.getFullYear()
  const index = month.getMonth()
  const offset = (new Date(year,index,1).getDay()+6)%7
  const count = new Date(year,index+1,0).getDate()
  const move = (by:number) => setMonth(new Date(year,index+by,1))
  return <section className="my-4">
    <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <button type="button" className="spa-icon" aria-label="Tháng trước" onClick={() => move(-1)}>←</button>
      <strong>Tháng {index+1} / {year}</strong>
      <Button variant="outline" onClick={() => setMonth(new Date())}>Hôm nay</Button>
      <button type="button" className="spa-icon" aria-label="Tháng sau" onClick={() => move(1)}>→</button>
    </header>
    <div className="grid grid-cols-7 gap-1 text-xs">
      {['T2','T3','T4','T5','T6','T7','CN'].map(day => <b className="py-2 text-center" key={day}>{day}</b>)}
      {Array.from({length:count},(_,i) => {
        const day = i+1
        const key = [year,String(index+1).padStart(2,'0'),String(day).padStart(2,'0')].join('-')
        const rows = entries.filter(row => row.date===key)
        return <div key={key} style={day===1 ? {gridColumnStart:offset+1}:undefined} className="min-h-16 rounded-lg border border-rim p-0.5 sm:min-h-24 sm:p-2">
          <time dateTime={key}>{day}</time>
          {rows.map(row => <button key={row.id} type="button" className="mt-1 block w-full rounded-md bg-leaf py-1 text-[10px] text-ink sm:px-1 sm:text-xs"
            onClick={() => select(row)} title={row.name+' · '+row.status}>
            {row.time}<span className="hidden truncate md:block">{row.name}</span>
          </button>)}
        </div>
      })}
    </div>
  </section>
}
