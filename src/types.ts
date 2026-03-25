import { z } from 'zod'

export const ThemeSchema = z.enum(['bauhaus', 'swiss', 'brutalist', 'warm-craft'])
export type ThemeId = z.infer<typeof ThemeSchema>

const HeroSectionSchema = z.object({
  type: z.literal('hero'),
  heading: z.string().min(1),
  subheading: z.string().min(1),
  eyebrow: z.string().min(1).optional(),
  ctaLabel: z.string().min(1).optional(),
  ctaHref: z.string().min(1).optional(),
})

const ProjectSchema = z.object({
  name: z.string().min(1),
  summary: z.string().min(1),
  tag: z.string().min(1).optional(),
  url: z.string().url().optional(),
})

const ProjectsSectionSchema = z.object({
  type: z.literal('projects'),
  heading: z.string().min(1),
  items: z.array(ProjectSchema),
})

const ContactSectionSchema = z.object({
  type: z.literal('contact'),
  heading: z.string().min(1),
  email: z.string().email(),
  note: z.string().min(1).optional(),
})

export const SectionSchema = z.discriminatedUnion('type', [
  HeroSectionSchema,
  ProjectsSectionSchema,
  ContactSectionSchema,
])

export const PortfolioSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  theme: ThemeSchema.default('swiss'),
  sections: z.array(SectionSchema),
})

export type Portfolio = z.infer<typeof PortfolioSchema>
export type PortfolioSection = z.infer<typeof SectionSchema>
export type HeroSection = z.infer<typeof HeroSectionSchema>
export type ProjectsSection = z.infer<typeof ProjectsSectionSchema>
export type ContactSection = z.infer<typeof ContactSectionSchema>
export type Project = z.infer<typeof ProjectSchema>

export const createPlaceholderPortfolio = (): Portfolio => ({
  title: 'Your Portfolio',
  description: 'A minimal JSON-driven portfolio CMS powered by Cloudflare Workers.',
  theme: 'swiss',
  sections: [
    {
      type: 'hero',
      eyebrow: 'Portfolio Starter',
      heading: 'Welcome to your portfolio',
      subheading: 'Open /admin, edit your draft, and publish when you are ready.',
      ctaLabel: 'Open admin',
      ctaHref: '/admin',
    },
    {
      type: 'projects',
      heading: 'Projects',
      items: [],
    },
    {
      type: 'contact',
      heading: 'Contact',
      email: 'you@example.com',
      note: 'Update this contact info from /admin.',
    },
  ],
})
