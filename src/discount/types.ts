export type DiscountType = "percent" | "amount"

export interface Item {
  id: string
  name: string
  image: string // data URL
  price: number
  discountType: DiscountType
  discount: number
}

export const CURRENCIES = ["AUD", "USD", "BDT", "EUR", "GBP"] as const
export type Currency = (typeof CURRENCIES)[number]

/** Discount actually taken off, clamped so the price never goes below zero. */
export function discountValue(item: Item): number {
  const price = Math.max(0, item.price || 0)
  const d = Math.max(0, item.discount || 0)
  if (item.discountType === "percent") return (price * Math.min(d, 100)) / 100
  return Math.min(d, price)
}

export function finalPrice(item: Item): number {
  return Math.max(0, (item.price || 0) - discountValue(item))
}

export function formatMoney(value: number, currency: Currency): string {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value)
}

/** Shrink an image file to a JPEG data URL so many pictures fit in localStorage. */
export function fileToDataUrl(file: File, maxSize = 800): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height))
      const canvas = document.createElement("canvas")
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      const ctx = canvas.getContext("2d")
      if (!ctx) return reject(new Error("Canvas not supported"))
      ctx.fillStyle = "#fff"
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL("image/jpeg", 0.82))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error(`Could not read ${file.name}`))
    }
    img.src = url
  })
}
