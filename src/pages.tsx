import { useEffect, useState } from 'react'
import { ArrowRight, Layers3, Mail, Sprout, Terminal, Workflow } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  ContactForm, EmptyState, ExperienceTimeline, ExternalLinks, Eyebrow,
  ProfileLinks, Resume, SectionHeading, container, primaryButton,
} from './components'
import { about, experience, highlights, homepage, profile } from './content/portfolio'
import { ProjectGrid } from './ProjectCard'
import { getFeaturedProjects, getPublishedProjects, refreshPublicProjects, useProjectList, usePublicProjectState } from './projectService'
import { SkillsSections, SkillsState, SkillTiles } from './Skills'
import { useSkills } from './skillService'

const highlightIcons = [Layers3, Terminal, Workflow, Sprout]

let heroHasEntered = false

function Highlights() {
  return <div className={container + ' relative z-10 -mt-8 sm:-mt-10'}>
    <div aria-hidden={highlights.length ? undefined : true} className="grid grid-cols-2 rounded-card border border-border bg-cream py-1 shadow-card md:grid-cols-4 md:py-3">
      {highlights.length ? highlights.map(({ id, value, label }) => <div key={id} className="highlight-slot min-w-0 px-5 py-4 sm:px-7">
        <p className="font-serif text-[1.8rem] leading-none font-semibold break-words text-forest">{value}</p>
        <p className="mt-2 text-sm break-words text-muted">{label}</p>
      </div>) : highlightIcons.map((Icon, index) => <div key={index} className="highlight-slot flex min-w-0 items-center gap-3 px-3.5 py-3.5 sm:gap-4 sm:px-6">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sage/75 text-forest/65 sm:size-10"><Icon size={18} strokeWidth={1.6} /></span>
        <div className="grid w-full min-w-0 max-w-21 gap-2.5">
          <span className="h-2.5 w-[55%] rounded-full bg-border" />
          <span className="h-1.5 w-full rounded-full bg-border/65" />
        </div>
      </div>)}
    </div>
  </div>
}

export function Home() {
  const featured = useProjectList(getFeaturedProjects)
  const projectState = usePublicProjectState()
  const { sections, status: skillStatus } = useSkills()
  const skillPreview = sections.flatMap(({ skills }) => skills).slice(0, 4)
  // A return to Home keeps the artwork still after the first entrance.
  const [animate] = useState(() => !heroHasEntered)
  useEffect(() => { heroHasEntered = true }, [])

  return <>
    <section className="hero relative isolate overflow-hidden">
      <div className="hill-band" aria-hidden="true"><i /><i /><i /></div>
      <div className={container + ' relative grid grid-cols-1 items-center gap-9 pt-13 pb-20 sm:pt-16 sm:pb-24 md:grid-cols-[1.14fr_1fr] md:gap-10 lg:gap-16 lg:pt-19 lg:pb-27'}>
        <div className="min-w-0">
          <Eyebrow>{homepage.eyebrow}</Eyebrow>
          <h1 className="font-serif text-[clamp(2.625rem,8vw,4.75rem)] leading-[0.99] font-semibold tracking-[-0.055em] break-words">{homepage.name}</h1>
          <p className="mt-4 text-xl font-semibold text-forest">{homepage.role}</p>
          <p className="mt-3 max-w-lg text-base leading-relaxed text-muted lg:text-lg">{homepage.introduction}</p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link to="/projects" className={primaryButton}>View Projects <ArrowRight size={17} /></Link>
            <Resume downloadLabel="Download Resume" />
          </div>
          <ProfileLinks links={homepage.links} />
        </div>
        <div className={'relative isolate mx-auto w-full max-w-[23rem] pr-2 pb-2 ' + (animate ? 'art-enter' : '')}>
          <div aria-hidden="true" className="absolute inset-0 -z-10 translate-x-1 translate-y-1 rounded-card bg-peach" />
          <img src="/art/home-civic-480.jpg" srcSet="/art/home-civic-480.jpg 480w, /art/home-civic-900.jpg 900w"
            sizes="(min-width: 26rem) 360px, calc(100vw - 3rem)" width={900} height={1125} fetchPriority="high"
            className="block h-auto w-full rounded-card border border-border shadow-landscape"
            alt="Two men drop litter beside a bin while saying, ‘Why is our country so dirty?’ and ‘People have no civic sense!’" />
        </div>
      </div>
    </section>
    <Highlights />
    <section className={container + ' pt-13 pb-12 lg:pt-15'} aria-labelledby="selected-work">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <h2 id="selected-work" className="mb-2 font-serif text-[clamp(2rem,4.2vw,2.7rem)] leading-[1.08] font-semibold tracking-[-0.045em]">Selected Work</h2>
          {!featured.length && projectState === 'ready' && <EmptyState>Featured projects will appear here.</EmptyState>}
        </div>
        <Link to="/projects" className="text-link inline-flex min-h-11 items-center gap-2 text-sm font-semibold">View All Projects <ArrowRight size={16} /></Link>
      </div>
      <ProjectStatus state={projectState} />
      <ProjectGrid items={featured} placeholders={!featured.length} />
    </section>
    <section className="border-t border-border/75 bg-sage/25">
      <div className={container + ' py-11 lg:py-14'}>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div className="grid gap-2">
            <SectionHeading title="Technical Expertise" />
            {skillStatus === 'ready' && !skillPreview.length && <EmptyState>No skills listed yet.</EmptyState>}
          </div>
          <Link to="/skills" className="text-link inline-flex min-h-11 items-center gap-2 text-sm font-semibold">View All Skills <ArrowRight size={16} /></Link>
        </div>
        <SkillsState status={skillStatus} />
        {!!skillPreview.length && <SkillTiles skills={skillPreview} />}
      </div>
    </section>
  </>
}

const pageContainer = container + ' pt-12 pb-16 sm:pt-16 sm:pb-20'

export function About() {
  return <div className={pageContainer + ' grid items-start gap-10 md:grid-cols-[1.1fr_1fr] lg:gap-14'}>
    <div className="min-w-0">
      <SectionHeading title="Who I Am" label="About" page />
      <p className="mt-5 max-w-prose text-lg leading-relaxed text-muted">{about.summary}</p>
      <section className="mt-8" aria-labelledby="education-heading">
        <h2 id="education-heading" className="mb-4 font-serif text-3xl font-semibold tracking-tight">Education</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {about.education.map(({ id, institution, result, featured }) => <li key={id}
            className={'flex min-w-0 flex-col gap-2 rounded-card border border-border bg-cream p-5 shadow-card ' + (featured ? 'sm:col-span-2 sm:p-6' : '')}>
            <h3 className={'font-semibold text-muted ' + (featured ? 'text-base' : 'text-sm')}>{institution}</h3>
            <p className={'font-serif leading-none font-semibold tracking-tight text-forest ' + (featured ? 'text-[clamp(2.5rem,5vw,3.25rem)]' : 'text-3xl')}>{result}</p>
          </li>)}
        </ul>
      </section>
    </div>
    <div className="relative isolate mx-auto w-full max-w-[33rem] pr-2 pb-2 md:mt-5">
      <div aria-hidden="true" className="absolute inset-0 -z-10 translate-x-1 translate-y-1 rounded-card bg-peach" />
      <img className="block h-auto w-full rounded-card border border-border shadow-card"
        src="/art/about-banyan-640.jpg" srcSet="/art/about-banyan-640.jpg 640w, /art/about-banyan-1088.jpg 1088w"
        sizes="(min-width: 75rem) 520px, (min-width: 48rem) 42vw, (min-width: 37rem) 520px, calc(100vw - 3rem)"
        width={1088} height={816} alt="" />
    </div>
  </div>
}

export function ExperiencePage() {
  return <div className={pageContainer}>
    <div className="mb-8 grid gap-3">
      <SectionHeading title="Professional Journey" label="Experience" page />
      {!experience.length && <EmptyState>Experience entries will appear here.</EmptyState>}
    </div>
    <ExperienceTimeline />
  </div>
}

export function Projects() {
  const projects = useProjectList(getPublishedProjects)
  const projectState = usePublicProjectState()
  const categories = [...new Set(projects.map(({ category }) => category))]
  const [category, setCategory] = useState<string | null>(null)
  const items = category === null ? projects : projects.filter((project) => project.category === category)

  return <div className={pageContainer + ' !max-w-[1200px]'}>
    <SectionHeading title="My Projects" label="Projects" page />
    <div role="group" aria-label="Filter projects" className="mt-6 mb-6 flex flex-wrap gap-2">
      {[null, ...categories].map((option) => <button key={option === null ? 'all' : 'category:' + option} type="button" aria-pressed={category === option}
        onClick={() => setCategory(option)}
        className={'min-h-11 max-w-full rounded-full border px-5 py-2 text-sm font-semibold break-words motion-safe:transition-colors motion-safe:duration-200 ' + (category === option ? 'border-forest bg-forest text-white hover:bg-forest-dark' : 'border-border bg-cream text-muted hover:bg-sage/50 active:bg-border')}>
        {option ?? 'All'}
      </button>)}
    </div>
    <div aria-live="polite" className="sr-only">{items.length} {items.length === 1 ? 'project' : 'projects'}</div>
    {!projects.length && projectState === 'ready' && <div className="mb-5"><EmptyState>Projects will appear here as they’re added.</EmptyState></div>}
    <ProjectStatus state={projectState} />
    {items.length || !projects.length ? <ProjectGrid key={category ?? ''} items={items} placeholders={!projects.length} /> : <div className="rounded-card border border-border bg-cream p-6">
      <EmptyState>No projects match this category.</EmptyState>
      <button type="button" className="text-link mt-2 min-h-11 font-semibold" onClick={() => setCategory(null)}>Show all projects</button>
    </div>}
  </div>
}

function ProjectStatus({ state }: { state: ReturnType<typeof usePublicProjectState> }) {
  if (state === 'idle' || state === 'loading') return <p role="status" className="sr-only">Loading projects…</p>
  if (state !== 'error') return null
  return <div className="mb-4 flex flex-wrap items-center gap-3">
    <p role="status" className="text-sm text-muted">Could not load projects.</p>
    <button type="button" className="text-link min-h-11 text-sm font-semibold" onClick={() => { void refreshPublicProjects() }}>Retry</button>
  </div>
}

export function Skills() {
  return <div className={container + ' py-8 sm:py-10'}>
    <SkillsSections />
  </div>
}

export function Contact() {
  return <div className={pageContainer + ' grid items-start gap-8 md:grid-cols-[0.9fr_1.1fr] md:gap-14'}>
    <section>
      <SectionHeading title="Let’s Connect" label="Contact" page />
      <div className="mt-7 rounded-card border border-border bg-cream p-5 shadow-card sm:p-6">
        <h2 className="flex items-center gap-3 font-serif text-xl font-semibold"><Mail size={20} className="text-forest" aria-hidden="true" />Contact details</h2>
        {profile.contact?.length ? <ExternalLinks links={profile.contact} className="mt-2" />
          : <div className="mt-3"><EmptyState>Contact details will appear here.</EmptyState></div>}
      </div>
    </section>
    <ContactForm />
  </div>
}

export function NotFound() {
  return <div className={pageContainer}>
    <SectionHeading title="Page not found" page />
    <div className="mt-6"><Link to="/" className={primaryButton}>Back to Home <ArrowRight size={16} /></Link></div>
  </div>
}
