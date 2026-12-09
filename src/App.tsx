import { useEffect, useMemo, useRef, useState } from "react"
import ItemCard from "@/discount/ItemCard"
import type { Currency, DiscountType, Item } from "@/discount/types"
import { CURRENCIES, discountValue, fileToDataUrl, finalPrice, formatMoney } from "@/discount/types"

const STORAGE_KEY = "discount-app:v1"

function loadState(): { items: Item[]; currency: Currency } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    /* ignore */
  }
  return { items: [], currency: "AUD" }
}

const inputCls =
  "rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
const btn =
  "rounded-md px-3 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40"

export default function App() {
  const initial = useMemo(loadState, [])
  const [items, setItems] = useState<Item[]>(initial.items)
  const [currency, setCurrency] = useState<Currency>(initial.currency)
  const [selected, setSelected] = useState<Set<string>>(new Set())

  // "Add pictures" form
  const [newName, setNewName] = useState("")
  const [newPrice, setNewPrice] = useState("")
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  // Bulk discount
  const [bulkValue, setBulkValue] = useState("")
  const [bulkType, setBulkType] = useState<DiscountType>("percent")

  const [saveError, setSaveError] = useState("")

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ items, currency }))
      setSaveError("")
    } catch {
      setSaveError("Too many pictures to save in the browser. Your work stays on screen but won't survive a reload.")
    }
  }, [items, currency])

  async function addFiles(files: FileList | File[]) {
    const images = Array.from(files).filter((f) => f.type.startsWith("image/"))
    if (!images.length) return
    setBusy(true)
    try {
      const price = Number(newPrice) || 0
      const created: Item[] = []
      for (const file of images) {
        const image = await fileToDataUrl(file)
        const fallback = file.name.replace(/\.[^.]+$/, "")
        created.push({
          id: crypto.randomUUID(),
          name: newName.trim() || fallback,
          image,
          price,
          discountType: "percent",
          discount: 0,
        })
      }
      setItems((prev) => [...prev, ...created])
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ""
    }
  }

  function update(id: string, patch: Partial<Item>) {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)))
  }

  function remove(ids: Set<string>) {
    setItems((prev) => prev.filter((it) => !ids.has(it.id)))
    setSelected((prev) => new Set([...prev].filter((id) => !ids.has(id))))
  }

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function applyBulk() {
    const value = Number(bulkValue) || 0
    setItems((prev) =>
      prev.map((it) => (selected.has(it.id) ? { ...it, discount: value, discountType: bulkType } : it)),
    )
  }

  // Group by product name (case-insensitive), in order of first appearance.
  const groups = useMemo(() => {
    const map = new Map<string, { name: string; items: Item[] }>()
    for (const it of items) {
      const name = it.name.trim() || "Untitled"
      const key = name.toLowerCase()
      if (!map.has(key)) map.set(key, { name, items: [] })
      map.get(key)!.items.push(it)
    }
    return [...map.values()]
  }, [items])

  function toggleGroup(groupItems: Item[]) {
    setSelected((prev) => {
      const next = new Set(prev)
      const all = groupItems.every((it) => next.has(it.id))
      for (const it of groupItems) {
        if (all) next.delete(it.id)
        else next.add(it.id)
      }
      return next
    })
  }

  const allSelected = items.length > 0 && selected.size === items.length
  const totals = items.reduce(
    (acc, it) => {
      acc.original += it.price || 0
      acc.off += discountValue(it)
      acc.final += finalPrice(it)
      return acc
    },
    { original: 0, off: 0, final: 0 },
  )

  return (
    <div className="min-h-screen bg-neutral-50 pb-28 text-neutral-900">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div>
            <h1 className="text-xl font-semibold">Product Discounts</h1>
            <p className="text-sm text-neutral-500">Add pictures, select them, and give each one its own discount.</p>
          </div>
          <label className="flex items-center gap-2 text-sm text-neutral-600">
            Currency
            <select
              className={inputCls}
              value={currency}
              onChange={(e) => setCurrency(e.target.value as Currency)}
            >
              {CURRENCIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        {/* Add pictures */}
        <section
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            addFiles(e.dataTransfer.files)
          }}
          className={`rounded-xl border-2 border-dashed bg-white p-4 transition ${
            dragging ? "border-emerald-500 bg-emerald-50" : "border-neutral-300"
          }`}
        >
          <h2 className="mb-3 text-sm font-semibold">Add pictures</h2>
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1 text-xs text-neutral-500">
              Product name (optional)
              <input
                className={`${inputCls} w-56`}
                placeholder="e.g. Blue T-shirt"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-neutral-500">
              Price
              <input
                type="number"
                min={0}
                step="0.01"
                className={`${inputCls} w-32`}
                placeholder="0.00"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
              />
            </label>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(e) => e.target.files && addFiles(e.target.files)}
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
              className={`${btn} bg-neutral-900 text-white hover:bg-neutral-700`}
            >
              {busy ? "Adding…" : "Choose pictures"}
            </button>
            <span className="text-sm text-neutral-400">or drag &amp; drop images here</span>
          </div>
          <p className="mt-2 text-xs text-neutral-400">
            Each picture becomes its own item, so 3 pictures of the same product = 3 items you can discount separately.
          </p>
        </section>

        {/* Bulk toolbar */}
        {items.length > 0 && (
          <section className="flex flex-wrap items-center gap-3 rounded-xl border border-neutral-200 bg-white p-3">
            <button
              type="button"
              onClick={() => setSelected(allSelected ? new Set() : new Set(items.map((i) => i.id)))}
              className={`${btn} border border-neutral-300 hover:bg-neutral-100`}
            >
              {allSelected ? "Clear selection" : "Select all"}
            </button>
            <span className="text-sm text-neutral-500">
              {selected.size} of {items.length} selected
            </span>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <input
                type="number"
                min={0}
                step="0.01"
                className={`${inputCls} w-24`}
                placeholder="10"
                value={bulkValue}
                onChange={(e) => setBulkValue(e.target.value)}
                aria-label="Discount for selected items"
              />
              <select
                className={inputCls}
                value={bulkType}
                onChange={(e) => setBulkType(e.target.value as DiscountType)}
                aria-label="Discount type for selected items"
              >
                <option value="percent">% off</option>
                <option value="amount">{currency} off</option>
              </select>
              <button
                type="button"
                disabled={selected.size === 0}
                onClick={applyBulk}
                className={`${btn} bg-emerald-600 text-white hover:bg-emerald-700`}
              >
                Apply to selected
              </button>
              <button
                type="button"
                disabled={selected.size === 0}
                onClick={() => {
                  if (confirm(`Remove ${selected.size} selected item(s)?`)) remove(selected)
                }}
                className={`${btn} border border-rose-200 text-rose-600 hover:bg-rose-50`}
              >
                Remove selected
              </button>
            </div>
          </section>
        )}

        {saveError && (
          <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">{saveError}</p>
        )}

        {/* Grid */}
        {items.length === 0 ? (
          <div className="rounded-xl border border-neutral-200 bg-white py-16 text-center text-neutral-400">
            No items yet. Add some product pictures above to get started.
          </div>
        ) : (
          <div className="space-y-8">
            {groups.map((group) => {
              const groupAllSelected = group.items.every((it) => selected.has(it.id))
              const groupSelectedCount = group.items.filter((it) => selected.has(it.id)).length
              const groupTotal = group.items.reduce((s, it) => s + finalPrice(it), 0)
              const groupOff = group.items.reduce((s, it) => s + discountValue(it), 0)
              return (
                <section key={group.name.toLowerCase()} aria-label={group.name}>
                  <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-neutral-200 pb-2">
                    <h2 className="text-lg font-semibold">{group.name}</h2>
                    <span className="rounded-full bg-neutral-200 px-2 py-0.5 text-xs font-medium text-neutral-600">
                      {group.items.length} {group.items.length === 1 ? "picture" : "pictures"}
                    </span>
                    {groupSelectedCount > 0 && (
                      <span className="text-xs text-emerald-700">{groupSelectedCount} selected</span>
                    )}
                    <div className="ml-auto flex items-center gap-4 text-sm">
                      {groupOff > 0 && (
                        <span className="text-rose-600">-{formatMoney(groupOff, currency)}</span>
                      )}
                      <span>
                        Subtotal <b>{formatMoney(groupTotal, currency)}</b>
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleGroup(group.items)}
                        className={`${btn} border border-neutral-300 py-1 hover:bg-neutral-100`}
                      >
                        {groupAllSelected ? "Deselect group" : "Select group"}
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                    {group.items.map((item) => (
                      <ItemCard
                        key={item.id}
                        item={item}
                        currency={currency}
                        selected={selected.has(item.id)}
                        onToggle={() => toggle(item.id)}
                        onChange={(patch) => update(item.id, patch)}
                        onRemove={() => remove(new Set([item.id]))}
                      />
                    ))}
                  </div>
                </section>
              )
            })}
          </div>
        )}
      </main>

      {/* Totals */}
      {items.length > 0 && (
        <footer className="fixed inset-x-0 bottom-0 border-t border-neutral-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-end gap-x-8 gap-y-1 px-4 py-3 text-sm">
            <span className="mr-auto text-neutral-500">{items.length} items</span>
            <span>
              Original <b>{formatMoney(totals.original, currency)}</b>
            </span>
            <span className="text-rose-600">
              Discount <b>-{formatMoney(totals.off, currency)}</b>
            </span>
            <span className="text-base">
              Total <b>{formatMoney(totals.final, currency)}</b>
            </span>
          </div>
        </footer>
      )}
    </div>
  )
}
