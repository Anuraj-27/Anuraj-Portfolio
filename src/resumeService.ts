import { useEffect, useSyncExternalStore } from 'react'
import { supabase, type ResumeRow } from './supabase'

const bucket = 'resume-files'
const filename = 'Anuraj-Yadav-Resume.pdf'
const maxResumeBytes = 5 * 1024 * 1024

type ResumeState = { status: 'loading' | 'ready' | 'error'; current: ResumeRow | null }
let state: ResumeState = { status: supabase ? 'loading' : 'ready', current: null }
let pendingRead: Promise<ResumeRow | null> | null = null
const listeners = new Set<() => void>()

function publish(next: ResumeState) {
  state = next
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

function getSnapshot() {
  return state
}

export function useResume() {
  useEffect(() => { void refreshResume().catch(() => {}) }, [])
  return useSyncExternalStore(subscribe, getSnapshot)
}

export function refreshResume() {
  const client = supabase
  if (!client) return Promise.resolve(null)
  if (pendingRead) return pendingRead
  pendingRead = (async () => {
    try {
      const { data, error } = await client.from('resume_settings').select('id, file_path, updated_at').eq('id', 1).single()
      if (error) throw error
      publish({ status: 'ready', current: data })
      return data
    } catch {
      publish({ ...state, status: 'error' })
      throw new Error('Could not load the résumé. Try again.')
    } finally {
      pendingRead = null
    }
  })()
  return pendingRead
}

export async function validateResume(file: File) {
  if (!file.name.toLowerCase().endsWith('.pdf') || (file.type && file.type !== 'application/pdf')) throw new Error('Choose a PDF file.')
  if (!file.size) throw new Error('The PDF is empty.')
  if (file.size > maxResumeBytes) throw new Error('The PDF must be 5 MB or smaller.')
  if (!/^%PDF-[12]\.\d/.test(await file.slice(0, 8).text())) throw new Error('This file is not a valid PDF.')
}

async function removeInactiveFile(path: string | null) {
  if (!supabase || !path) return
  try {
    const { error } = await supabase.storage.from(bucket).remove([path])
    if (error) console.warn('An inactive résumé file could not be removed.')
  } catch {
    console.warn('An inactive résumé file could not be removed.')
  }
}

export async function publishResume(file: File, previous: ResumeRow) {
  const client = supabase
  if (!client) throw new Error('Connect Supabase to publish a résumé.')
  await validateResume(file)

  const path = crypto.randomUUID() + '.pdf'
  const { error: uploadError } = await client.storage.from(bucket).upload(path, file, {
    contentType: 'application/pdf', cacheControl: '60', upsert: false,
  })
  if (uploadError) {
    await removeInactiveFile(path)
    throw new Error('The résumé could not be uploaded. Try again.')
  }

  try {
    const update = client.from('resume_settings').update({ file_path: path }).eq('id', previous.id)
    const conditional = previous.file_path ? update.eq('file_path', previous.file_path) : update.is('file_path', null)
    const { data, error } = await conditional.select('id, file_path, updated_at').maybeSingle()
    if (error) throw new Error('The uploaded PDF could not be published.')
    if (!data) throw new Error('The résumé changed in another session. Review the latest version and try again.')

    // Let any older read finish before publishing the new snapshot.
    await pendingRead?.catch(() => {})
    publish({ status: 'ready', current: data })
    await removeInactiveFile(previous.file_path)
  } catch (error) {
    await removeInactiveFile(path)
    await refreshResume().catch(() => {})
    throw error
  }
}

export async function downloadResume() {
  const client = supabase
  if (!client) throw new Error('No résumé has been published yet.')

  const current = await refreshResume()
  if (!current?.file_path) throw new Error('No résumé has been published yet.')
  const { data, error } = await client.storage.from(bucket).download(current.file_path)
  if (error) throw new Error('Could not download the résumé. Try again.')

  const url = URL.createObjectURL(data)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000)
}
