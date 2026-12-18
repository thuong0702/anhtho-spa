import { useSyncExternalStore } from 'react'
import { products, services } from './catalog'

const productKey = 'anhtho-products-cart'
const serviceKey = 'anhtho-spa-cart'
function subscribe(notify: () => void) {
  window.addEventListener('storage', notify)
  window.addEventListener('bagchange', notify)
  return () => {
    window.removeEventListener('storage', notify)
    window.removeEventListener('bagchange', notify)
  }
}

function read(key: string) {
  try { return localStorage.getItem(key) }
  catch { return null }
}

function decode(value: string | null) {
  try { return JSON.parse(value ?? 'null') }
  catch { return null }
}

export function readProducts(raw = read(productKey)) {
  const data = decode(raw)
  const cart: Record<string, number> = {}
  for (const { id } of products) {
    if (Number.isSafeInteger(data?.[id]) && data[id] > 0) cart[id] = data[id]
  }
  return cart
}

function readServices(raw = read(serviceKey)) {
  const data = decode(raw)
  const cart: Record<string, number> = {}
  if (Array.isArray(data)) {
    for (const row of data) {
      if (services.some(s => s.id === row?.serviceId) && Number.isSafeInteger(row.quantity) && row.quantity > 0) {
        cart[row.serviceId] = row.quantity
      }
    }
  }
  return cart
}

function write(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value))
  window.dispatchEvent(new Event('bagchange'))
}

export function updateProducts(change: (cart: Record<string, number>) => Record<string, number>) {
  write(productKey, change(readProducts()))
}

export function changeService(id: string, amount: number) {
  const cart = readServices()
  cart[id] = (cart[id] ?? 0) + amount
  write(serviceKey, Object.entries(cart).filter(([,qty]) => qty > 0).map(([serviceId, quantity]) => ({ serviceId, quantity })))
}

export function useProductBag() {
  return readProducts(useSyncExternalStore(subscribe, () => read(productKey)))
}

export function useBag() {
  const cart = useProductBag()
  const treatments = readServices(useSyncExternalStore(subscribe, () => read(serviceKey)))
  const count = [...Object.values(cart), ...Object.values(treatments)].reduce((a, b) => a + b, 0)
  return { cart, treatments, count }
}
