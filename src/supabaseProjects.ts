import type { Project } from './content/portfolio'
import type { ProjectInput } from './projectService'
import { supabase, type ProjectRow, type ProjectRowInput } from './supabase'

const bucket = 'project-images'
const signedUrlLifetime = 600

function client() {
  if (!supabase) throw new Error('Supabase is not configured.')
  return supabase
}

function projectFromRow(row: ProjectRow, imageUrls: Map<string, string>): Project {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    category: row.category,
    description: row.description,
    technologies: row.technologies,
    imageUrl: row.image_path ? imageUrls.get(row.image_path) ?? null : row.image_url,
    imagePath: row.image_path,
    imageAlt: row.image_alt,
    repositoryUrl: row.repository_url,
    liveUrl: row.live_url,
    isFeatured: row.is_featured,
    isPublished: row.is_published,
    displayOrder: row.display_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export async function loadSupabaseProjects(admin: boolean) {
  let query = client().from('projects').select('*').order('display_order').order('created_at').order('id')
  if (!admin) query = query.eq('is_published', true)
  const { data: rows, error } = await query
  if (error) throw new Error(admin ? 'Could not load projects from Supabase.' : 'Projects are temporarily unavailable.')
  const paths = rows.flatMap((row) => row.image_path ? [row.image_path] : [])
  const urls = new Map<string, string>()
  if (paths.length) {
    const { data } = await client().storage.from(bucket).createSignedUrls(paths, signedUrlLifetime)
    data?.forEach(({ path, signedUrl }) => { if (path && signedUrl) urls.set(path, signedUrl) })
  }
  return rows.map((row) => projectFromRow(row, urls))
}

async function uploadImage(image: Blob) {
  const extension = image.type === 'image/jpeg' ? 'jpg' : image.type === 'image/png' ? 'png' : 'webp'
  const path = crypto.randomUUID() + '.' + extension
  const { error } = await client().storage.from(bucket).upload(path, image, { contentType: image.type, upsert: false })
  if (error) {
    await removeImage(path)
    throw new Error('Could not upload the project image.')
  }
  return path
}

async function removeImage(path: string | null) {
  if (!path) return
  try {
    const { error } = await client().storage.from(bucket).remove([path])
    if (error) console.warn('An unused project image could not be removed from Storage.')
  } catch {
    console.warn('An unused project image could not be removed from Storage.')
  }
}

export async function saveSupabaseProject(id: string, slug: string, values: ProjectInput, previous?: Project, image?: Blob) {
  const uploadedPath = image ? await uploadImage(image) : null
  const imagePath = uploadedPath ?? values.imagePath
  const row: ProjectRowInput = {
    id,
    slug,
    title: values.title,
    category: values.category,
    description: values.description,
    technologies: values.technologies,
    image_path: imagePath,
    image_url: imagePath ? null : values.imageUrl,
    image_alt: values.imageAlt,
    repository_url: values.repositoryUrl,
    live_url: values.liveUrl,
    is_featured: values.isFeatured,
    is_published: values.isPublished,
    display_order: values.displayOrder,
  }

  try {
    const result = previous
      ? await client().from('projects').update(row).eq('id', id).eq('updated_at', previous.updatedAt).select('id').maybeSingle()
      : await client().from('projects').insert(row).select('id').single()
    if (result.error) throw new Error('The project could not be saved to Supabase.')
    if (!result.data) throw new Error('The project was changed elsewhere. Reopen it before trying again.')
  } catch (error) {
    await removeImage(uploadedPath)
    throw error
  }
  if (previous?.imagePath && previous.imagePath !== imagePath) await removeImage(previous.imagePath)
}

export async function deleteSupabaseProject(project: Project) {
  const { data, error } = await client().from('projects').delete().eq('id', project.id)
    .eq('updated_at', project.updatedAt).select('id').maybeSingle()
  if (error) throw new Error('The project could not be removed.')
  if (!data) throw new Error('The project changed elsewhere. Refresh the list and try again.')
  await removeImage(project.imagePath)
}

export async function moveSupabaseProject(id: string, direction: -1 | 1) {
  const { error } = await client().rpc('move_portfolio_project', { project_id: id, direction })
  if (error) throw new Error('The project order could not be saved.')
}
