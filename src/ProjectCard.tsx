import { useEffect, useId, useRef, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { PlaceholderBars } from './components'
import { safeProjectUrl, type ProjectInput } from './projectService'

const coverKinds = ['window', 'orbit', 'stacks'] as const
type CardProject = Pick<ProjectInput, 'title' | 'category' | 'description' | 'technologies' | 'imageUrl' | 'imageAlt' | 'repositoryUrl' | 'liveUrl'>

function ProjectDescription({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false)
  const [canExpand, setCanExpand] = useState(false)
  const paragraph = useRef<HTMLParagraphElement>(null)
  const id = useId()

  useEffect(() => {
    const element = paragraph.current
    if (!element || expanded) return
    const measure = () => setCanExpand(element.scrollHeight > element.clientHeight + 1)
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    measure()
    return () => observer.disconnect()
  }, [text, expanded])

  return <div>
    <p ref={paragraph} id={id} className={'text-base leading-relaxed break-words text-muted ' + (expanded ? '' : 'line-clamp-3')}>{text}</p>
    {(canExpand || expanded) && <button type="button" aria-expanded={expanded} aria-controls={id}
      className="text-link mt-1 min-h-9 text-sm font-semibold" onClick={() => setExpanded(!expanded)}>
      {expanded ? 'Read less' : 'Read more'}
    </button>}
  </div>
}

export function ProjectCard({ project, index = 0, animate = false }: { project?: CardProject; index?: number; animate?: boolean }) {
  const repository = safeProjectUrl(project?.repositoryUrl ?? null)
  const live = safeProjectUrl(project?.liveUrl ?? null)
  const action = 'text-link inline-flex min-h-11 items-center gap-2 text-sm font-semibold'
  const coverKind = coverKinds[index % coverKinds.length]

  return <article aria-hidden={project ? undefined : true}
    className={'group flex h-full min-w-0 flex-col rounded-card border border-border bg-cream p-4 shadow-card ' +
      (project ? 'motion-safe:transition-[translate,box-shadow,border-color] motion-safe:duration-200 hover:border-forest/40 hover:shadow-md focus-within:border-forest/55 motion-safe:hover:-translate-y-1 ' : '') +
      (animate ? 'project-card-enter' : '')}
    style={animate ? { animationDelay: Math.min(index, 5) * 35 + 'ms' } : undefined}>
    <div className={'relative ' + (project?.category ? 'mb-6' : 'mb-4')}>
      <div className="aspect-video overflow-hidden rounded-xl bg-sage">
        {project?.imageUrl ? <img src={project.imageUrl} alt={project.imageAlt} width={640} height={360} loading="lazy"
          className="size-full object-cover motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:scale-[1.04]" />
          : <div aria-hidden="true" className={'project-cover size-full cover-' + coverKind}><div className="cover-art"><i /><i /><i /></div></div>}
      </div>
      {project?.category && <span className="absolute -bottom-3.5 left-3 max-w-[calc(100%-1.5rem)] truncate rounded-full border border-border bg-cream px-3 py-1 text-xs font-semibold text-earth shadow-card">{project.category}</span>}
    </div>
    {project ? <>
      <h3 className="mb-2 font-serif text-2xl leading-tight font-bold break-words">{project.title || 'Untitled project'}</h3>
      <ProjectDescription text={project.description} />
      {!!project.technologies.length && <ul aria-label="Technologies" className="mt-3 flex flex-wrap gap-2">
        {project.technologies.map((technology) => <li key={technology} className="max-w-full rounded-md bg-border/45 px-2.5 py-1 text-xs font-semibold break-words text-ink">{technology}</li>)}
      </ul>}
      {(repository || live) && <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-3">
        {repository && <a href={repository} target="_blank" rel="noopener noreferrer" className={action}><img src="/brands/github.svg" alt="" width={16} height={16} />Code</a>}
        {live && <a href={live} target="_blank" rel="noopener noreferrer" className={action}><ArrowUpRight size={16} aria-hidden="true" />Live Demo</a>}
      </div>}
    </> : <div className="py-1">
      <div className="mb-3.5 h-2.5 w-[42%] rounded-full bg-border" />
      <PlaceholderBars className="max-w-[87%]" />
    </div>}
  </article>
}

export function ProjectGrid({ items, placeholders = false }: { items: readonly (CardProject & { id: string })[]; placeholders?: boolean }) {
  return <div className="grid grid-cols-1 gap-6 min-[641px]:grid-cols-2 lg:grid-cols-3">
    {placeholders ? coverKinds.map((kind, index) => <ProjectCard key={kind} index={index} />)
      : items.map((project, index) => <ProjectCard project={project} key={project.id} index={index} animate />)}
  </div>
}
