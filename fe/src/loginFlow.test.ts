import { describe, expect, it } from 'vitest'
import { afterAdminLogin, afterCustomerLogin, forgotEmailError, newPasswordError } from './loginFlow'
import { u } from './test/fixtures'

describe('afterAdminLogin', () => {
  it('khách không vào được trang quản trị', () => {
    expect(afterAdminLogin(u('customer'), '/admin')).toEqual({ kind: 'denied' })
    expect(afterAdminLogin(u('customer', true), null)).toEqual({ kind: 'denied' })
  })
  it('mật khẩu tạm thì phải đổi trước', () => {
    expect(afterAdminLogin(u('admin', true), '/admin/users')).toEqual({ kind: 'change' })
  })
  it('đi tới next an toàn, không thì về trang của role', () => {
    expect(afterAdminLogin(u('admin'), '/admin/users')).toEqual({ kind: 'go', to: '/admin/users' })
    expect(afterAdminLogin(u('admin'), '//evil.com')).toEqual({ kind: 'go', to: '/admin' })
    expect(afterAdminLogin(u('staff'), null)).toEqual({ kind: 'go', to: '/staff' })
  })
})

describe('afterCustomerLogin', () => {
  it('mật khẩu tạm thì đổi ngay tại trang', () => {
    expect(afterCustomerLogin(u('customer', true), null)).toEqual({ kind: 'change' })
  })
  it('đi tới next an toàn, không thì về trang của role', () => {
    expect(afterCustomerLogin(u('customer'), '/booking')).toEqual({ kind: 'go', to: '/booking' })
    expect(afterCustomerLogin(u('customer'), 'https://evil.com')).toEqual({ kind: 'go', to: '/' })
    expect(afterCustomerLogin(u('admin'), null)).toEqual({ kind: 'go', to: '/admin' })
  })
})

describe('newPasswordError', () => {
  it('ít nhất 8 ký tự', () => {
    expect(newPasswordError('ngan', 'ngan')).toBe('Mật khẩu phải có ít nhất 8 ký tự.')
    expect(newPasswordError('ngan', 'ngan', true)).toBe('Password must be at least 8 characters.')
  })
  it('hai ô phải khớp', () => {
    expect(newPasswordError('matkhau123', 'matkhau124')).toBe('Mật khẩu xác nhận chưa khớp.')
    expect(newPasswordError('matkhau123', 'matkhau124', true)).toBe('The passwords do not match.')
  })
  it('hợp lệ thì null', () => expect(newPasswordError('matkhau123', 'matkhau123')).toBeNull())
})

describe('forgotEmailError', () => {
  it('phải là email', () => {
    expect(forgotEmailError('0987654321')).toBe('Vui lòng nhập email để nhận link đặt lại mật khẩu.')
    expect(forgotEmailError('0987654321', true)).toBe('Please enter your email to receive a reset link.')
    expect(forgotEmailError(' lan@gmail.com ')).toBeNull()
  })
})
