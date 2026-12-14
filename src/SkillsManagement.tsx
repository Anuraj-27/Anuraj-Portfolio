import { useRef, useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { EmptyState, primaryButton } from './components'
import { adminButton, adminInput } from './ProjectEditor'
import { maxDisplayOrder } from './projectService'
import { deleteSkill, deleteSkillSection, saveSkill, saveSkillSection, skillNameLimit, useSkills, type SkillSection } from './skillService'
import { SkillIcon, skillIcons, SkillsState } from './Skills'
import type { SkillRow } from './supabase'

type EditorFields = { id?: string; name: string; order: string }
type Editor = (EditorFields & { kind: 'section' }) |
  (EditorFields & { kind: 'skill'; sectionId: string; icon: string })

function nextOrder(items: { display_order: number }[]) {
  return String(Math.min(maxDisplayOrder, items.reduce((highest, item) => Math.max(highest, item.display_order), 0) + 1))
}

function openSkill(section: SkillSection, skill?: SkillRow): Editor {
  return {
    kind: 'skill', id: skill?.id, name: skill?.name ?? '', order: skill ? String(skill.display_order) : nextOrder(section.skills),
    sectionId: section.id, icon: skill?.icon ?? '',
  }
}

export function SkillsManagement() {
  const { sections, status } = useSkills()
  const [editor, setEditor] = useState<Editor | null>(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const addSection = useRef<HTMLButtonElement>(null)
  const previousFocus = useRef<HTMLElement | null>(null)

  function edit(value: Editor, trigger: HTMLElement) {
    previousFocus.current = trigger
    setNotice('')
    setError('')
    setEditor(value)
  }

  function restoreFocus() {
    requestAnimationFrame(() => {
      if (previousFocus.current?.isConnected) previousFocus.current.focus()
      else addSection.current?.focus()
    })
  }

  function closeEditor() {
    setEditor(null)
    setError('')
    restoreFocus()
  }

  async function write(command: () => Promise<void>, message: string, after?: () => void) {
    if (busy) return
    setBusy(true)
    setNotice('')
    setError('')
    try {
      await command()
      setNotice(message)
      after?.()
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'The change could not be saved.')
    } finally {
      setBusy(false)
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editor) return
    const values = { name: editor.name, display_order: editor.order.trim() === '' ? NaN : Number(editor.order) }
    if (editor.kind === 'section') {
      void write(() => saveSkillSection(values, editor.id), 'Section saved.', closeEditor)
    } else {
      const input = { ...values, section_id: editor.sectionId, icon: editor.icon || null }
      void write(() => saveSkill(input, editor.id), 'Skill saved.', closeEditor)
    }
  }

  const disabled = status !== 'ready' || busy
  const label = 'min-w-0 text-sm font-semibold'
  const dangerButton = adminButton + ' !text-earth'

  return <section aria-labelledby="skills-manager" className="grid gap-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 id="skills-manager" className="font-serif text-2xl font-semibold">Skill Sections</h2>
      <button type="button" ref={addSection} disabled={disabled || Boolean(editor)}
        className={primaryButton + ' disabled:opacity-50'}
        onClick={(event) => edit({ kind: 'section', name: '', order: nextOrder(sections) }, event.currentTarget)}>
        <Plus size={17} />Add Section
      </button>
    </div>
    <SkillsState status={status} />
    <p role="status" className={notice ? 'text-sm font-semibold text-forest' : 'sr-only'}>{notice}</p>
    {editor ? <form className="rounded-card border border-border bg-cream p-5 shadow-card sm:p-6" onSubmit={submit} aria-busy={busy} aria-describedby={error ? 'skills-error' : undefined}>
      <fieldset disabled={busy} className="grid min-w-0 gap-4">
        <legend className="mb-4 font-serif text-2xl font-semibold">{(editor.id ? 'Edit ' : 'Add ') + (editor.kind === 'section' ? 'Section' : 'Skill')}</legend>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <label className={label}>{editor.kind === 'section' ? 'Section Name' : 'Skill Name'}
            <input className={adminInput} autoFocus required maxLength={skillNameLimit} value={editor.name}
              onChange={(event) => setEditor({ ...editor, name: event.target.value })} />
          </label>
          <label className={label}>Display Order
            <input className={adminInput} type="number" min="0" max={maxDisplayOrder} step="1" required value={editor.order}
              onChange={(event) => setEditor({ ...editor, order: event.target.value })} />
          </label>
        </div>
        {editor.kind === 'skill' && <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}>Section
            <select className={adminInput} required value={editor.sectionId} onChange={(event) => setEditor({ ...editor, sectionId: event.target.value })}>
              <option value="">Choose a section</option>
              {sections.map((section) => <option key={section.id} value={section.id}>{section.name}</option>)}
            </select>
          </label>
          <label className={label}>Icon
            <span className="flex items-center gap-3">
              <select className={adminInput} value={editor.icon} onChange={(event) => setEditor({ ...editor, icon: event.target.value })}>
                <option value="">Generic icon</option>
                {Object.entries(skillIcons).map(([id, icon]) => <option key={id} value={id}>{icon.label}</option>)}
              </select>
              <SkillIcon icon={editor.icon || null} />
            </span>
          </label>
        </div>}
        {error && <p id="skills-error" role="alert" className="text-sm leading-relaxed text-earth">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="submit" className={primaryButton}>{busy ? 'Saving…' : editor.kind === 'section' ? 'Save Section' : 'Save Skill'}</button>
          <button type="button" className={adminButton} onClick={closeEditor}>Cancel</button>
        </div>
      </fieldset>
    </form> : error && <p role="alert" className="text-sm text-earth">{error}</p>}
    {status === 'ready' && !sections.length && <div className="rounded-card border border-border bg-cream p-6"><EmptyState>No skill sections yet.</EmptyState></div>}
    <div className="grid gap-4">
      {sections.map((section) => {
        const count = section.skills.length
        const locked = disabled || Boolean(editor)
        return <section key={section.id} aria-labelledby={'admin-section-' + section.id} className="rounded-card border border-border bg-cream p-4 shadow-card sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 id={'admin-section-' + section.id} className="font-serif text-xl font-semibold break-words">{section.name}</h3>
              <p className="mt-1 text-sm text-muted">{count} {count === 1 ? 'skill' : 'skills'} · Order {section.display_order}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={adminButton} disabled={locked}
                onClick={(event) => edit(openSkill(section), event.currentTarget)}><Plus size={16} />Add Skill</button>
              <button type="button" className={adminButton} disabled={locked}
                onClick={(event) => edit({ kind: 'section', id: section.id, name: section.name, order: String(section.display_order) }, event.currentTarget)}>Edit Section</button>
              <button type="button" className={dangerButton} disabled={locked} onClick={() => {
                const warning = count ? ' This will also remove ' + count + (count === 1 ? ' skill.' : ' skills.') : ''
                if (window.confirm('Delete ‘' + section.name + '’?' + warning)) {
                  previousFocus.current = null
                  void write(() => deleteSkillSection(section.id, count), 'Section deleted.', restoreFocus)
                }
              }}>Delete Section</button>
            </div>
          </div>
          {count ? <ul className="mt-3 divide-y divide-border border-t border-border">
            {section.skills.map((skill) => <li key={skill.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <SkillIcon icon={skill.icon} />
                <div className="min-w-0">
                  <p className="text-sm font-semibold break-words">{skill.name}</p>
                  <p className="text-xs text-muted">Order {skill.display_order}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={adminButton} disabled={locked} aria-label={'Edit ' + skill.name}
                  onClick={(event) => edit(openSkill(section, skill), event.currentTarget)}>Edit</button>
                <button type="button" className={dangerButton} disabled={locked} aria-label={'Delete ' + skill.name} onClick={() => {
                  if (window.confirm('Delete ‘' + skill.name + '’?')) {
                    previousFocus.current = null
                    void write(() => deleteSkill(skill.id), 'Skill deleted.', restoreFocus)
                  }
                }}>Delete</button>
              </div>
            </li>)}
          </ul> : <p className="mt-4 text-sm text-muted">No skills in this section.</p>}
        </section>
      })}
    </div>
  </section>
}
