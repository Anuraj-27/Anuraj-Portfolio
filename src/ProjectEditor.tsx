import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ImagePlus, Upload, X } from 'lucide-react'
import { primaryButton } from './components'
import type { Project } from './content/portfolio'
import { ProjectCard } from './ProjectCard'
import { createProject, deleteProjectImage, maxDisplayOrder, normalizeProjectUrl, projectLimits, updateProject, uploadProjectImage, type ProjectInput } from './projectService'

export const adminButton = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-control border border-border bg-cream px-3.5 py-2 text-sm font-semibold text-forest motion-safe:transition-colors hover:border-forest/50 hover:bg-sage active:bg-border disabled:cursor-not-allowed disabled:opacity-50'
export const adminInput = 'mt-1.5 block min-h-11 w-full min-w-0 rounded-control border border-border bg-paper px-3 py-2 text-base font-normal text-ink focus:border-forest'
const label = 'min-w-0 text-sm font-semibold'

const newCategory = 'new'
const emptyProject: ProjectInput = {
  title: '', category: '', description: '', technologies: [], imageUrl: null, imagePath: null, imageAlt: '',
  repositoryUrl: null, liveUrl: null, isFeatured: false, isPublished: false, displayOrder: 1,
}

export function ProjectEditor({ project, categories, nextOrder, onClose }: {
  project: Project | null
  categories: string[]
  nextOrder: number
  onClose: (message?: string) => void
}) {
  const [draft, setDraft] = useState<ProjectInput>(project ?? { ...emptyProject, displayOrder: nextOrder })
  const [version] = useState(project?.updatedAt)
  const initialCategory = project ? categories.indexOf(project.category) : -1
  const [categoryChoice, setCategoryChoice] = useState(initialCategory >= 0 ? String(initialCategory) : categories.length ? '' : newCategory)
  const [orderText, setOrderText] = useState(String(draft.displayOrder))
  const [tag, setTag] = useState('')
  const [tagMessage, setTagMessage] = useState('')
  const [error, setError] = useState('')
  const [uploadError, setUploadError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [dragging, setDragging] = useState(false)
  const title = useRef<HTMLInputElement>(null)
  const files = useRef<HTMLInputElement>(null)
  const ownedImage = useRef<string | null>(null)
  const uploadVersion = useRef(0)

  useEffect(() => {
    title.current?.focus()
    return () => {
      uploadVersion.current += 1
      deleteProjectImage(ownedImage.current)
      ownedImage.current = null
    }
  }, [])

  function change<K extends keyof ProjectInput>(key: K, value: ProjectInput[K]) {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  function addTag() {
    const value = tag.trim()
    if (!value) return
    if (draft.technologies.some((technology) => technology.toLowerCase() === value.toLowerCase())) {
      setTagMessage('This technology is already listed.')
      return
    }
    change('technologies', [...draft.technologies, value])
    setTag('')
    setTagMessage('')
  }

  async function chooseImage(file?: File) {
    if (!file || saving) return
    const request = ++uploadVersion.current
    setUploadError('')
    setUploading(true)
    try {
      const uploaded = await uploadProjectImage(file)
      if (request !== uploadVersion.current) {
        deleteProjectImage(uploaded.imageUrl)
        return
      }
      deleteProjectImage(ownedImage.current)
      ownedImage.current = uploaded.imageUrl
      setDraft((current) => ({ ...current, ...uploaded }))
    } catch (problem) {
      if (request === uploadVersion.current) setUploadError(problem instanceof Error ? problem.message : 'Image could not be added.')
    } finally {
      if (request === uploadVersion.current) setUploading(false)
    }
  }

  function removeImage() {
    uploadVersion.current += 1
    deleteProjectImage(ownedImage.current)
    ownedImage.current = null
    setUploading(false)
    setUploadError('')
    setDraft((current) => ({ ...current, imageUrl: null, imagePath: null, imageAlt: '' }))
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (uploading || saving) return
    setSaving(true)
    setError('')
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null
    const isPublished = submitter?.value === 'draft' ? false : draft.isPublished
    const displayOrder = Number(orderText)
    const technologies = [...draft.technologies]
    if (tag.trim() && !technologies.some((item) => item.toLowerCase() === tag.trim().toLowerCase())) technologies.push(tag.trim())

    try {
      let repositoryUrl: string | null
      let liveUrl: string | null
      try { repositoryUrl = normalizeProjectUrl(draft.repositoryUrl) } catch { throw new Error('Enter a valid HTTP or HTTPS GitHub repository URL.') }
      try { liveUrl = normalizeProjectUrl(draft.liveUrl) } catch { throw new Error('Enter a valid HTTP or HTTPS live project URL.') }
      const values = { ...draft, isPublished, displayOrder, technologies, repositoryUrl, liveUrl }
      if (project) await updateProject(project.id, values, version)
      else await createProject(values)
      ownedImage.current = null
      onClose(isPublished ? 'Published project saved.' : 'Draft saved.')
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'The project could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  return <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
    <form onSubmit={save} aria-busy={saving} className="rounded-card border border-border bg-cream p-5 shadow-card sm:p-6">
      <fieldset disabled={saving} className="grid min-w-0 gap-5">
      <h2 className="font-serif text-2xl font-bold">{project ? 'Edit Project' : 'Add New Project'}</h2>
      <label className={label}>Project Name
        <input ref={title} className={adminInput} required maxLength={projectLimits.title} value={draft.title} onChange={(event) => change('title', event.target.value)} />
      </label>
      <label className={label}>Project Category
        <select className={adminInput} required value={categoryChoice} onChange={(event) => {
          const option = event.target.value
          setCategoryChoice(option)
          change('category', option === '' || option === newCategory ? '' : categories[Number(option)])
        }}>
          <option value="">Choose a category</option>
          {categories.map((category, index) => <option value={index} key={category}>{category}</option>)}
          <option value={newCategory}>Create a category</option>
        </select>
      </label>
      {categoryChoice === newCategory && <label className={label}>New Category
        <input className={adminInput} required maxLength={projectLimits.category} value={draft.category} onChange={(event) => change('category', event.target.value)} />
      </label>}
      <label className={label}>Project Description
        <textarea className={adminInput + ' min-h-28 resize-y'} required rows={4} maxLength={projectLimits.description}
          value={draft.description} onChange={(event) => change('description', event.target.value)} aria-describedby="project-description-count" />
        <span id="project-description-count" className="mt-1 block text-right text-xs font-normal text-muted">{draft.description.length} / {projectLimits.description}</span>
      </label>
      <div>
        <label className={label} htmlFor="project-tag">Technologies Used</label>
        <div className="mt-1.5 flex items-center gap-2">
          <input id="project-tag" className={adminInput + ' !mt-0'} placeholder="Add a technology" maxLength={projectLimits.technology}
            value={tag} onChange={(event) => { setTag(event.target.value); setTagMessage('') }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) { event.preventDefault(); addTag() }
            }} />
          <button type="button" className={adminButton + ' shrink-0'} onClick={addTag}>Add</button>
        </div>
        <p className="text-sm text-muted" role="status">{tagMessage}</p>
        {!!draft.technologies.length && <ul aria-label="Added technologies" className="mt-2 flex flex-wrap gap-2">
          {draft.technologies.map((technology) => <li key={technology} className="flex max-w-full items-center gap-1 rounded-full bg-sage pr-1 pl-3 text-sm text-forest">
            <span className="min-w-0 break-words">{technology}</span>
            <button type="button" aria-label={'Remove ' + technology} className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-border" onClick={() => change('technologies', draft.technologies.filter((item) => item !== technology))}><X size={15} /></button>
          </li>)}
        </ul>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>GitHub Repository URL
          <input className={adminInput} type="url" value={draft.repositoryUrl ?? ''} onChange={(event) => change('repositoryUrl', event.target.value)} />
        </label>
        <label className={label}>Live Project URL
          <input className={adminInput} type="url" value={draft.liveUrl ?? ''} onChange={(event) => change('liveUrl', event.target.value)} />
        </label>
      </div>
      <fieldset className="min-w-0">
        <legend className={label}>Project Image</legend>
        <div className={'mt-1.5 grid place-items-center gap-3 rounded-card border border-dashed px-4 py-5 text-center ' + (dragging ? 'border-forest bg-sage' : 'border-border bg-paper/70')}
          aria-busy={uploading} onDragOver={(event) => { event.preventDefault(); setDragging(true) }}
          onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false) }}
          onDrop={(event) => {
            event.preventDefault()
            setDragging(false)
            if (event.dataTransfer.files.length !== 1) {
              setUploadError('Drop one image at a time.')
              return
            }
            void chooseImage(event.dataTransfer.files[0])
          }}>
          {draft.imageUrl ? <img src={draft.imageUrl} alt="" className="aspect-video w-full max-w-52 rounded-control border border-border object-cover" />
            : <ImagePlus size={24} className="text-forest" aria-hidden="true" />}
          <p className="text-sm text-muted">Drop a JPG, PNG, or WebP here. Maximum 5 MB.</p>
          <input ref={files} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Browse project image" hidden
            onChange={(event) => { void chooseImage(event.currentTarget.files?.[0]); event.currentTarget.value = '' }} />
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" className={adminButton} onClick={() => files.current?.click()}><Upload size={16} />{draft.imageUrl ? 'Replace image' : 'Browse files'}</button>
            {draft.imageUrl && <button type="button" className={adminButton} onClick={removeImage}>Remove image</button>}
          </div>
          {uploading && <p role="status" className="text-sm text-muted">Checking image…</p>}
        </div>
        {uploadError && <p role="alert" className="mt-2 text-sm text-earth">{uploadError}</p>}
        {draft.imageUrl && <label className={label + ' mt-3 block'}>Image Description
          <input className={adminInput} maxLength={projectLimits.imageAlt} value={draft.imageAlt} onChange={(event) => change('imageAlt', event.target.value)} />
        </label>}
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>Publish Status
          <select className={adminInput} value={draft.isPublished ? 'published' : 'draft'} onChange={(event) => change('isPublished', event.target.value === 'published')}>
            <option value="draft">Draft</option><option value="published">Published</option>
          </select>
        </label>
        <label className={label}>Display Order
          <input className={adminInput} required type="number" min="0" max={maxDisplayOrder} step="1" value={orderText} onChange={(event) => setOrderText(event.target.value)} />
        </label>
      </div>
      <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
        <input type="checkbox" className="size-4 accent-forest" checked={draft.isFeatured} onChange={(event) => change('isFeatured', event.target.checked)} />
        Featured Project
      </label>
      {error && <p role="alert" className="rounded-control bg-peach/35 px-3 py-2 text-sm text-earth">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" value="save" className={primaryButton + ' disabled:opacity-50'} disabled={uploading}>{saving ? 'Saving…' : 'Save Project'}</button>
        <button type="submit" value="draft" className={adminButton} disabled={uploading}>Save as Draft</button>
        <button type="button" className={adminButton} onClick={() => onClose()}>Cancel</button>
      </div>
      </fieldset>
    </form>
    <section className="grid min-w-0 gap-4 lg:sticky lg:top-6" aria-labelledby="project-preview-heading">
      <h2 id="project-preview-heading" className="font-serif text-2xl font-bold">Live Card Preview</h2>
      <div className="project-preview-card"><ProjectCard project={draft} /></div>
    </section>
  </div>
}
