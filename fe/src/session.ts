import { useSyncExternalStore } from 'react'
import { api } from './api'

export type Role = 'customer' | 'staff' | 'admin'

export type MemberTier = {
  id: number
  name: string
  color: string
  serviceDiscountPercent: number
  productDiscountPercent: number
}

/** Khớp SessionUserDto ở backend (be/src/auth/dto.ts). */
export type SessionUser = {
  id: number
  fullName: string
  email: string | null
  phone: string | null
  role: Role
  tier: MemberTier | null
  mustChangePassword: boolean
}

let current: SessionUser | null = null
const listeners = new Set<() => void>()

export function getSession(): SessionUser | null {
  return current
}

export function setSession(user: SessionUser | null): void {
  current = user
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useSession(): SessionUser | null {
  return useSyncExternalStore(subscribe, getSession, getSession)
}

/**
 * Hỏi backend ai đang đăng nhập. Mọi lỗi (mất mạng, backend chậm quá `timeoutMs`) đều coi như chưa đăng nhập,
 * để trang công khai không bị treo khi backend có vấn đề.
 */
export async function loadSession(timeoutMs = 5000): Promise<SessionUser | null> {
  try {
    const { user } = await api<{ user: SessionUser | null }>('/auth/me', { signal: AbortSignal.timeout(timeoutMs) })
    setSession(user ?? null)
  } catch {
    setSession(null)
  }
  return current
}

export async function login(identity: string, password: string, remember: boolean): Promise<SessionUser> {
  const { user } = await api<{ user: SessionUser }>('/auth/login', { method: 'POST', body: { identity, password, remember } })
  setSession(user)
  return user
}

export async function logout(): Promise<void> {
  try {
    await api('/auth/logout', { method: 'POST' })
  } catch {
    // Phiên trên server có thể đã hết hạn; phía trình duyệt vẫn coi như đã đăng xuất.
  } finally {
    setSession(null)
  }
}

export function homeFor(user: SessionUser): '/admin' | '/staff' | '/' {
  return user.role === 'admin' ? '/admin' : user.role === 'staff' ? '/staff' : '/'
}

/** Chữ hiện trong avatar: chữ cái đầu của tên (từ cuối trong họ tên). */
export function avatarInitial(fullName: string): string {
  const name = fullName.trim().split(/\s+/).pop() ?? ''
  return name ? name.charAt(0).toLocaleUpperCase('vi-VN') : '?'
}
