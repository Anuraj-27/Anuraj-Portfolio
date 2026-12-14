import { useEffect, useSyncExternalStore } from 'react'
import { isLocalProjectPreview, maxDisplayOrder } from './projectService'
import { supabase, type SkillInput, type SkillRow, type SkillSectionInput, type SkillSectionRow } from './supabase'

export const skillNameLimit = 100
export type SkillSection = SkillSectionRow & { skills: SkillRow[] }

type SkillState = {
  status: 'loading' | 'ready' | 'error'
  sections: SkillSection[]
}

let state: SkillState = { status: supabase ? 'loading' : 'ready', sections: [] }
let requestId = 0
const listeners = new Set<() => void>()

function publish(next: SkillState) {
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

export function useSkills() {
  useEffect(() => { void refreshSkills() }, [])
  return useSyncExternalStore(subscribe, getSnapshot)
}

function byDisplayOrder(a: SkillSectionRow, b: SkillSectionRow) {
  return a.display_order - b.display_order || a.id.localeCompare(b.id)
}

function setSections(sections: SkillSection[]) {
  publish({ status: 'ready', sections: sections.map((section) => ({
    ...section, skills: [...section.skills].sort(byDisplayOrder),
  })).sort(byDisplayOrder) })
}

export async function refreshSkills() {
  if (!supabase) return
  const request = ++requestId
  if (state.status === 'error') publish({ ...state, status: 'loading' })
  try {
    const { data, error } = await supabase.from('skill_sections').select('id, name, display_order, skills(id, section_id, name, icon, display_order)')
    if (error) throw error
    if (request === requestId) setSections(data)
  } catch {
    if (request === requestId) publish({ ...state, status: 'error' })
  }
}

function requireEditing() {
  if (!supabase && !isLocalProjectPreview()) throw new Error('Skills management is unavailable.')
}

function validate(input: SkillSectionInput) {
  const name = input.name.trim().replace(/\s+/g, ' ')
  if (!name || name.length > skillNameLimit) throw new Error('Enter a name from 1 to 100 characters.')
  if (!Number.isInteger(input.display_order) || input.display_order < 0 || input.display_order > maxDisplayOrder) {
    throw new Error('Enter a non-negative whole number for display order.')
  }
  return { name, display_order: input.display_order }
}

function checkWrite(result: { data: unknown; error: { code: string } | null }, action: string) {
  if (result.error?.code === '23505') throw new Error('A skill with this name already exists in this section.')
  if (result.error?.code === '23503') throw new Error('The selected section no longer exists.')
  if (result.error) throw new Error('Could not ' + action + '. Try again.')
  if (!result.data) throw new Error('The record is no longer available or your account cannot change it.')
}

export async function saveSkillSection(input: SkillSectionInput, id?: string) {
  requireEditing()
  const values = validate(input)
  if (supabase) {
    const query = id
      ? supabase.from('skill_sections').update(values).eq('id', id)
      : supabase.from('skill_sections').insert(values)
    checkWrite(await query.select('id').maybeSingle(), 'save the section')
    await refreshSkills()
  } else {
    const section = state.sections.find((item) => item.id === id)
    if (id && !section) throw new Error('This section no longer exists.')
    setSections(section ? state.sections.map((item) => item.id === id ? { ...item, ...values } : item)
      : [...state.sections, { ...values, id: crypto.randomUUID(), skills: [] }])
  }
}

function normalizedName(name: string) {
  return name.replace(/\s+/g, '').toLowerCase()
}

export async function saveSkill(input: SkillInput, id?: string) {
  requireEditing()
  const values = { ...input, ...validate(input) }
  const section = state.sections.find((item) => item.id === input.section_id)
  if (!section) throw new Error('Choose an existing section.')
  if (section.skills.some((skill) => skill.id !== id && normalizedName(skill.name) === normalizedName(values.name))) {
    throw new Error('A skill with this name already exists in this section.')
  }
  if (supabase) {
    const query = id ? supabase.from('skills').update(values).eq('id', id) : supabase.from('skills').insert(values)
    checkWrite(await query.select('id').maybeSingle(), 'save the skill')
    await refreshSkills()
  } else {
    if (id && !state.sections.some((item) => item.skills.some((skill) => skill.id === id))) throw new Error('This skill no longer exists.')
    const skill = { ...values, id: id ?? crypto.randomUUID() }
    setSections(state.sections.map((item) => {
      const siblings = item.skills.filter((existing) => existing.id !== id)
      return { ...item, skills: item.id === skill.section_id ? [...siblings, skill] : siblings }
    }))
  }
}

export async function deleteSkill(id: string) {
  requireEditing()
  if (supabase) {
    checkWrite(await supabase.from('skills').delete().eq('id', id).select('id').maybeSingle(), 'delete the skill')
    await refreshSkills()
  } else {
    setSections(state.sections.map((section) => ({ ...section, skills: section.skills.filter((skill) => skill.id !== id) })))
  }
}

export async function deleteSkillSection(id: string, skillCount: number) {
  requireEditing()
  if (supabase) {
    const { error } = await supabase.rpc('delete_skill_section', { target_section_id: id, expected_skill_count: skillCount })
    await refreshSkills()
    if (error?.code === 'P0001') throw new Error('The number of skills changed. Review the section and confirm again.')
    if (error?.code === 'P0002') throw new Error('This section no longer exists.')
    if (error) throw new Error('Could not delete the section. Try again.')
  } else {
    setSections(state.sections.filter((section) => section.id !== id))
  }
}
