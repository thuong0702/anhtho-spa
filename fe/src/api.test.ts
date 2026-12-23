import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError, apiUrl } from './api'
import { jsonResponse } from './test/fixtures'

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.stubEnv('VITE_API_URL', '')
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => {
  fetchMock.mockReset()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('apiUrl', () => {
  it('mặc định gọi /api cùng tên miền', () => expect(apiUrl('/auth/me')).toBe('/api/auth/me'))
  it('dùng VITE_API_URL nếu có, bỏ dấu / cuối', () => {
    vi.stubEnv('VITE_API_URL', 'https://be.example.com/')
    expect(apiUrl('/auth/me')).toBe('https://be.example.com/api/auth/me')
  })
})

describe('api', () => {
  it('POST gửi JSON và credentials', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { ok: true }))
    expect(await api('/x', { method: 'POST', body: { a: 1 } })).toEqual({ ok: true })
    expect(fetchMock).toHaveBeenCalledWith('/api/x', expect.objectContaining({
      method: 'POST', credentials: 'include', body: '{"a":1}',
      headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
    }))
  })

  it('POST không có body vẫn gửi {} kiểu JSON (qua được chống CSRF)', async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, { ok: true }))
    await api('/auth/logout', { method: 'POST' })
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/logout', expect.objectContaining({ body: '{}' }))
  })

  it('GET không gửi body', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { user: null }))
    await api('/auth/me')
    const init = fetchMock.mock.calls[0][1]!
    expect(init).toMatchObject({ method: 'GET', credentials: 'include' })
    expect(init.body).toBeUndefined()
  })

  it('lỗi có message', async () => {
    fetchMock.mockResolvedValue(jsonResponse(409, { message: 'Trùng' }))
    const error = await api('/x').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 409, message: 'Trùng' })
  })

  it('message là mảng thì nối lại', async () => {
    fetchMock.mockResolvedValue(jsonResponse(400, { message: ['Sai tên.', 'Sai email.'] }))
    await expect(api('/x')).rejects.toMatchObject({ status: 400, message: 'Sai tên. Sai email.' })
  })

  it('lỗi mạng', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    await expect(api('/x')).rejects.toMatchObject({ status: 0, message: 'Đã xảy ra lỗi kết nối. Vui lòng thử lại.' })
  })

  it('response không phải JSON', async () => {
    fetchMock.mockResolvedValue(new Response('<html>502</html>', { status: 502 }))
    await expect(api('/x')).rejects.toMatchObject({ status: 0, message: 'Đã xảy ra lỗi kết nối. Vui lòng thử lại.' })
  })
})
