import { createClient } from '@supabase/supabase-js'
import { readSupabaseConfig } from './supabaseConfig'

export type ProjectRow = {
  id: string
  title: string
  slug: string
  category: string
  description: string
  technologies: string[]
  image_url: string | null
  image_path: string | null
  image_alt: string
  repository_url: string | null
  live_url: string | null
  is_featured: boolean
  is_published: boolean
  display_order: number
  created_at: string
  updated_at: string
}

export type ProjectRowInput = Omit<ProjectRow, 'created_at' | 'updated_at'>

export type SkillSectionRow = { id: string; name: string; display_order: number }
export type SkillRow = SkillSectionRow & { section_id: string; icon: string | null }
export type SkillSectionInput = Omit<SkillSectionRow, 'id'>
export type SkillInput = Omit<SkillRow, 'id'>
export type ResumeRow = { id: number; file_path: string | null; updated_at: string | null }

type Database = {
  public: {
    Tables: {
      projects: {
        Row: ProjectRow
        Insert: ProjectRowInput
        Update: Partial<ProjectRowInput>
        Relationships: []
      }
      skill_sections: {
        Row: SkillSectionRow
        Insert: SkillSectionInput
        Update: Partial<SkillSectionInput>
        Relationships: []
      }
      skills: {
        Row: SkillRow
        Insert: SkillInput
        Update: Partial<SkillInput>
        Relationships: [{
          foreignKeyName: 'skills_section_id_fkey'
          columns: ['section_id']
          isOneToOne: false
          referencedRelation: 'skill_sections'
          referencedColumns: ['id']
        }]
      }
      resume_settings: {
        Row: ResumeRow
        Insert: never
        Update: Pick<ResumeRow, 'file_path'>
        Relationships: []
      }
    }
    Views: Record<never, never>
    Functions: {
      is_portfolio_admin: { Args: Record<never, never>; Returns: boolean }
      move_portfolio_project: { Args: { project_id: string; direction: number }; Returns: undefined }
      delete_skill_section: { Args: { target_section_id: string; expected_skill_count: number }; Returns: undefined }
    }
    Enums: Record<never, never>
    CompositeTypes: Record<never, never>
  }
}

const config = readSupabaseConfig(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY)
export const supabase = config
  ? createClient<Database>(config.projectUrl, config.publishableKey, { auth: { detectSessionInUrl: false } })
  : null

