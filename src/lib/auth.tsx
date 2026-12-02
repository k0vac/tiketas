import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  fetchCurrentUser,
  loginAccount,
  readToken,
  registerAccount,
  writeToken,
} from '#/lib/api.ts'
import type { AuthUser } from '#/lib/api.ts'

type AuthContextValue = {
  user: AuthUser | null
  ready: boolean
  login: (input: { email: string; password: string }) => Promise<AuthUser>
  register: (input: {
    name: string
    email: string
    phone: string
    password: string
  }) => Promise<AuthUser>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    if (!readToken()) {
      setReady(true)
      return
    }
    void fetchCurrentUser()
      .then((payload) => {
        if (!cancelled) setUser(payload.user)
      })
      .catch(() => {
        writeToken(null)
        if (!cancelled) setUser(null)
      })
      .finally(() => {
        if (!cancelled) setReady(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(async (input: { email: string; password: string }) => {
    const payload = await loginAccount(input)
    writeToken(payload.token)
    setUser(payload.user)
    return payload.user
  }, [])

  const register = useCallback(
    async (input: {
      name: string
      email: string
      phone: string
      password: string
    }) => {
      const payload = await registerAccount(input)
      writeToken(payload.token)
      setUser(payload.user)
      return payload.user
    },
    [],
  )

  const logout = useCallback(() => {
    writeToken(null)
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, ready, login, register, logout }),
    [user, ready, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return value
}
