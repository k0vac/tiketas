import {
  concessions,
  formatDateLabel,
  getConcessions,
  ticketTypes,
} from '#/lib/cinema.ts'
import type { Screening, TicketPrices } from '#/lib/cinema.ts'

export const SEAT_ROWS = ['A', 'B', 'C', 'D', 'E'] as const
export const SEAT_COLS = 8

export const checkoutSteps = ['seats', 'snacks', 'details'] as const
export type CheckoutStep = (typeof checkoutSteps)[number] | 'done'

export type TicketKind = keyof TicketPrices

export type CheckoutContact = {
  name: string
  email: string
  phone: string
}

export type CheckoutDraft = {
  screeningId: string
  ticketType: TicketKind
  seats: Array<string>
  concessions: Record<string, number>
  contact: CheckoutContact
}

export type CheckoutOrder = CheckoutDraft & {
  id: string
  createdAt: string
  movieTitle: string
  screeningLabel: string
  ticketTotal: number
  snackTotal: number
  total: number
}

const DRAFT_KEY = 'tiketas-checkout-draft'
const ORDERS_KEY = 'tiketas-orders'
const LAST_ORDER_KEY = 'tiketas-last-order'

export function emptyDraft(screeningId: string): CheckoutDraft {
  return {
    screeningId,
    ticketType: 'regular',
    seats: [],
    concessions: {},
    contact: { name: '', email: '', phone: '' },
  }
}

export function seatId(row: string, col: number) {
  return `${row}${col}`
}

export function allSeats() {
  const seats: Array<string> = []
  for (const row of SEAT_ROWS) {
    for (let col = 1; col <= SEAT_COLS; col += 1) {
      seats.push(seatId(row, col))
    }
  }
  return seats
}

function hashString(input: string) {
  let hash = 2166136261
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function getOccupiedSeats(screening: Screening) {
  const seats = allSeats()
  const ratio = 1 - screening.availableSeats / screening.capacity
  const takenCount = Math.min(
    seats.length - 1,
    Math.max(5, Math.round(ratio * seats.length)),
  )
  let seed = hashString(screening.id)
  const shuffled = [...seats]
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const j = seed % (i + 1)
    const current = shuffled[i]
    const swap = shuffled[j]
    shuffled[i] = swap
    shuffled[j] = current
  }
  return new Set(shuffled.slice(0, takenCount))
}

export function formatSeatList(seats: Array<string>) {
  return [...seats]
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .join(', ')
}

export function ticketTypeLabel(type: TicketKind) {
  return ticketTypes.find((item) => item.id === type)?.label ?? type
}

export function screeningSummary(screening: Screening, language = 'sr') {
  return `${formatDateLabel(screening.date, 'long', language)} · ${screening.time} · ${screening.hall}`
}

export function draftTotals(draft: CheckoutDraft, screening: Screening) {
  const ticketTotal = draft.seats.length * screening.prices[draft.ticketType]
  const snackTotal = Object.entries(draft.concessions).reduce(
    (sum, [id, qty]) => {
      const item = concessions.find((entry) => String(entry.id) === id)
      return sum + (item ? item.price * qty : 0)
    },
    0,
  )
  return {
    ticketTotal,
    snackTotal,
    total: ticketTotal + snackTotal,
  }
}

export function concessionLines(draft: CheckoutDraft, language = 'sr') {
  const localizedConcessions = getConcessions(language)
  return Object.entries(draft.concessions)
    .map(([id, qty]) => {
      const item = localizedConcessions.find((entry) => String(entry.id) === id)
      if (!item || qty < 1) return null
      return { item, qty, lineTotal: item.price * qty }
    })
    .filter((line) => line !== null)
}

export function parseCheckoutStep(value: unknown): CheckoutStep {
  if (
    value === 'seats' ||
    value === 'snacks' ||
    value === 'details' ||
    value === 'done'
  ) {
    return value
  }
  return 'seats'
}

function readJson<T>(key: string): T | null {
  if (typeof window === 'undefined') return null
  const raw = window.localStorage.getItem(key)
  if (!raw) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

export function loadDraft(screeningId: string): CheckoutDraft {
  const parsed = readJson<CheckoutDraft>(DRAFT_KEY)
  if (!parsed || parsed.screeningId !== screeningId) {
    return emptyDraft(screeningId)
  }
  return {
    ...emptyDraft(screeningId),
    ...parsed,
    contact: { ...emptyDraft(screeningId).contact, ...parsed.contact },
    concessions: parsed.concessions,
    seats: Array.isArray(parsed.seats) ? parsed.seats : [],
  }
}

export function saveDraft(draft: CheckoutDraft) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
}

export function clearDraft() {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(DRAFT_KEY)
}

export function loadOrders(): Array<CheckoutOrder> {
  return readJson<Array<CheckoutOrder>>(ORDERS_KEY) ?? []
}

export function saveOrder(order: CheckoutOrder) {
  if (typeof window === 'undefined') return
  const orders = [order, ...loadOrders()].slice(0, 20)
  window.localStorage.setItem(ORDERS_KEY, JSON.stringify(orders))
  window.localStorage.setItem(LAST_ORDER_KEY, order.id)
}

export function loadLastOrder(): CheckoutOrder | null {
  const id =
    typeof window === 'undefined'
      ? null
      : window.localStorage.getItem(LAST_ORDER_KEY)
  if (!id) return null
  return loadOrders().find((order) => order.id === id) ?? null
}

export function createOrderId() {
  const n = Math.floor(100000 + Math.random() * 900000)
  return `TKT-${n}`
}

export function validateContact(contact: CheckoutContact) {
  const name = contact.name.trim()
  const email = contact.email.trim()
  const phone = contact.phone.trim()
  const errors: Partial<CheckoutContact> = {}

  if (name.length < 2) errors.name = 'checkout.errors.name'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'checkout.errors.email'
  }
  const digits = phone.replace(/\D/g, '')
  if (digits.length < 6) errors.phone = 'checkout.errors.phone'

  return errors
}
