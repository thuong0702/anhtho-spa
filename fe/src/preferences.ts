export function preference(key: string) {
  try { return localStorage.getItem('anhtho-' + key) }
  catch { return null }
}

export function remember(key: string, value: string) {
  try { localStorage.setItem('anhtho-' + key, value) }
  catch { /* Continue with the current page preference. */ }
}

export const initialLanguage = () => preference('language') === 'en' ? 'en' : 'vi'
