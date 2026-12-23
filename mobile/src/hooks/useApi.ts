import { useFocusEffect } from "expo-router"
import { useCallback, useRef, useState } from "react"
import { getErrorMessage } from "@/services/api/client"

type Options = {
  /** false: không gọi API (vd: chưa đăng nhập) */
  enabled?: boolean
}

/**
 * Gọi API khi màn hình được focus (và khi deps thay đổi).
 * Trả về data/loading/error cùng hàm reload & refresh (kéo để làm mới).
 */
export function useApi<T>(
  fetcher: () => Promise<T>,
  deps: unknown[] = [],
  { enabled = true }: Options = {},
) {
  const [data, setData] = useState<T | undefined>(undefined)
  const [loading, setLoading] = useState(enabled)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestId = useRef(0)
  const hasData = useRef(false)

  const run = useCallback(
    async (mode: "initial" | "refresh" | "silent") => {
      if (!enabled) {
        setLoading(false)
        return
      }
      const id = ++requestId.current
      if (mode === "refresh") setRefreshing(true)
      else if (mode === "initial" && !hasData.current) setLoading(true)
      try {
        const result = await fetcher()
        if (id !== requestId.current) return
        hasData.current = true
        setData(result)
        setError(null)
      } catch (err) {
        if (id !== requestId.current) return
        setError(getErrorMessage(err, "Không tải được dữ liệu."))
      } finally {
        if (id === requestId.current) {
          setLoading(false)
          setRefreshing(false)
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [enabled, ...deps],
  )

  useFocusEffect(
    useCallback(() => {
      void run("initial")
    }, [run]),
  )

  return {
    data,
    setData,
    loading,
    refreshing,
    error,
    reload: () => run("silent"),
    refresh: () => run("refresh"),
  }
}
