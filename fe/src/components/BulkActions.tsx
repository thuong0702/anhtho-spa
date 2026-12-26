export function BulkActions<T extends string>({ count, options, apply }: {
  count: number; options: readonly T[]; apply: (value: T) => void
}) {
  if (!count) return null
  return <div className="my-3 flex flex-wrap items-center gap-4 rounded-xl bg-leaf p-3 text-sm text-ink">
    <strong>Đã chọn {count}</strong>
    <select className="spa-field max-w-56" aria-label="Thao tác hàng loạt" value="" onChange={event => apply(event.target.value as T)}>
      <option disabled value="">Thao tác hàng loạt</option>
      {options.map(option => <option key={option}>{option}</option>)}
    </select>
  </div>
}
