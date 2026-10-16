import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Runs an async function and tracks its `data`, `loading` and `error` state.
 *
 * - `immediate: true` runs it on mount and whenever `deps` change.
 * - Only the latest call may update state: a newer call, a deps change or unmount
 *   cancels the one in flight, so stale responses never overwrite fresh ones.
 * - `execute(...args)` resolves with the result, or `undefined` if the call failed
 *   or was cancelled (errors land in `error`, never as unhandled rejections).
 * - `retry()` repeats the last call with the same arguments.
 * - `setData` lets callers patch the result locally (append a page, drop a row).
 */
export function useAsync(asyncFn, deps = [], { immediate = true, initialData = null } = {}) {
  const [state, setState] = useState({ data: initialData, loading: immediate, error: null })
  const fnRef = useRef(asyncFn)
  const requestIdRef = useRef(0)
  const lastArgsRef = useRef([])

  useEffect(() => {
    fnRef.current = asyncFn
  })

  const execute = useCallback(async (...args) => {
    const requestId = ++requestIdRef.current
    const isCurrent = () => requestId === requestIdRef.current
    lastArgsRef.current = args
    setState((prev) => ({ ...prev, loading: true, error: null }))

    try {
      const data = await fnRef.current(...args)
      if (!isCurrent()) return undefined
      setState({ data, loading: false, error: null })
      return data
    } catch (error) {
      if (isCurrent()) setState((prev) => ({ ...prev, loading: false, error }))
      return undefined
    }
  }, [])

  const retry = useCallback(() => execute(...lastArgsRef.current), [execute])

  const setData = useCallback((updater) => {
    setState((prev) => ({
      ...prev,
      data: typeof updater === 'function' ? updater(prev.data) : updater,
    }))
  }, [])

  useEffect(() => {
    if (immediate) execute()
    return () => {
      // Invalidate whatever is in flight; it belongs to the previous deps (or an unmounted component).
      requestIdRef.current += 1
      setState((prev) => (prev.loading ? { ...prev, loading: false } : prev))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- callers own the deps list
  }, deps)

  return { ...state, execute, retry, setData }
}
