import type { Role, SessionUser } from '../session'

/** SessionUser giả cho test. */
export function u(role: Role, mustChangePassword = false): SessionUser {
  return { id: 1, fullName: 'Test', email: 't@x.vn', phone: null, role, tier: null, mustChangePassword }
}

export function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}
