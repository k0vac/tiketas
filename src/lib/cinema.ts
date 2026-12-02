import concessionsJson from '#/assets/data/concessions.json' with { type: 'json' }
import concessionsSrJson from '#/assets/data/concessions.sr.json' with { type: 'json' }
import hallsJson from '#/assets/data/halls.json' with { type: 'json' }
import hallsSrJson from '#/assets/data/halls.sr.json' with { type: 'json' }
import screeningsJson from '#/assets/data/screenings.json' with { type: 'json' }
import { getMovies } from '#/assets/movies.ts'
import type { MovieProfile } from '#/assets/types.ts'
import { withBase } from '#/lib/paths.ts'

export type TicketPrices = {
  regular: number
  student: number
  vip: number
}

export type Screening = {
  id: string
  movieId: number
  date: string
  time: string
  hall: string
  language: string
  subtitles: string
  capacity: number
  availableSeats: number
  prices: TicketPrices
}

export type Concession = {
  id: number
  slug: string
  title: string
  subtitle?: string
  description: string
  price: number
  image: string
}

export type HallKind = 'cinemark-xd' | 'lovebox' | '3d-vision' | 'regular'

export type HallMapSide = 'left' | 'right' | 'end'

export type CinemaHall = {
  id: number
  slug: string
  kind: HallKind
  title: string
  subtitle: string
  description: string
  capacity: number
  image: string
  map: {
    row: number
    side: HallMapSide
  }
}

export type CinemaInfo = {
  name: string
  tagline: string
  city: string
  address: string
  district: string
  phone: string
}

type ScreeningsFile = {
  cinema: CinemaInfo
  timezone: string
  today: string
  currency: string
  ticketTypes: Array<{ id: keyof TicketPrices; label: string; labelSr: string }>
  screenings: Array<Screening>
}

const schedule = screeningsJson as ScreeningsFile

export const cinema = schedule.cinema
export const cinemaToday = schedule.today
export const ticketTypes = schedule.ticketTypes
export const screenings = schedule.screenings
export const GIFT_CARD_AMOUNTS = [1000, 2000, 5000] as const
export type GiftCardAmount = (typeof GIFT_CARD_AMOUNTS)[number]

export function isGiftCardAmount(value: unknown): value is GiftCardAmount {
  return (
    typeof value === 'number' &&
    (GIFT_CARD_AMOUNTS as readonly number[]).includes(value)
  )
}

function prepareConcessions(
  catalog: ReadonlyArray<Concession>,
): Array<Concession> {
  return catalog.map((item) => ({
    ...item,
    image: withBase(item.image) ?? item.image,
  }))
}

const englishConcessions = prepareConcessions(concessionsJson)
const serbianConcessions = prepareConcessions(concessionsSrJson)

export function getConcessions(language = 'sr'): Array<Concession> {
  return language.startsWith('en') ? englishConcessions : serbianConcessions
}

export const concessions = getConcessions()

function prepareHalls(catalog: ReadonlyArray<CinemaHall>): Array<CinemaHall> {
  return catalog.map((hall) => ({
    ...hall,
    image: withBase(hall.image) ?? hall.image,
  }))
}

const englishHalls = prepareHalls(hallsJson)
const serbianHalls = prepareHalls(hallsSrJson)

export function getHalls(language = 'sr'): Array<CinemaHall> {
  return language.startsWith('en') ? englishHalls : serbianHalls
}

export const halls = getHalls()

export const SAMPLE_TRAILER_KEY = 'aqz-KE-bpKQ'

export function getScreeningById(id: string) {
  return screenings.find((screening) => screening.id === id) ?? null
}

export function getMovieScreenings(movieId: number) {
  return screenings
    .filter((screening) => screening.movieId === movieId)
    .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`))
}

export function getNextScreening(movieId: number) {
  return (
    getMovieScreenings(movieId).find(
      (screening) => screening.date >= cinemaToday,
    ) ?? null
  )
}

export function getUpcomingDates(movieId: number, limit = 4) {
  const dates: Array<string> = []
  for (const screening of getMovieScreenings(movieId)) {
    if (screening.date < cinemaToday) continue
    if (!dates.includes(screening.date)) {
      dates.push(screening.date)
    }
    if (dates.length >= limit) break
  }
  return dates
}

export function getFeaturedMovie(language = 'sr'): MovieProfile {
  const movies = getMovies(language)
  const seed = Number(cinemaToday.replaceAll('-', ''))
  const playing = movies.filter((movie) => getNextScreening(movie.id))
  const pool = playing.length > 0 ? playing : movies
  const featured = pool.at(seed % pool.length)
  if (!featured) {
    throw new Error('No movies are loaded for the Tiketas programme.')
  }
  return featured
}

export function getTrailerKey(movie: MovieProfile) {
  if (movie.trailer?.site === 'YouTube' && movie.trailer.key) {
    return movie.trailer.key
  }
  return SAMPLE_TRAILER_KEY
}

export function formatRsd(amount: number, language = 'sr') {
  return new Intl.NumberFormat(language.startsWith('en') ? 'en-GB' : 'sr-RS', {
    style: 'currency',
    currency: 'RSD',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatDateLabel(
  isoDate: string,
  style: 'short' | 'long' = 'short',
  language = 'sr',
) {
  const date = new Date(`${isoDate}T12:00:00`)
  const locale = language.startsWith('en') ? 'en-GB' : 'sr-Latn-RS'
  if (style === 'long') {
    return new Intl.DateTimeFormat(locale, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(date)
  }
  return new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(date)
}

export function formatRuntime(minutes: number | null, language = 'sr') {
  if (!minutes) return null
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) {
    return language.startsWith('en') ? `${rest} min` : `${rest} min`
  }
  if (language.startsWith('en')) {
    return `${hours}h ${rest.toString().padStart(2, '0')}m`
  }
  return `${hours}č ${rest.toString().padStart(2, '0')}m`
}

export function occupancyKey(screening: Screening) {
  const taken = screening.capacity - screening.availableSeats
  const percent = Math.round((taken / screening.capacity) * 100)
  if (percent >= 90) return 'occupancy.full'
  if (percent >= 65) return 'occupancy.fast'
  return 'occupancy.open'
}
