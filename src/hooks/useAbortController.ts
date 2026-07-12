import { useCallback, useEffect, useRef } from "react";

/**
 * 提供自动取消的 AbortController
 * 组件卸载时自动 abort 所有未完成的请求
 *
 * @example
 * const { withAbort } = useAbortController();
 * const fetch = withAbort((signal) => client.get("/api/users", { signal }));
 */
export function useAbortController() {
  const controllerRef = useRef<AbortController>(new AbortController());

  useEffect(() => {
    return () => controllerRef.current.abort();
  }, []);

  const withAbort = useCallback(
    <Args extends unknown[], T>(fn: (signal: AbortSignal, ...args: Args) => Promise<T>) => {
      return (...args: Args) => fn(controllerRef.current.signal, ...args);
    },
    [],
  );

  return { withAbort };
}
