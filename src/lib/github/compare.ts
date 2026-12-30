import type { FieldName, RemoteReadme, StoredFields } from './client.ts';
import type { ProfileFieldValues } from './fields.ts';
import type { RenderResult } from './render.ts';

/**
 * What a publish run needs to change (u7 BR5.1, BR5.3, BR2.3, NFR11.10). Pure:
 * the README is compared byte for byte through `TextEncoder`, so the pure
 * library needs no Node `Buffer`.
 */

export type ReadmePlan = 'create' | 'update' | 'same';

export interface PublishPlan {
  readme: ReadmePlan;
  fieldChanges: FieldName[];
}

const FIELD_ORDER: readonly FieldName[] = ['name', 'bio', 'website'];

function sameBytes(left: Uint8Array, right: Uint8Array): boolean {
  if (left.length !== right.length) {
    return false;
  }
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) {
      return false;
    }
  }
  return true;
}

/** `same` only when the remote bytes are known and equal the rendered UTF-8 bytes. */
export function planReadme(rendered: string, remote: RemoteReadme | undefined): ReadmePlan {
  if (remote === undefined) {
    return 'create';
  }
  if (remote.bytes === undefined) {
    return 'update';
  }
  return sameBytes(new TextEncoder().encode(rendered), remote.bytes) ? 'same' : 'update';
}

/** The fields whose stored value differs from the render, in the order name, bio, website. */
export function planFields(rendered: ProfileFieldValues, remote: StoredFields): FieldName[] {
  return FIELD_ORDER.filter((field) => rendered[field] !== (remote[field] ?? ''));
}

/** The sent fields GitHub stored differently, for example trimmed (BR2.3). */
export function storedMismatches(
  sent: Partial<Record<FieldName, string>>,
  stored: StoredFields,
): FieldName[] {
  return FIELD_ORDER.filter((field) => {
    const value = sent[field];
    return value !== undefined && value !== (stored[field] ?? '');
  });
}

export function planPublish(
  render: RenderResult,
  remote: { readme: RemoteReadme | undefined; fields: StoredFields },
): PublishPlan {
  return {
    readme: planReadme(render.readme, remote.readme),
    fieldChanges: planFields(render.fields, remote.fields),
  };
}
