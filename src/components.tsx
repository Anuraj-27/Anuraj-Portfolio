import { useState, type ReactNode } from 'react'
import { ArrowDownToLine, ArrowUpRight } from 'lucide-react'
import { experience, profile, type ExternalLink, type ProfileLink } from './content/portfolio'
import { downloadResume, useResume } from './resumeService'

export const primaryButton = 'inline-flex min-h-12 items-center justify-center gap-2.5 rounded-control bg-forest px-5 text-sm font-semibold text-white transition-colors hover:bg-forest-dark active:bg-ink'
const secondaryButton = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-control border border-forest px-4 text-sm font-semibold text-forest transition-colors hover:bg-sage active:bg-border'
export const container = 'mx-auto w-full max-w-shell px-5 sm:px-8'

export function Resume({ compact = false, downloadLabel = 'Résumé' }: { compact?: boolean; downloadLabel?: string }) {
  const { current, status } = useResume()
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState('')
  const size = compact ? ' !min-h-10 !px-3.5' : ''

  async function download() {
    setDownloading(true)
    setError('')
    try {
      await downloadResume()
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Could not download the résumé.')
    } finally {
      setDownloading(false)
    }
  }

  if (current?.file_path || status === 'error') return <div className="inline-grid max-w-full gap-1.5">
    <button type="button" className={secondaryButton + size + ' disabled:opacity-60'} disabled={downloading} onClick={download}>
      <ArrowDownToLine size={16} aria-hidden="true" />{downloading ? 'Downloading…' : downloadLabel}
    </button>
    {error && <p role="alert" className="max-w-48 text-sm text-earth">{error}</p>}
  </div>

  return profile.resume ? (
    <a className={secondaryButton + size} href={profile.resume} download><ArrowDownToLine size={16} />{downloadLabel}</a>
  ) : (
    <button className={'inline-flex min-h-12 cursor-not-allowed items-center justify-center gap-2 rounded-control border border-border px-4 text-sm font-semibold text-muted' + size} disabled aria-label="Résumé unavailable" title="Résumé unavailable">
      <ArrowDownToLine size={16} /> Résumé
    </button>
  )
}

export function ProfileLinks({ links }: { links: ProfileLink[] }) {
  return <ul aria-label="Profiles" className="mt-5 flex flex-wrap gap-2.5">
    {links.map(({ id, label, url, icon }) => <li key={id}>
      <a href={url} aria-label={label} target="_blank" rel="noopener noreferrer"
        className="flex min-h-11 min-w-11 items-center justify-center rounded-control border border-border bg-cream px-2.5 text-sm font-semibold text-forest motion-safe:transition-colors motion-safe:duration-200 hover:border-forest/45 hover:bg-sage focus-visible:border-forest active:bg-border">
        {icon ? <img src={icon} alt="" width={24} height={24} className="size-6 object-contain" /> : label}
      </a>
    </li>)}
  </ul>
}

export function SectionHeading({ title, label, page = false }: { title: string; label?: string; page?: boolean }) {
  const Heading = page ? 'h1' : 'h2'
  return <div>
    {label && <Eyebrow>{label}</Eyebrow>}
    <Heading className={'font-serif leading-[1.08] font-semibold tracking-[-0.045em] ' + (page ? 'text-[clamp(2rem,5.1vw,3rem)]' : 'text-[clamp(2rem,4.2vw,2.7rem)]')}>{title}</Heading>
  </div>
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="mb-4 flex items-center gap-3 text-[11px] font-bold tracking-[0.21em] text-earth uppercase">
    <span aria-hidden="true" className="h-px w-7 bg-earth" />{children}
  </p>
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="text-base leading-relaxed text-muted">{children}</p>
}

export function PlaceholderBars({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={'grid gap-2.5 ' + className}>
    <span className="h-2 w-full rounded-full bg-border/75" />
    <span className="h-2 w-[74%] rounded-full bg-border/55" />
  </div>
}

export function ExternalLinks({ links, className = '' }: { links: ExternalLink[]; className?: string }) {
  return <ul className={'flex flex-wrap gap-x-4 gap-y-1 ' + className}>
    {links.map(({ id, label, url }) => <li key={id}>
      <a href={url} className="text-link inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold">
        {label} <ArrowUpRight size={15} aria-hidden="true" />
      </a>
    </li>)}
  </ul>
}

export function ExperienceTimeline() {
  return <ol className="relative grid max-w-4xl gap-6 border-l border-border pl-5 sm:ml-2 sm:pl-9">
    {experience.length ? experience.map((entry) => <li key={entry.id} className={'timeline-entry relative rounded-card border border-border bg-cream p-5 shadow-card sm:p-6' + (entry.current ? ' timeline-entry-current' : '')}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <h2 className="font-serif text-2xl font-semibold break-words">{entry.position}</h2>
          <p className="mt-1 font-semibold break-words text-forest">{entry.organization}</p>
        </div>
        <p className="text-sm font-medium break-words text-muted sm:max-w-[40%] sm:shrink-0 sm:pt-1 sm:text-right">{entry.dates}</p>
      </div>
      <p className="mt-4 leading-relaxed break-words text-muted">{entry.summary}</p>
      {!!entry.technologies?.length && <ul aria-label="Technologies" className="mt-4 flex flex-wrap gap-2">
        {entry.technologies.map((technology) => <li key={technology} className="rounded-full bg-sage px-3 py-1 text-xs font-medium break-words text-forest">{technology}</li>)}
      </ul>}
    </li>) : [1, 2, 3].map((slot) => <li key={slot} aria-hidden="true" className="timeline-entry relative rounded-card border border-border bg-cream p-5 shadow-card sm:p-6">
      <div className="mb-5 flex justify-between gap-3">
        <div className="h-3 w-[32%] rounded-full bg-border" />
        <div className="h-2 w-[15%] rounded-full bg-sage" />
      </div>
      <PlaceholderBars className="max-w-xl" />
    </li>)}
  </ol>
}

const input = 'mt-2 w-full rounded-control border border-border bg-paper/70 px-3.5 py-2.5 text-ink transition-colors hover:border-muted/70 focus:border-forest focus:bg-paper'

export function ContactForm() {
  return <form className="grid gap-5 rounded-card border border-border bg-cream p-5 shadow-card sm:p-7" onSubmit={(event) => event.preventDefault()} aria-describedby="contact-preview" autoComplete="off">
    <label className="text-sm font-semibold">Name<input className={input} type="text" name="name" /></label>
    <label className="text-sm font-semibold">Email<input className={input} type="email" name="email" /></label>
    <label className="text-sm font-semibold">Message<textarea className={input + ' min-h-30 resize-y'} name="message" rows={4} /></label>
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
      <button type="submit" disabled className="inline-flex min-h-12 cursor-not-allowed items-center gap-2 rounded-control border border-border bg-sage/60 px-4 text-sm font-semibold text-muted">Send message</button>
      <p id="contact-preview" className="text-sm leading-relaxed text-muted">Message delivery isn’t configured yet.</p>
    </div>
  </form>
}
