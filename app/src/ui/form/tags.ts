export function tagList(value: string | string[] | null | undefined): string[] {
 return Array.isArray(value) ? value : value ? [value] : [];
}
export function addTag(tags: string[], input: string): string[] {
 const value = input.trim();
 return value && !tags.includes(value) ? [...tags, value] : tags;
}
