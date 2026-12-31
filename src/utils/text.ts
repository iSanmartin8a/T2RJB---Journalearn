export const MIN_CHARS = 400;
export const MAX_CHARS = 5000;

export const paragraphsOf = (text: string) =>
  text
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
