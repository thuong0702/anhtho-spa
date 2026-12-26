const NETWORK_ERROR = 'Đã xảy ra lỗi kết nối. Vui lòng thử lại.'

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

/** Để trống VITE_API_URL thì gọi /api cùng tên miền (Vite proxy khi dev, rewrite khi deploy). */
export function apiUrl(path: string): string {
  return (import.meta.env.VITE_API_URL || '').replace(/\/$/, '') + '/api' + path
}

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'

export async function api<T>(path: string, opts: { method?: Method; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  const method = opts.method ?? 'GET'
  const init: RequestInit = { method, credentials: 'include', signal: opts.signal, headers: { Accept: 'application/json' } }
  if (method !== 'GET') {
    // Backend chỉ nhận request thay đổi dữ liệu dạng JSON (chống CSRF), kể cả khi không có body.
    init.headers = { Accept: 'application/json', 'Content-Type': 'application/json' }
    init.body = JSON.stringify(opts.body ?? {})
  }

  let response: Response
  try {
    response = await fetch(apiUrl(path), init)
  } catch (error) {
    if (opts.signal?.aborted) throw error
    throw new ApiError(0, NETWORK_ERROR)
  }

  let data: unknown
  try {
    data = await response.json()
  } catch {
    throw new ApiError(0, NETWORK_ERROR)
  }

  if (!response.ok) {
    const message = (data as { message?: unknown } | null)?.message
    throw new ApiError(
      response.status,
      Array.isArray(message) ? message.join(' ') : typeof message === 'string' ? message : NETWORK_ERROR,
    )
  }
  return data as T
}
