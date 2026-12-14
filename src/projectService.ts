import { useEffect, useSyncExternalStore } from 'react'
import { projects, type Project } from './content/portfolio'
import { supabase } from './supabase'
import { deleteSupabaseProject, loadSupabaseProjects, moveSupabaseProject, saveSupabaseProject } from './supabaseProjects'

export type ProjectInput = Omit<Project, 'id' | 'slug' | 'createdAt' | 'updatedAt'>
export const projectLimits = { title: 120, category: 60, description: 2000, technology: 40, imageAlt: 180 }
export const maxImageBytes = 5 * 1024 * 1024
export const maxDisplayOrder = 2_147_483_647

export function isLocalProjectPreview() {
  return !supabase && import.meta.env.DEV &&
    ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)
}

let records: readonly Project[] = projects
const listeners = new Set<() => void>()
const imageUrls = new Map<string, Blob>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

function ordered(items: readonly Project[]) {
  return [...items].sort((a, b) => a.displayOrder - b.displayOrder || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))
}

let admin = supabase ? [] : ordered(records)
let published = admin.filter((project) => project.isPublished)
let featured = published.filter((project) => project.isFeatured).slice(0, 3)
type LoadState = 'idle' | 'loading' | 'ready' | 'error'
let publicState: LoadState = supabase ? 'idle' : 'ready'
let adminState: LoadState = supabase ? 'idle' : 'ready'
let publicRequest = 0
let adminRequest = 0

function notify() {
  listeners.forEach((listener) => listener())
}

function commit(items: readonly Project[]) {
  records = items
  admin = ordered(records)
  published = admin.filter((project) => project.isPublished)
  featured = published.filter((project) => project.isFeatured).slice(0, 3)
  notify()
}

function requireProjectEditing() {
  if (!supabase && !isLocalProjectPreview()) throw new Error('Project management is unavailable.')
}

export function getPublishedProjects(): readonly Project[] {
  return published
}

export function getFeaturedProjects(): readonly Project[] {
  return featured
}

export function getAllAdminProjects(): readonly Project[] {
  requireProjectEditing()
  return admin
}

export function useProjectList(getProjects: () => readonly Project[]) {
  return useSyncExternalStore(subscribe, getProjects)
}

export async function refreshPublicProjects() {
  if (!supabase) return
  const request = ++publicRequest
  publicState = 'loading'
  notify()
  try {
    const items = await loadSupabaseProjects(false)
    if (request !== publicRequest) return
    published = items
    featured = published.filter((item) => item.isFeatured).slice(0, 3)
    publicState = 'ready'
  } catch {
    if (request !== publicRequest) return
    publicState = 'error'
  }
  notify()
}

export async function refreshAdminProjects() {
  if (!supabase) return
  const request = ++adminRequest
  adminState = 'loading'
  notify()
  try {
    const items = await loadSupabaseProjects(true)
    if (request !== adminRequest) return
    admin = items
    adminState = 'ready'
  } catch {
    if (request !== adminRequest) return
    adminState = 'error'
  }
  notify()
}

export function clearAdminProjects() {
  if (!supabase) return
  adminRequest += 1
  admin = []
  adminState = 'idle'
  notify()
}

function getPublicState() { return publicState }
function getAdminState() { return adminState }

export function usePublicProjectState() {
  useEffect(() => {
    void refreshPublicProjects()
    const timer = supabase ? window.setInterval(() => void refreshPublicProjects(), 8 * 60 * 1000) : undefined
    return () => window.clearInterval(timer)
  }, [])
  return useSyncExternalStore(subscribe, getPublicState)
}

export function useAdminProjectState() {
  useEffect(() => { void refreshAdminProjects() }, [])
  return useSyncExternalStore(subscribe, getAdminState)
}

async function refreshAfterMutation() {
  await Promise.all([refreshAdminProjects(), refreshPublicProjects()])
}

export function normalizeProjectUrl(value: string | null) {
  const url = value?.trim()
  if (!url) return null
  try {
    const parsed = new URL(url)
    if (/^https?:\/\//i.test(url) && !parsed.username && !parsed.password) return parsed.href
  } catch {
    // Invalid input is reported below.
  }
  throw new Error('Enter a full http:// or https:// URL without credentials.')
}

export function safeProjectUrl(value: string | null) {
  try {
    return normalizeProjectUrl(value)
  } catch {
    return null
  }
}

function required(value: string, label: string, limit: number) {
  const text = value.trim()
  if (!text || text.length > limit) throw new Error(label + ' must contain 1–' + limit + ' characters.')
  return text
}

function validate(input: ProjectInput): ProjectInput {
  if (!Number.isInteger(input.displayOrder) || input.displayOrder < 0 || input.displayOrder > maxDisplayOrder) {
    throw new Error('Display order must be a whole number from 0 to ' + maxDisplayOrder + '.')
  }
  const technologies = input.technologies.map((tag) => required(tag, 'Technology', projectLimits.technology))
  if (new Set(technologies.map((tag) => tag.toLowerCase())).size !== technologies.length) {
    throw new Error('Technology tags must be unique.')
  }
  const imageAlt = input.imageAlt.trim()
  if (imageAlt.length > projectLimits.imageAlt) throw new Error('Image description is too long.')
  return {
    ...input,
    title: required(input.title, 'Project name', projectLimits.title),
    category: required(input.category, 'Project category', projectLimits.category),
    description: required(input.description, 'Project description', projectLimits.description),
    technologies,
    imageAlt,
    repositoryUrl: normalizeProjectUrl(input.repositoryUrl),
    liveUrl: normalizeProjectUrl(input.liveUrl),
  }
}

function makeSlug(title: string) {
  const base = title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'project'
  const existing = new Set(records.map((item) => item.slug))
  let slug = base
  for (let suffix = 2; existing.has(slug); suffix += 1) slug = base + '-' + suffix
  return slug
}

export async function createProject(input: ProjectInput) {
  requireProjectEditing()
  const values = validate(input)
  const id = crypto.randomUUID()
  if (supabase) {
    await saveSupabaseProject(id, makeSlug(values.title) + '-' + id.slice(0, 8), values, undefined, imageUrls.get(values.imageUrl ?? ''))
    deleteProjectImage(values.imageUrl)
    await refreshAfterMutation()
    return
  }
  const now = new Date().toISOString()
  const project = { ...values, id, slug: makeSlug(values.title), createdAt: now, updatedAt: now }
  commit([...records, project])
}

export async function updateProject(id: string, changes: Partial<ProjectInput>, expectedVersion?: string) {
  requireProjectEditing()
  const previous = admin.find((item) => item.id === id)
  if (!previous) throw new Error('This project could not be found.')
  if (expectedVersion && previous.updatedAt !== expectedVersion) throw new Error('The project was changed elsewhere. Reopen it before trying again.')
  const values = validate({ ...previous, ...changes })
  if (supabase) {
    try {
      await saveSupabaseProject(id, previous.slug, values, previous, imageUrls.get(values.imageUrl ?? ''))
      deleteProjectImage(values.imageUrl)
    } finally {
      await refreshAfterMutation()
    }
    return
  }
  const project = { ...previous, ...values, updatedAt: new Date().toISOString() }
  commit(records.map((item) => item.id === id ? project : item))
  if (previous.imageUrl !== project.imageUrl) deleteProjectImage(previous.imageUrl)
}

export async function deleteProject(id: string) {
  requireProjectEditing()
  const previous = admin.find((item) => item.id === id)
  if (!previous) return
  if (supabase) {
    try {
      await deleteSupabaseProject(previous)
    } finally {
      await refreshAfterMutation()
    }
    return
  }
  commit(records.filter((item) => item.id !== id))
  deleteProjectImage(previous.imageUrl)
}

export async function moveProject(id: string, direction: -1 | 1) {
  requireProjectEditing()
  if (supabase) {
    try {
      await moveSupabaseProject(id, direction)
    } finally {
      await refreshAfterMutation()
    }
    return
  }
  const items = ordered(records)
  const from = items.findIndex((item) => item.id === id)
  const to = from + direction
  if (from < 0 || to < 0 || to >= items.length) return
  const sortedOrders = items.map((item) => item.displayOrder)
  const [project] = items.splice(from, 1)
  items.splice(to, 0, project)
  const now = new Date().toISOString()
  const next = new Set(sortedOrders).size === items.length ? sortedOrders : items.map((_, index) => index + 1)
  commit(items.map((item, index) => item.displayOrder === next[index]
    ? item
    : { ...item, displayOrder: next[index], updatedAt: now }))
}

function imageType(bytes: Uint8Array) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg'
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => byte === bytes[index])) return 'image/png'
  const header = new TextDecoder().decode(bytes)
  if (header.startsWith('RIFF') && header.slice(8, 12) === 'WEBP') return 'image/webp'
  return null
}

export async function uploadProjectImage(file: File) {
  requireProjectEditing()
  if (!file.size || file.size > maxImageBytes) throw new Error('Choose an image up to 5 MB.')
  const type = imageType(new Uint8Array(await file.slice(0, 12).arrayBuffer()))
  if (!type || (file.type && file.type !== type)) throw new Error('Choose a valid JPG, PNG, or WebP image.')

  const blob = new Blob([file], { type })
  const imageUrl = URL.createObjectURL(blob)
  const image = new Image()
  image.src = imageUrl
  try {
    await image.decode()
  } catch {
    URL.revokeObjectURL(imageUrl)
    throw new Error('This image could not be opened.')
  }
  imageUrls.set(imageUrl, blob)
  return { imageUrl, imagePath: null }
}

export function deleteProjectImage(url: string | null) {
  if (url && !records.some((item) => item.imageUrl === url) && imageUrls.delete(url)) URL.revokeObjectURL(url)
}
