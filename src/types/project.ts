export type ProjectFocusArea =
  | 'commerce'
  | 'operations'
  | 'ai-tools'
  | 'learning'

export interface Project {
  id: string
  name: string
  tagline: string
  category: 'Digital Experiences & Business Systems'
  focusArea: ProjectFocusArea
  type: string
  industry: string
  workClassification: string
  /** 'reference' = self-initiated build, not client work. */
  engagement: 'reference' | 'shipped'
  status: 'live' | 'in-progress' | 'concept'
  featured: boolean
  caseStudy: CaseStudy
  deliverables: string[]
  /** One mono line under "What was delivered", e.g. timeline and stack. Hidden when empty. */
  buildNotes?: string
  links: ProjectLinks
  screenshots: Screenshot[]
}

export interface CaseStudy {
  challenge: string
  solution: string
  intendedValue: string
  highlights: string
}

export interface ProjectLinks {
  live?: string
}

export interface Screenshot {
  src: string
  alt: string
}

export type CreativeServiceCategory =
  | 'Advertising & Campaign Assets'
  | 'Cinematic Video & Visual Production'

export interface CreativeWorkItem {
  id: string
  title: string
  brandOrConcept: string
  category: CreativeServiceCategory
  format: string
  classification:
    | 'Studio Campaign Showcase'
    | 'Studio Video Showcase'
    | 'Conceptual Campaign Study'
    | 'Studio Visual Direction'
    | 'Verified Brand Work'
  /** 'concept' = self-initiated study, not commissioned by the brand shown. */
  engagement: 'commissioned' | 'concept'
  availabilityStatus: 'Available Now' | 'Custom Production · In Development'
  objective: string
  creativeDirection: string
  deliverables: string[]
  intendedValue: string
  palette: {
    primary: string
    secondary: string
    accent: string
    label: string
  }
  aspectRatio: '16:9' | '4:3' | '9:16'
  mediaType: 'image-board' | 'video-storyboard' | 'uploaded-media'
  previewImage?: string
  videoUrl?: string
  storyboardFrames: {
    step: string
    title: string
    caption: string
  }[]
}

export interface MotionWorkItem {
  id: string
  title: string
  subtitle: string
  format: string
  category: 'Motion Animation'
  /** 'concept' = self-initiated study, not commissioned by a client. */
  engagement: 'commissioned' | 'concept'
  aspectRatio: '16:9' | '4:3' | '9:16'
  /** Populated when the animation source (video, canvas, or Lottie) is attached. */
  sourceUrl?: string
  posterImage?: string
  deliverables: string[]
  notes: string
}

export interface PostReadyWorkItem {
  id: string
  brand: string
  title: string
  alt: string
  image: string
  /** 'concept' = self-initiated brand concept, not commissioned by a client. */
  engagement: 'concept'
}


