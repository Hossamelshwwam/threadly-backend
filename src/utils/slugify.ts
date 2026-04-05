export const slugify = (text: string): string =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const uniqueSlug = (base: string, suffix?: string): string =>
  suffix ? `${slugify(base)}-${suffix}` : slugify(base);
