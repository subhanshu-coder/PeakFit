import { useEffect, useState, type FormEvent } from 'react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'
import { CalendarDays, Pencil, Plus, Trash2, X } from 'lucide-react'
import { api } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Input'

interface SetEntry {
  reps: string
  weight: string
}

interface Log {
  id: string
  day: string
  date: string
  entries: { exerciseId: number; exerciseName: string; sets: { reps: string; weight: string }[] }[]
}

interface EditingLog {
  logId: string
  entryIndex: number
  entries: Log['entries']
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export default function Progress() {
  const [day, setDay] = useState('Mon')
  const [exerciseName, setExerciseName] = useState('')
  const [sets, setSets] = useState<SetEntry[]>([{ reps: '', weight: '' }])
  const [logs, setLogs] = useState<Log[]>([])
  const [editing, setEditing] = useState<EditingLog | null>(null)
  const [chartExercise, setChartExercise] = useState('')
  const [chartData, setChartData] = useState<{ date: string; maxWeight: number }[]>([])
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [logsLoading, setLogsLoading] = useState(true)
  const [logsError, setLogsError] = useState<string | null>(null)
  const [chartLoading, setChartLoading] = useState(false)
  const [chartError, setChartError] = useState<string | null>(null)

  async function loadLogs() {
    setLogsLoading(true)
    setLogsError(null)
    try {
      const { data } = await api.get('/logs')
      setLogs(data.logs)
    } catch {
      setLogsError('Could not load workout history. Please try again.')
    } finally {
      setLogsLoading(false)
    }
  }

  useEffect(() => {
    loadLogs()
  }, [])

  useEffect(() => {
    let cancelled = false
    if (!chartExercise) { setChartData([]); setChartError(null); return }
    setChartLoading(true)
    setChartError(null)
    api.get(`/logs/progress/${encodeURIComponent(chartExercise)}`).then((r) => {
      if (cancelled) return
      setChartData(
        r.data.points.map((p: any) => ({
          date: new Date(p.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
          maxWeight: p.maxWeight,
        }))
      )
    }).catch(() => {
      if (cancelled) return
      setChartData([])
      setChartError('Could not load strength history. Please try again.')
    }).finally(() => { if (!cancelled) setChartLoading(false) })
    return () => { cancelled = true }
  }, [chartExercise])

  function updateSet(i: number, key: keyof SetEntry, value: string) {
    setSets((prev) => prev.map((s, idx) => (idx === i ? { ...s, [key]: value } : s)))
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!exerciseName.trim()) return
    setSaveError(null)
    setSaving(true)
    try {
      if (editing) {
        const entries = editing.entries.map((entry, index) => index === editing.entryIndex
          ? { ...entry, exerciseName: exerciseName.trim(), sets }
          : entry)
        await api.patch(`/logs/${editing.logId}`, { day, entries })
      } else {
        await api.post('/logs', {
          day,
          entries: [{ exerciseId: 0, exerciseName: exerciseName.trim(), sets }],
        })
      }
    } catch {
      setSaveError('Could not save this workout. Please try again.')
      return
    } finally {
      setSaving(false)
    }
    setExerciseName('')
    setSets([{ reps: '', weight: '' }])
    setEditing(null)
    void loadLogs()
    if (exerciseName.trim().toLowerCase() === chartExercise.trim().toLowerCase()) {
      api.get(`/logs/progress/${encodeURIComponent(chartExercise)}`).then((r) => {
        setChartData(
          r.data.points.map((p: any) => ({
            date: new Date(p.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
            maxWeight: p.maxWeight,
          }))
        )
      })
    }
  }

  const loggedExerciseNames = Array.from(
    new Set(logs.flatMap((l) => l.entries.map((e) => e.exerciseName)))
  )

  useEffect(() => {
    if (!chartExercise && loggedExerciseNames.length > 0) setChartExercise(loggedExerciseNames[0])
  }, [chartExercise, loggedExerciseNames])

  const activityCounts = new Map<string, number>()
  for (const log of logs) {
    const date = new Date(log.date)
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
    activityCounts.set(key, (activityCounts.get(key) ?? 0) + 1)
  }
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const calendarStart = new Date(today)
  calendarStart.setDate(today.getDate() - 364 - today.getDay())
  const calendarLength = Math.floor((today.getTime() - calendarStart.getTime()) / 86400000) + 1
  const calendarDays = Array.from({ length: calendarLength }, (_, index) => {
    const date = new Date(calendarStart)
    date.setDate(calendarStart.getDate() + index)
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
    return { date, key, count: activityCounts.get(key) ?? 0 }
  })
  const activityWeeks = Array.from({ length: Math.ceil(calendarDays.length / 7) }, (_, week) => calendarDays.slice(week * 7, week * 7 + 7))

  function editEntry(log: Log, entryIndex: number) {
    const entry = log.entries[entryIndex]
    setEditing({ logId: log.id, entryIndex, entries: log.entries })
    setDay(log.day)
    setExerciseName(entry.exerciseName)
    setSets(entry.sets.map((set) => ({ reps: String(set.reps), weight: String(set.weight) })))
    setSaveError(null)
  }

  function cancelEdit() {
    setEditing(null)
    setExerciseName('')
    setSets([{ reps: '', weight: '' }])
    setSaveError(null)
  }

  return (
    <div className="app-page progress-page mx-auto max-w-6xl px-6 py-16">
      <span className="app-overline"><span className="status-dot" /> THE PROOF IS IN THE REPS</span>
      <h1 className="mt-2 font-display text-4xl tracking-tight sm:text-5xl">Earned, <em>not given.</em></h1>
      <p className="mt-3 max-w-xl text-muted">
        Log every set you complete. Chart the top weight per exercise over time.
      </p>

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[380px_1fr]">
        <Card className="h-fit p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl tracking-wide">{editing ? 'Edit saved workout' : 'Log a Set'}</h2>
            {editing && <Button type="button" variant="ghost" size="sm" onClick={cancelEdit} aria-label="Cancel editing"><X className="h-4 w-4" /> Cancel</Button>}
          </div>
          {saveError && <p role="alert" className="mb-3 text-sm text-red-400">{saveError}</p>}
          <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-4">
            <Select label="Day" value={day} onChange={(e) => setDay(e.target.value)}>
              {DAYS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
            <Input
              label="Exercise"
              maxLength={80}
              placeholder="e.g. Barbell Bench Press"
              value={exerciseName}
              onChange={(e) => setExerciseName(e.target.value)}
              required
            />

            <div className="flex flex-col gap-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-muted">Sets</span>
              {sets.map((s, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input
                    placeholder="Reps"
                    type="number"
                    min={1}
                    max={100}
                    step={1}
                    required
                    value={s.reps}
                    onChange={(e) => updateSet(i, 'reps', e.target.value)}
                  />
                  <Input
                    placeholder="Weight (kg)"
                    type="number"
                    min={0}
                    max={500}
                    step={0.5}
                    required
                    value={s.weight}
                    onChange={(e) => updateSet(i, 'weight', e.target.value)}
                  />
                  {sets.length > 1 && (
                    <button
                      type="button"
                      aria-label={`Remove set ${i + 1}`}
                      onClick={() => setSets((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-muted hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSets((prev) => [...prev, { reps: '', weight: '' }])}
                disabled={sets.length >= 12}
              >
                <Plus className="h-4 w-4" />
                Add Set
              </Button>
            </div>

            <Button type="submit" className="mt-2 w-full" disabled={saving} aria-busy={saving}>
              {saving ? 'Saving…' : editing ? 'Save Changes' : 'Save Log'}
            </Button>
          </form>
        </Card>

        <div className="flex flex-col gap-6">
          <Card className="p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-volt"><CalendarDays className="h-4 w-4" /><span className="font-mono text-[10px] uppercase tracking-widest">Consistency / Last 12 months</span></div>
                <h2 className="mt-2 font-display text-2xl tracking-wide">Your training days</h2>
                <p className="mt-1 text-sm text-muted">{logs.length} saved sessions. Green marks the days you trained.</p>
              </div>
              <div className="flex items-center gap-1.5 font-mono text-[9px] uppercase text-muted" aria-label="Activity levels: none, light, moderate, high">
                <span>Less</span><span className="h-3 w-3 rounded-sm bg-white/5" /><span className="h-3 w-3 rounded-sm bg-volt/25" /><span className="h-3 w-3 rounded-sm bg-volt/50" /><span className="h-3 w-3 rounded-sm bg-volt/75" /><span className="h-3 w-3 rounded-sm bg-volt" /><span>More</span>
              </div>
            </div>
            <div className="mt-5 overflow-x-auto pb-2">
              <div className="flex min-w-max gap-1.5">
                <div className="grid grid-rows-7 gap-1 pr-1 font-mono text-[9px] text-muted">
                  <span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span>
                </div>
                {activityWeeks.map((week, weekIndex) => (
                  <div className="grid grid-rows-7 gap-1" key={weekIndex}>
                    {week.map(({ date, key, count }) => {
                      const shades = ['bg-white/5', 'bg-volt/25', 'bg-volt/45', 'bg-volt/70', 'bg-volt']
                      const shade = count === 0 ? shades[0] : shades[Math.min(count, 4)]
                      return <span key={key} title={`${date.toLocaleDateString()}: ${count} ${count === 1 ? 'session' : 'sessions'}`} aria-label={`${date.toLocaleDateString()}: ${count} ${count === 1 ? 'session' : 'sessions'}`} className={`h-3 w-3 rounded-[2px] ${shade}`} />
                    })}
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <CardTitle>Strength Progress</CardTitle>
              <Select
                label="Exercise for progress chart"
                value={chartExercise}
                onChange={(e) => setChartExercise(e.target.value)}
                className="w-56"
              >
                <option value="">Select an exercise</option>
                {loggedExerciseNames.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </Select>
            </div>
            <div className="mt-6 h-72">
              {chartLoading && <p role="status" className="text-sm text-muted">Loading strength history…</p>}
              {chartError && <p role="alert" className="text-sm text-red-400">{chartError}</p>}
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} accessibilityLayer>
                    <CartesianGrid stroke="#2A2A33" strokeDasharray="3 3" />
                    <XAxis dataKey="date" stroke="#8B8B96" fontSize={11} />
                    <YAxis stroke="#8B8B96" fontSize={11} unit=" kg" />
                    <Tooltip
                      contentStyle={{
                        background: '#131318',
                        border: '1px solid #2A2A33',
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="maxWeight"
                      stroke="#C6FF3A"
                      strokeWidth={2}
                      dot={{ fill: '#C6FF3A', r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-muted">
                  Select an exercise and log a few sessions to see its trend here.
                </div>
              )}
            </div>
          </Card>

          <div>
            <h2 className="font-display text-2xl tracking-wide">Recent Logs</h2>
            {logsLoading && <p role="status" className="mt-3 text-sm text-muted">Loading workout history…</p>}
            {logsError && <p role="alert" className="mt-3 text-sm text-red-400">{logsError}</p>}
            <div className="mt-4 flex flex-col gap-3">
              {logs
                .slice()
                .reverse()
                .map((log) => (
                  <Card key={log.id}>
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-base">{log.day}</CardTitle>
                        <span className="font-mono text-xs text-muted">
                          {new Date(log.date).toLocaleDateString()}
                        </span>
                      </div>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-1">
                      {log.entries.map((entry, i) => (
                        <div key={i} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                          <span>{entry.exerciseName}</span>
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-muted">{entry.sets.map((s) => `${s.weight}×${s.reps}`).join(', ')}</span>
                            <Button type="button" variant="ghost" size="sm" onClick={() => editEntry(log, i)} aria-label={`Edit ${entry.exerciseName} from ${new Date(log.date).toLocaleDateString()}`}><Pencil className="h-3.5 w-3.5" /> Edit</Button>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                ))}
              {logs.length === 0 && (
                <p className="text-sm text-muted">No logs yet — save your first set.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
