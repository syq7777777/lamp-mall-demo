import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import * as api from '../api'
import type { User } from '../types'

type ToastKind = 'info' | 'error' | 'success'
interface ToastItem {
  id: number
  text: string
  kind: ToastKind
}

interface AppState {
  user: User | null
  ready: boolean
  login: (phone: string, password: string) => Promise<User>
  logout: () => Promise<void>
  refreshUser: () => void
  toast: (text: string, kind?: ToastKind) => void
  toasts: ToastItem[]
  dismiss: (id: number) => void
}

const AppContext = createContext<AppState | null>(null)

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(() => api.currentUser())
  const [ready, setReady] = useState(false)
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const seq = useRef(0)

  useEffect(() => {
    setReady(true)
  }, [])

  const dismiss = useCallback((id: number) => {
    setToasts((list) => list.filter((t) => t.id !== id))
  }, [])

  const toast = useCallback(
    (text: string, kind: ToastKind = 'info') => {
      const id = ++seq.current
      setToasts((list) => [...list.slice(-2), { id, text, kind }])
      window.setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 3200)
    },
    [],
  )

  const login = useCallback(async (phone: string, password: string) => {
    const next = await api.login(phone, password)
    setUser(next)
    return next
  }, [])

  const logout = useCallback(async () => {
    await api.logout()
    setUser(null)
  }, [])

  const refreshUser = useCallback(() => {
    setUser(api.currentUser())
  }, [])

  const value = useMemo(
    () => ({ user, ready, login, logout, refreshUser, toast, toasts, dismiss }),
    [user, ready, login, logout, refreshUser, toast, toasts, dismiss],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export const useApp = () => {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp 必须在 AppProvider 内使用')
  return ctx
}

export const errorMessage = (error: unknown) => {
  if (error instanceof api.ApiError) return error.message
  if (error instanceof Error) return error.message
  return '操作失败，请稍后重试'
}

/** 通用异步加载 hook：loading / error / data / reload */
export const useAsync = <T,>(loader: () => Promise<T>, deps: unknown[] = []) => {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const loaderRef = useRef(loader)
  loaderRef.current = loader

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await loaderRef.current()
      setData(result)
      return result
    } catch (err) {
      setError(errorMessage(err))
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  return { data, loading, error, reload, setData }
}
