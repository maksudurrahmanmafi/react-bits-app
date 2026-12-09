import type { Currency, DiscountType, Item } from "./types"
import { discountValue, finalPrice, formatMoney } from "./types"

interface Props {
  item: Item
  selected: boolean
  currency: Currency
  onToggle: () => void
  onChange: (patch: Partial<Item>) => void
  onRemove: () => void
}

const inputCls =
  "w-full rounded-md border border-neutral-300 bg-white px-2 py-1.5 text-sm outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"

export default function ItemCard({ item, selected, currency, onToggle, onChange, onRemove }: Props) {
  const off = discountValue(item)
  const final = finalPrice(item)
  const hasDiscount = off > 0

  return (
    <div
      className={`group relative flex flex-col overflow-hidden rounded-xl border bg-white transition ${
        selected ? "border-emerald-500 ring-2 ring-emerald-500/40" : "border-neutral-200 hover:border-neutral-300"
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={selected}
        aria-label={selected ? `Deselect ${item.name}` : `Select ${item.name}`}
        className="relative block aspect-square w-full overflow-hidden bg-neutral-100"
      >
        <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
        <span
          className={`absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-md border-2 text-xs font-bold ${
            selected ? "border-emerald-500 bg-emerald-500 text-white" : "border-white bg-black/30 text-transparent"
          }`}
        >
          ✓
        </span>
        {hasDiscount && (
          <span className="absolute right-2 top-2 rounded-full bg-rose-600 px-2 py-0.5 text-xs font-semibold text-white">
            {item.discountType === "percent"
              ? `-${Math.min(item.discount, 100)}%`
              : `-${formatMoney(off, currency)}`}
          </span>
        )}
      </button>

      <div className="flex flex-1 flex-col gap-2 p-3">
        {/* Name is saved on blur/Enter so the card doesn't jump between groups while typing. */}
        <input
          key={item.name}
          className={`${inputCls} font-medium`}
          defaultValue={item.name}
          onBlur={(e) => {
            const name = e.target.value.trim()
            if (name && name !== item.name) onChange({ name })
            else e.target.value = item.name
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur()
            if (e.key === "Escape") {
              e.currentTarget.value = item.name
              e.currentTarget.blur()
            }
          }}
          aria-label="Product name"
        />

        <label className="flex items-center gap-2 text-xs text-neutral-500">
          <span className="w-14 shrink-0">Price</span>
          <input
            type="number"
            min={0}
            step="0.01"
            className={inputCls}
            value={item.price === 0 ? "" : item.price}
            placeholder="0"
            onChange={(e) => onChange({ price: Number(e.target.value) || 0 })}
          />
        </label>

        <label className="flex items-center gap-2 text-xs text-neutral-500">
          <span className="w-14 shrink-0">Discount</span>
          <input
            type="number"
            min={0}
            step="0.01"
            className={inputCls}
            value={item.discount === 0 ? "" : item.discount}
            placeholder="0"
            onChange={(e) => onChange({ discount: Number(e.target.value) || 0 })}
          />
          <select
            className="rounded-md border border-neutral-300 bg-white px-1.5 py-1.5 text-sm"
            value={item.discountType}
            onChange={(e) => onChange({ discountType: e.target.value as DiscountType })}
            aria-label="Discount type"
          >
            <option value="percent">%</option>
            <option value="amount">{currency}</option>
          </select>
        </label>

        <div className="mt-auto flex items-end justify-between pt-1">
          <div>
            {hasDiscount && (
              <div className="text-xs text-neutral-400 line-through">{formatMoney(item.price, currency)}</div>
            )}
            <div className="text-lg font-semibold text-neutral-900">{formatMoney(final, currency)}</div>
          </div>
          <button
            type="button"
            onClick={onRemove}
            className="rounded-md px-2 py-1 text-xs text-neutral-400 hover:bg-rose-50 hover:text-rose-600"
          >
            Remove
          </button>
        </div>
      </div>
    </div>
  )
}
