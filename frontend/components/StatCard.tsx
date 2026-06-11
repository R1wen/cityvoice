interface StatCardProps {
  label: string
  value: string | number
  unit?: string
}

export default function StatCard({ label, value, unit }: StatCardProps) {
  return (
    <div className="flex flex-col gap-1 p-6 rounded-lg border border-zinc-800 bg-surface">
      <span className="text-3xl font-light text-white tabular-nums">
        {value}
        {unit && <span className="text-xl text-zinc-400 ml-1">{unit}</span>}
      </span>
      <span className="text-sm text-zinc-400">{label}</span>
    </div>
  )
}
