import { Code2 } from 'lucide-react'
import { EmptyState } from './components'
import { refreshSkills, useSkills } from './skillService'
import type { SkillRow } from './supabase'

export const skillIcons: Record<string, { label: string; color?: string; path?: string }> = {
  fastapi: { label: 'FastAPI', color: '#008b7d' },
  nodedotjs: { label: 'Node.js', color: '#41883e' },
  express: { label: 'Express.js' },
  python: { label: 'Python', color: '#3776ab' },
  pydantic: { label: 'Pydantic', color: '#d3244f' },
  react: { label: 'React', color: '#087ea4' },
  tailwindcss: { label: 'Tailwind CSS', color: '#087992' },
  langchain: { label: 'LangChain', color: '#1c3c3c' },
  llamaindex: { label: 'LlamaIndex' },
  googlegemini: { label: 'Gemini API', color: '#5573dd' },
  postgresql: { label: 'PostgreSQL', color: '#336791' },
  sqlalchemy: { label: 'SQLAlchemy', color: '#b42923' },
  chromadb: { label: 'ChromaDB', path: '/brands/skills/chromadb.png' },
  playwright: { label: 'Playwright' },
  postman: { label: 'Postman', color: '#df511d' },
  git: { label: 'Git', color: '#e14c30' },
  github: { label: 'GitHub', path: '/brands/github.svg' },
  docker: { label: 'Docker', color: '#1d63ed' },
}

export function SkillIcon({ icon }: { icon: string | null }) {
  const brand = icon && Object.hasOwn(skillIcons, icon) ? skillIcons[icon] : undefined
  if (!brand) return <Code2 aria-hidden="true" className="size-[21px] shrink-0 text-forest" />
  const path = brand.path ?? '/brands/skills/' + icon + '.svg'
  if (brand.color) {
    return <span aria-hidden="true" className="size-[21px] shrink-0"
      style={{ backgroundColor: brand.color, mask: 'url(' + path + ') center / contain no-repeat' }} />
  }
  return <img src={path} alt="" width={21} height={21} className="size-[21px] shrink-0 object-contain" />
}

export function SkillTiles({ skills }: { skills: SkillRow[] }) {
  return <ul className="flex flex-wrap gap-2.5 sm:gap-3">
    {skills.map((skill) => <li key={skill.id} className="flex min-h-[50px] min-w-0 max-w-full items-center gap-2.5 rounded-lg border border-border bg-cream px-3 py-2 text-[14px] leading-tight font-semibold shadow-card sm:text-[15px]">
      <SkillIcon icon={skill.icon} />
      <span className="min-w-0 break-words">{skill.name}</span>
    </li>)}
  </ul>
}

export function SkillsState({ status }: { status: ReturnType<typeof useSkills>['status'] }) {
  if (status === 'loading') return <p role="status" className="text-sm text-muted">Loading skills…</p>
  if (status !== 'error') return null
  return <div className="flex flex-wrap items-center gap-3">
    <p role="alert" className="text-sm text-muted">Could not load skills.</p>
    <button type="button" className="text-link min-h-11 text-sm font-semibold" onClick={() => { void refreshSkills() }}>Retry</button>
  </div>
}

export function SkillsSections() {
  const { sections, status } = useSkills()
  const visible = sections.filter(({ skills }) => skills.length > 0)

  return <>
    <h1 className="sr-only">Skills</h1>
    <SkillsState status={status} />
    {status === 'ready' && !visible.length && <EmptyState>No skills listed yet.</EmptyState>}
    <div className="grid gap-7 sm:gap-8">
      {visible.map((section) => <section key={section.id} aria-labelledby={'skills-' + section.id} className="min-w-0">
        <h2 id={'skills-' + section.id} className="font-serif text-[28px] leading-tight font-semibold tracking-[-0.035em] break-words sm:text-[32px]">{section.name}</h2>
        <span aria-hidden="true" className="mt-2 block h-0.5 w-9 bg-earth" />
        <div className="mt-3.5"><SkillTiles skills={section.skills} /></div>
      </section>)}
    </div>
  </>
}
