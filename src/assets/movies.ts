import catalogEn from './data/movies.json' with { type: 'json' }
import catalogSr from './data/movies.sr.json' with { type: 'json' }
import { withBase } from '#/lib/paths.ts'
import type { MovieProfile } from './types.ts'

export type { MovieCastMember, MovieProfile, MovieTrailer } from './types.ts'

function prepareCatalog(
  catalog: ReadonlyArray<MovieProfile>,
): Array<MovieProfile> {
  return catalog.map((movie) => ({
    ...movie,
    poster: withBase(movie.poster),
    backdrop: withBase(movie.backdrop),
  }))
}

const englishMovies = prepareCatalog(catalogEn)
const serbianById = new Map(
  prepareCatalog(catalogSr).map((movie) => [movie.id, movie]),
)
const serbianMovies = englishMovies.map(
  (movie) => serbianById.get(movie.id) ?? movie,
)

export function getMovies(language = 'sr'): Array<MovieProfile> {
  return language.startsWith('en') ? englishMovies : serbianMovies
}

export const movies = getMovies()

export function getMovieBySlug(slug: string, language = 'sr') {
  return getMovies(language).find((movie) => movie.slug === slug)
}

export function getMovieById(id: number, language = 'sr') {
  return getMovies(language).find((movie) => movie.id === id)
}
