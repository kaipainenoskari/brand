import type { LoadedBrandData } from '../../brand/load.ts';
import type { BrandData } from '../../brand/schema.ts';
import { CONTACT_LABELS, NOW } from '../copy.ts';
import type { ContactView, DatedRow, PhotoView, ProjectMentionView, TextLink } from '../types.ts';

/**
 * The About and contact views (W2 About; BR1.5, BR1.6). The email is drawn
 * exactly as stored, never as a link, and a `TODO:` draft link is text only.
 */

const DRAFT = 'TODO:';

/** BR1.5: a draft value gives a text-only link. */
export function textLink(label: string, value: string): TextLink {
  return { label, href: value.startsWith(DRAFT) ? null : value };
}

export function contactView(brand: Pick<LoadedBrandData, 'data' | 'displayEmail'>): ContactView {
  const { links } = brand.data.profile;
  return {
    email: brand.displayEmail,
    links: [
      textLink(CONTACT_LABELS.github, links.github),
      textLink(CONTACT_LABELS.linkedin, links.linkedin),
    ],
  };
}

export function projectMentions(data: BrandData): ProjectMentionView[] {
  return data.projects.map((project) => ({
    id: project.id,
    name: project.name,
    oneLine: project.oneLine,
    link: textLink(project.name, project.url),
  }));
}

/** "YYYY-MM – YYYY-MM", or "YYYY-MM – now" for an entry that has not ended. */
export function dateRange(start: string, end: string | undefined): string {
  return `${start} \u2013 ${end ?? NOW}`;
}

export function experienceRows(data: BrandData): DatedRow[] {
  return data.experience.map((entry) => ({
    id: entry.id,
    title: entry.role,
    subtitle: entry.organisation,
    summary: entry.summary,
    dates: dateRange(entry.start, entry.end),
    start: entry.start,
    end: entry.end ?? null,
  }));
}

export function educationRows(data: BrandData): DatedRow[] {
  return data.education.map((entry) => ({
    id: entry.id,
    title: entry.degree,
    subtitle: entry.institution,
    summary: null,
    dates: dateRange(entry.start, entry.end),
    start: entry.start,
    end: entry.end ?? null,
  }));
}

/** The photo's path and alt text, or null when brand data has none. */
export function photoView(data: BrandData): PhotoView | null {
  const photo = data.profile.photo;
  return photo === undefined ? null : { src: photo.src, alt: photo.alt };
}
