import { useRef, useState, type FormEvent } from 'react'
import { Upload } from 'lucide-react'
import { primaryButton, Resume } from './components'
import { adminButton } from './ProjectEditor'
import { publishResume, refreshResume, useResume } from './resumeService'

export function ResumeManagement({ connected }: { connected: boolean }) {
  const { current, status } = useResume()
  const [uploading, setUploading] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const file = input.current?.files?.[0]
    if (!file || !current || uploading) return
    setError('')
    setNotice('')
    setUploading(true)
    try {
      await publishResume(file, current)
      if (input.current) input.current.value = ''
      setNotice('Résumé published. Visitors can now download it.')
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'The résumé could not be published.')
    } finally {
      setUploading(false)
    }
  }

  if (!connected) return <p className="text-muted">Sign in to a connected Supabase project to upload your résumé.</p>

  return <section aria-labelledby="resume-heading" className="max-w-2xl rounded-card border border-border bg-cream p-5 shadow-card sm:p-7">
    <h2 id="resume-heading" className="font-serif text-2xl font-semibold">Published Résumé</h2>
    {status === 'loading' && <p role="status" className="mt-3 text-sm text-muted">Checking for a published résumé…</p>}
    {status === 'error' && <div className="mt-3 flex flex-wrap items-center gap-3">
      <p role="alert" className="text-sm text-earth">Could not load the résumé.</p>
      <button type="button" className={adminButton} onClick={() => { void refreshResume().catch(() => {}) }}>Retry</button>
    </div>}
    {status === 'ready' && (current?.file_path ? <div className="mt-3 space-y-3">
      {current.updated_at && <p className="text-sm text-muted">Published <time dateTime={current.updated_at}>{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(current.updated_at))}</time></p>}
      <Resume downloadLabel="Download Current PDF" />
    </div> : <p className="mt-3 text-sm text-muted">No résumé has been published yet.</p>)}
    <form onSubmit={submit} aria-busy={uploading} className="mt-6 grid gap-3 border-t border-border pt-5">
      <label htmlFor="resume-file" className="text-sm font-semibold">{current?.file_path ? 'Choose a replacement PDF' : 'Choose a résumé PDF'}</label>
      <input ref={input} id="resume-file" type="file" accept=".pdf,application/pdf" required disabled={uploading || status !== 'ready'}
        aria-describedby="resume-upload-hint"
        className="min-w-0 max-w-full rounded-control border border-border bg-paper p-2 text-sm text-muted file:mr-3 file:rounded-sm file:border-0 file:bg-sage file:px-3 file:py-2 file:font-semibold file:text-forest"
        onChange={() => { setError(''); setNotice('') }} />
      <p id="resume-upload-hint" className="text-sm text-muted">PDF only, up to 5 MB. The published file is available to everyone.</p>
      {error && <p role="alert" className="text-sm text-earth">{error}</p>}
      <p role="status" className={notice ? 'text-sm font-medium text-forest' : 'sr-only'}>{notice}</p>
      <button type="submit" className={primaryButton + ' justify-self-start disabled:opacity-50'} disabled={uploading || status !== 'ready'}>
        <Upload size={17} aria-hidden="true" />{uploading ? 'Publishing…' : 'Upload and Publish'}
      </button>
    </form>
  </section>
}
