export type TagType = 'industry' | 'resource' | 'status';
export type TagSize = 'small' | 'medium';

export const TAG_TYPES: TagType[] = ['industry', 'resource', 'status'];
export const TAG_SIZES: TagSize[] = ['small', 'medium'];

/** Palette mirror of tag/index.wxss; kept here so tests can assert the three themes stay distinct. */
export const TAG_PALETTE: Record<TagType, { color: string; background: string; borderColor: string; label: string }> = {
  industry: { color: '#0052d9', background: '#ecf2fe', borderColor: '#d9e6ff', label: '行业' },
  resource: { color: '#0e7a3f', background: '#e8f8ef', borderColor: '#c9ecd9', label: '资源类别' },
  status: { color: '#8c5a00', background: '#fff5e5', borderColor: '#ffe0b2', label: '状态' },
};

export function normalizeTagType(value: unknown): TagType {
  return TAG_TYPES.indexOf(value as TagType) >= 0 ? (value as TagType) : 'industry';
}

export function normalizeTagSize(value: unknown): TagSize {
  return TAG_SIZES.indexOf(value as TagSize) >= 0 ? (value as TagSize) : 'medium';
}

export interface TagClassInput {
  type?: unknown;
  size?: unknown;
  selected?: boolean;
  disabled?: boolean;
}

/** Builds the class list consumed by tag/index.wxml; order is stable so snapshots stay readable. */
export function buildTagClass(input: TagClassInput): string {
  const type = normalizeTagType(input.type);
  const size = normalizeTagSize(input.size);
  const parts = ['tag', 'tag--' + type, 'tag--' + size];
  if (input.selected) parts.push('is-selected');
  if (input.disabled) parts.push('is-disabled');
  return parts.join(' ');
}
