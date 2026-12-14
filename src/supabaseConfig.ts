function readPublishableKey(value: string) {
  if (/^sb_publishable_[A-Za-z0-9_-]+$/.test(value)) return value
  // Legacy browser keys are JWTs with the anon role.
  try {
    if (value && JSON.parse(atob(value.split('.')[1].replaceAll('-', '+').replaceAll('_', '/'))).role === 'anon') return value
  } catch {
    return undefined
  }
}

function readProjectUrl(value: string) {
  try {
    const url = new URL(value)
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
    if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) return
    if (url.protocol === 'https:' || (url.protocol === 'http:' && local)) return url.origin
  } catch {
    return undefined
  }
}

export function readSupabaseConfig(rawUrl?: string, rawKey?: string) {
  const url = rawUrl?.trim() ?? ''
  const key = rawKey?.trim() ?? ''
  if (!url && !key) return null
  const projectUrl = readProjectUrl(url)
  const publishableKey = readPublishableKey(key)
  if (!projectUrl || !publishableKey) {
    throw new Error('Set both VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY using the project API URL and browser publishable key.')
  }
  return { projectUrl, publishableKey }
}
