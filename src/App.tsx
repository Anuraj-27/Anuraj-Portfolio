import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, Menu, X } from 'lucide-react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { homepage, profile } from './content/portfolio'
import { Resume } from './components'
import { AdminRoute } from './AdminRoute'
import { About, Contact, ExperiencePage, Home, NotFound, Projects, Skills } from './pages'

const routes = [
  { label: 'Home', path: '/', page: Home },
  { label: 'About', path: '/about', page: About },
  { label: 'Experience', path: '/experience', page: ExperiencePage },
  { label: 'Projects', path: '/projects', page: Projects },
  { label: 'Skills', path: '/skills', page: Skills },
  { label: 'Contact', path: '/contact', page: Contact },
]

function Brand() {
  return <Link to="/" className="inline-flex min-h-11 items-center gap-3 rounded-control font-serif text-[23px] font-bold">
    <img src="/mark.svg" width="38" height="38" alt="" />
    <span>{profile.name ?? 'Portfolio'}</span>
  </Link>
}

function Navigation({ mobile = false, onNavigate }: { mobile?: boolean; onNavigate?: () => void }) {
  return <nav aria-label="Main navigation" className={mobile ? 'grid gap-1' : 'flex items-center gap-0.5 xl:gap-1.5'}>
    {routes.map(({ label, path }) => <NavLink key={path} to={path} end={path === '/'} onClick={onNavigate}
      className={({ isActive }) => 'flex min-h-11 items-center rounded-full px-3.5 text-sm font-semibold transition-colors active:bg-border xl:px-4 ' + (isActive ? 'bg-sage text-forest' : 'text-muted hover:bg-cream hover:text-ink')}>
      {label}
    </NavLink>)}
  </nav>
}

function Header() {
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const location = useLocation()
  const [menuPage, setMenuPage] = useState(location.key)
  if (menuPage !== location.key) {
    setMenuPage(location.key)
    setOpen(false)
  }

  useEffect(() => {
    if (!open) return

    function dismiss(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
        toggle.current?.focus()
      }
    }

    function handleDesktop(event: MediaQueryListEvent) {
      if (event.matches) setOpen(false)
    }

    const desktop = window.matchMedia('(min-width: 64rem)')
    desktop.addEventListener('change', handleDesktop)
    window.addEventListener('keydown', dismiss)
    return () => {
      desktop.removeEventListener('change', handleDesktop)
      window.removeEventListener('keydown', dismiss)
    }
  }, [open])

  return <header className="relative z-20 border-b border-border/75 bg-paper">
    <div className="mx-auto flex min-h-[74px] max-w-shell items-center justify-between gap-4 px-5 sm:px-8">
      <Brand />
      <div className="hidden lg:block"><Navigation /></div>
      <div className="hidden lg:block"><Resume compact /></div>
      <button ref={toggle} type="button" className="grid size-11 place-items-center rounded-control border border-border text-forest transition-colors hover:bg-sage lg:hidden"
        aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(!open)}>
        {open ? <X size={21} /> : <Menu size={21} />}
      </button>
    </div>
    <div id="mobile-menu" hidden={!open} className="border-t border-border px-5 pt-2 pb-4 sm:px-8 lg:hidden">
      <Navigation mobile onNavigate={() => setOpen(false)} />
      <div className="mt-3 px-1"><Resume compact /></div>
    </div>
  </header>
}

function Footer() {
  return <footer className="border-t border-border bg-cream/60">
    <div className="mx-auto flex max-w-shell flex-wrap items-center justify-between gap-x-8 gap-y-2 px-5 py-5 sm:px-8">
      <Brand />
      <Link to="/contact" className="text-link inline-flex min-h-11 items-center gap-2 text-sm font-semibold">Contact <ArrowRight size={16} /></Link>
    </div>
  </footer>
}

export function App() {
  const { pathname } = useLocation()
  return /^\/admin(?:\/|$)/i.test(pathname) ? <AdminRoute /> : <PublicApp />
}

function PublicApp() {
  const location = useLocation()
  const main = useRef<HTMLElement>(null)
  const previousPath = useRef(location.pathname)

  useLayoutEffect(() => {
    const pathname = location.pathname.replace(/\/+$/, '').toLowerCase() || '/'
    const route = routes.find(({ path }) => path === pathname)
    const name = profile.name ?? 'Portfolio'
    document.title = route?.path === '/' ? homepage.name : (route?.label ?? 'Page not found') + ' | ' + name
    if (previousPath.current !== location.pathname) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
      main.current?.focus({ preventScroll: true })
    }
    previousPath.current = location.pathname
  }, [location.pathname])

  return <div className="flex min-h-dvh flex-col">
    <a href="#main-content" className="sr-only z-50 rounded-control bg-forest p-3 font-semibold text-white focus:not-sr-only focus:absolute focus:top-3 focus:left-3">Skip to content</a>
    <Header />
    <main id="main-content" tabIndex={-1} ref={main} className="flex-1 focus:outline-none">
      <div key={location.pathname} className={location.pathname === '/' ? undefined : 'page-enter'}>
        <Routes>
          {routes.map(({ path, page: Page }) => <Route key={path} path={path} element={<Page />} />)}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
    </main>
    <Footer />
  </div>
}

