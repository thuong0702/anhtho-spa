import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { avatarInitial, getSession, homeFor, loadSession, login, logout, setSession } from './session'
import { jsonResponse, u } from './test/fixtures'

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.stubEnv('VITE_API_URL', '')
  vi.stubGlobal('fetch', fetchMock)
  setSession(null)
})
afterEach(() => {
  fetchMock.mockReset()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('session', () => {
  it('avatarInitial lấy chữ đầu của tên (chữ cuối)', () => {
    expect(avatarInitial('Nguyễn Thị Lan')).toBe('L')
    expect(avatarInitial('  trần   ánh  ')).toBe('Á')
    expect(avatarInitial('')).toBe('?')
  })
  it('homeFor', () => {
    expect(homeFor(u('admin'))).toBe('/admin')
    expect(homeFor(u('staff'))).toBe('/staff')
    expect(homeFor(u('customer'))).toBe('/')
  })

  it('loadSession trả null khi lỗi', async () => {
    setSession(u('admin'))
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    expect(await loadSession()).toBeNull()
    expect(getSession()).toBeNull()
  })

  it('loadSession lưu user từ /auth/me', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { user: u('staff') }))
    expect(await loadSession()).toMatchObject({ role: 'staff' })
    expect(getSession()).toMatchObject({ role: 'staff' })
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/me', expect.anything())
  })

  it('login lưu user; sai thì giữ nguyên và ném lỗi', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(401, { message: 'Sai thông tin đăng nhập hoặc mật khẩu.' }))
    await expect(login('a@x.vn', 'sai', false)).rejects.toMatchObject({ status: 401 })
    expect(getSession()).toBeNull()
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { user: u('admin') }))
    expect(await login('a@x.vn', 'dung12345', true)).toMatchObject({ role: 'admin' })
    expect(fetchMock).toHaveBeenLastCalledWith('/api/auth/login', expect.objectContaining({
      body: JSON.stringify({ identity: 'a@x.vn', password: 'dung12345', remember: true }),
    }))
    expect(getSession()).toMatchObject({ role: 'admin' })
  })

  it('logout xóa user kể cả khi server lỗi', async () => {
    setSession(u('admin'))
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    await logout()
    expect(getSession()).toBeNull()
  })
})
