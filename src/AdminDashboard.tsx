import { useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { container, EmptyState, primaryButton, SectionHeading } from './components'
import { adminButton, ProjectEditor } from './ProjectEditor'
import { SkillsManagement } from './SkillsManagement'
import { ResumeManagement } from './ResumeManagement'
import { deleteProject, getAllAdminProjects, maxDisplayOrder, moveProject, refreshAdminProjects, updateProject, useAdminProjectState, useProjectList } from './projectService'

export default function AdminDashboard({ connected, onLogout }: { connected: boolean; onLogout: () => Promise<void> }) {
  const [panel, setPanel] = useState<'projects' | 'skills' | 'resume'>('projects')
  const projects = useProjectList(getAllAdminProjects)
  const state = useAdminProjectState()
  const categories = [...new Set(projects.map(({ category }) => category))].sort((a, b) => a.localeCompare(b))
  const nextOrder = Math.min(maxDisplayOrder, projects.reduce((highest, project) => Math.max(highest, project.displayOrder), 0) + 1)
  const [editing, setEditing] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const addButton = useRef<HTMLButtonElement>(null)
  const selected = projects.find(({ id }) => id === editing) ?? null
  const busy = pending || state === 'loading' || state === 'idle'
  const locked = busy || state === 'error'

  async function runCommand(command: () => Promise<void>, message = '') {
    if (pending) return
    setPending(true)
    setError('')
    setNotice('')
    try {
      await command()
      setNotice(message)
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'The request could not be completed.')
    } finally {
      setPending(false)
    }
  }

  function closeEditor(message = '') {
    setEditing(null)
    setNotice(message)
    requestAnimationFrame(() => addButton.current?.focus())
  }

  return <main className={container + ' py-9 sm:py-12'}>
    <div className="flex flex-wrap items-start justify-between gap-4">
      <SectionHeading title={panel === 'projects' ? 'Project Management' : panel === 'skills' ? 'Skills Management' : 'Résumé Management'} page />
      <div className="flex flex-wrap gap-2">
        <Link to={panel === 'projects' ? '/projects' : panel === 'skills' ? '/skills' : '/'} className={adminButton}>
          {panel === 'projects' ? 'View Projects' : panel === 'skills' ? 'View Skills' : 'View Home'}
        </Link>
        <button type="button" className={adminButton} disabled={pending || Boolean(editing)} onClick={() => { void runCommand(onLogout) }}>Logout</button>
      </div>
    </div>
    <p className="my-6 rounded-control border border-border bg-sage/55 px-4 py-3 text-sm leading-relaxed text-forest">
      {connected ? 'Connected to Supabase. Saved changes persist across sessions.'
        : 'Local development preview. Changes apply in this tab and reset when you refresh.'}
    </p>
    <div role="group" aria-label="Manage content" className="mb-6 flex flex-wrap gap-2">
      <button type="button" className={adminButton + ' aria-pressed:bg-sage'} aria-pressed={panel === 'projects'} onClick={() => setPanel('projects')}>Projects</button>
      <button type="button" className={adminButton + ' aria-pressed:bg-sage'} aria-pressed={panel === 'skills'} onClick={() => setPanel('skills')}>Skills</button>
      <button type="button" className={adminButton + ' aria-pressed:bg-sage'} aria-pressed={panel === 'resume'} onClick={() => setPanel('resume')}>Résumé</button>
    </div>
    {panel === 'resume' ? <ResumeManagement connected={connected} /> : panel === 'skills' ? <SkillsManagement /> : editing ? <ProjectEditor key={editing} project={selected} categories={categories} nextOrder={nextOrder} onClose={closeEditor} /> : <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-2xl font-semibold">Projects</h2>
        <button type="button" ref={addButton} className={primaryButton + ' disabled:opacity-50'} disabled={locked} onClick={() => { setNotice(''); setEditing('new') }}><Plus size={17} />Add New Project</button>
      </div>
      <p role="status" className={notice ? 'mb-4 text-sm font-medium text-forest' : 'sr-only'}>{notice}</p>
      {error && <p role="alert" className="mb-4 text-sm font-medium text-earth">{error}</p>}
      {state === 'error' && <div className="mb-4">
        <p role="alert" className="text-sm text-earth">Could not load projects from Supabase.</p>
        <button type="button" className="text-link min-h-11 text-sm font-semibold" onClick={() => { void refreshAdminProjects() }}>Retry</button>
      </div>}
      {projects.length ? <ol className="grid gap-3">
        {projects.map((project, index) => <li key={project.id} className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-border bg-cream p-4 shadow-card sm:p-5">
          <div className="min-w-0">
            <h3 className="font-serif text-xl font-bold break-words">{project.title}</h3>
            <p className="mt-1 text-sm break-words text-muted">{project.category} · {project.isPublished ? 'Published' : 'Draft'} · Order {project.displayOrder}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={adminButton} aria-label={'Move ' + project.title + ' up'} disabled={locked || index === 0} onClick={() => { void runCommand(() => moveProject(project.id, -1)) }}><ArrowUp size={16} /></button>
            <button type="button" className={adminButton} aria-label={'Move ' + project.title + ' down'} disabled={locked || index === projects.length - 1} onClick={() => { void runCommand(() => moveProject(project.id, 1)) }}><ArrowDown size={16} /></button>
            <button type="button" className={adminButton + ' aria-pressed:border-forest/50 aria-pressed:bg-sage'} aria-pressed={project.isFeatured}
              disabled={locked} onClick={() => { void runCommand(() => updateProject(project.id, { isFeatured: !project.isFeatured })) }}>Featured</button>
            <button type="button" className={adminButton} disabled={locked} onClick={() => { void runCommand(() => updateProject(project.id, { isPublished: !project.isPublished })) }}>{project.isPublished ? 'Unpublish' : 'Publish'}</button>
            <button type="button" className={adminButton} disabled={locked} onClick={() => { setNotice(''); setEditing(project.id) }}>Edit</button>
            <button type="button" className={adminButton + ' !text-earth'} disabled={locked} onClick={() => {
              if (window.confirm('Delete ‘' + project.title + '’?')) {
                void runCommand(() => deleteProject(project.id), 'Project deleted.').then(() => addButton.current?.focus())
              }
            }}>Delete</button>
          </div>
        </li>)}
      </ol> : state === 'ready'
        ? <div className="rounded-card border border-border bg-cream p-6"><EmptyState>No projects yet. Add a project to start building your showcase.</EmptyState></div>
        : busy && <p role="status" className="text-sm text-muted">Loading projects…</p>}
    </>}
  </main>
}
