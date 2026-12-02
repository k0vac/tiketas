import type { CheckoutContact, CheckoutOrder, TicketKind } from '#/lib/checkout.ts'

export const TOKEN_KEY = 'tiketas-auth-token'

export type AuthUser = {
  id: number
  name: string
  email: string
  phone: string
}

export type AuthResponse = {
  token: string
  user: AuthUser
}

export type CreateOrderInput = {
  screeningId: string
  ticketType: TicketKind
  seats: Array<string>
  concessions: Record<string, number>
  contact: CheckoutContact
  movieTitle: string
  screeningLabel: string
}

export type GiftCard = {
  id: string
  amount: number
  recipientName: string
  contact: CheckoutContact
  qrPayload: string
  qrDataUrl: string | null
  createdAt: string
}

export type CreateGiftCardInput = {
  amount: number
  recipientName?: string
  contact: CheckoutContact
}

export class ApiError extends Error {
  status: number
  seats: Array<string>

  constructor(message: string, status: number, seats: Array<string> = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.seats = seats
  }
}

export function getApiBase() {
  const raw = import.meta.env.VITE_API_URL || 'https://sekund.k0vac.sh'
  return raw.replace(/\/$/, '')
}

export function readToken() {
  if (typeof window === 'undefined') return null
  return window.localStorage.getItem(TOKEN_KEY)
}

export function writeToken(token: string | null) {
  if (typeof window === 'undefined') return
  if (token) window.localStorage.setItem(TOKEN_KEY, token)
  else window.localStorage.removeItem(TOKEN_KEY)
}

async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  const token = readToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(`${getApiBase()}${path}`, {
    ...init,
    headers,
  })

  const text = await response.text()
  let payload: unknown = null
  if (text) {
    try {
      payload = JSON.parse(text) as unknown
    } catch {
      payload = null
    }
  }

  if (!response.ok) {
    const record = payload && typeof payload === 'object' ? payload : {}
    const message =
      'error' in record && typeof record.error === 'string'
        ? record.error
        : 'Request failed'
    const seats =
      'seats' in record && Array.isArray(record.seats)
        ? record.seats.filter((seat): seat is string => typeof seat === 'string')
        : []
    throw new ApiError(message, response.status, seats)
  }

  return payload as T
}

export function registerAccount(input: {
  name: string
  email: string
  phone: string
  password: string
}) {
  return api<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function loginAccount(input: { email: string; password: string }) {
  return api<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function fetchCurrentUser() {
  return api<{ user: AuthUser }>('/api/auth/me')
}

export function fetchOccupiedSeats(screeningId: string) {
  return api<{ occupied: Array<string> }>(
    `/api/screenings/${encodeURIComponent(screeningId)}/seats`,
  ).then((payload) => payload.occupied)
}

export function fetchOrders() {
  return api<{ orders: Array<CheckoutOrder> }>('/api/orders').then(
    (payload) => payload.orders,
  )
}

export function createOrder(input: CreateOrderInput) {
  return api<{ order: CheckoutOrder }>('/api/orders', {
    method: 'POST',
    body: JSON.stringify(input),
  }).then((payload) => payload.order)
}

export function fetchGiftCards() {
  return api<{ giftCards: Array<GiftCard> }>('/api/gift-cards').then(
    (payload) => payload.giftCards,
  )
}

export function createGiftCard(input: CreateGiftCardInput) {
  return api<{ giftCard: GiftCard }>('/api/gift-cards', {
    method: 'POST',
    body: JSON.stringify(input),
  }).then((payload) => payload.giftCard)
}

export function safeRedirect(value: unknown, fallback = '/') {
  if (typeof value !== 'string') return fallback
  if (!value.startsWith('/') || value.startsWith('//')) return fallback
  return value
}
