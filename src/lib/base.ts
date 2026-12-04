// The site lives under a sub-path on GitHub Pages (/sweets-by-emma), so every internal link goes through this.
export const withBase = (path: string) => `${(import.meta.env.BASE_URL ?? '/').replace(/\/$/, '')}${path}`;
