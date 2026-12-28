import type { LoadedBrandData } from '../brand/load.ts';

/**
 * The three GitHub profile fields this Unit owns (u7 BR2.1, BR2.2, BR7.2).
 * Location is not one of them and has no way in.
 */
export interface ProfileFieldValues {
  name: string;
  bio: string;
  website: string;
}

/** The fields, copied from brand data exactly as stored: no trimming, no shortening. */
export function renderFields(brand: LoadedBrandData): ProfileFieldValues {
  const profile = brand.data.profile;
  return { name: profile.name, bio: profile.shortBio, website: profile.links.site };
}

/** `out/github/fields.json`: two-space indent, keys name, bio, website, one trailing LF. */
export function fieldsJson(fields: ProfileFieldValues): string {
  const ordered = { name: fields.name, bio: fields.bio, website: fields.website };
  return `${JSON.stringify(ordered, null, 2)}\n`;
}
