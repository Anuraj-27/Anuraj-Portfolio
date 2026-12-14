export interface ExternalLink {
  id: string
  label: string
  url: string
}

export interface ProfileLink extends ExternalLink {
  icon?: string
}

interface HomepageContent {
  eyebrow: string
  name: string
  role: string
  introduction: string
  links: ProfileLink[]
}

interface AboutContent {
  summary: string
  education: {
    id: string
    institution: string
    result: string
    featured?: boolean
  }[]
}

export interface Profile {
  name?: string
  role?: string
  introduction?: string
  biography?: string
  education?: string
  location?: string
  interests?: string[]
  links?: ExternalLink[]
  contact?: ExternalLink[]
  resume?: string
}

export interface Project {
  id: string
  title: string
  slug: string
  category: string
  description: string
  technologies: string[]
  imageUrl: string | null
  imagePath: string | null
  imageAlt: string
  repositoryUrl: string | null
  liveUrl: string | null
  isFeatured: boolean
  isPublished: boolean
  displayOrder: number
  createdAt: string
  updatedAt: string
}

export interface Experience {
  id: string
  position: string
  organization: string
  dates: string
  summary: string
  technologies?: string[]
  current?: boolean
}

export interface Highlight {
  id: string
  value: string
  label: string
}

export const profile: Profile = {}

export const homepage: HomepageContent = {
  eyebrow: 'HELLO, I’M',
  name: 'Anuraj Yadav',
  role: 'Software Engineer',
  introduction: 'I enjoy challenging work, especially when the answer isn’t obvious. I like staying calm under pressure, making decisions, and seeing the work through.',
  links: [
    { id: 'github', label: 'GitHub', url: 'https://github.com/Anuraj-27', icon: '/brands/github.svg' },
    { id: 'linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/in/anurajyadav', icon: '/brands/linkedin.png' },
    { id: 'codolio', label: 'Codolio', url: 'https://codolio.com/profile/Anuraj', icon: '/brands/codolio.ico' },
  ],
}

export const about: AboutContent = {
  summary: 'I enjoy solving tough problems and working with others. I communicate clearly, adapt to whatever the work calls for, and focus on finding practical solutions I can deliver on time with the resources available.',
  education: [
    { id: 'jspm-rscoe', institution: 'JSPM’s Rajarshi Shahu College of Engineering', result: '9.22 CGPA', featured: true },
    { id: '12th-standard', institution: '12th Standard', result: '84.50%' },
    { id: '10th-standard', institution: '10th Standard', result: '94.20%' },
  ],
}

export const projects: Project[] = []
export const experience: Experience[] = [
  {
    id: 'egain-software-engineer-i',
    position: 'Software Engineer I',
    organization: 'eGain',
    dates: 'Aug 2026 – Present',
    summary: 'I develop features for the Admin Platform using React and Node.js, and use Playwright to test application workflows.',
    technologies: ['React', 'Node.js', 'Playwright'],
    current: true,
  },
  {
    id: 'cognizant-intern',
    position: 'Intern',
    organization: 'Cognizant',
    dates: 'Jan 2026 – May 2026',
    summary: 'I built a document Q&A chatbot using retrieval-augmented generation (RAG). I used LangChain and ChromaDB to retrieve relevant passages, FastAPI to serve responses, and Pydantic to validate the structured output.',
    technologies: ['Python', 'FastAPI', 'LangChain', 'ChromaDB', 'Pydantic'],
  },
]
export const highlights: Highlight[] = []
