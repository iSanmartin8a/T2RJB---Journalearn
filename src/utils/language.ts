/** Idiomas que se detectan sin IA. Los que no están en messages.ts se traducen una vez y se guardan en la caché. */
export const LANGUAGES = [
  "en", "es", "fr", "de", "it", "pt", "ca", "nl", "pl", "ro", "sv", "tr",
  "ja", "zh", "ko", "ru", "uk", "ar", "he", "el", "hi", "th",
] as const;
export type Lang = (typeof LANGUAGES)[number];

export const isLang = (value: unknown): value is Lang => LANGUAGES.includes(value as Lang);

const SCRIPTS: [RegExp, Lang][] = [
  [/[\p{Script=Hiragana}\p{Script=Katakana}]/u, "ja"],
  [/\p{Script=Hangul}/u, "ko"],
  [/\p{Script=Han}/u, "zh"],
  [/[іїєґ]/i, "uk"],
  [/\p{Script=Cyrillic}/u, "ru"],
  [/\p{Script=Arabic}/u, "ar"],
  [/\p{Script=Hebrew}/u, "he"],
  [/\p{Script=Greek}/u, "el"],
  [/\p{Script=Devanagari}/u, "hi"],
  [/\p{Script=Thai}/u, "th"],
];

const WORDS: Partial<Record<Lang, string>> = {
  en: "the and is was to of i my it that have with for you today went this but they are in we not",
  es: "el la los las y es que de en un una yo mi muy pero con por para hoy he está fue ayer me no del al",
  fr: "le la les et est je que de des un une mon ma pas pour avec dans aujourd'hui mais très j'ai suis nous c'est du au",
  de: "der die das und ist ich nicht ein eine mein mit für heute aber sehr war habe zu auf wir es den dem",
  it: "il lo la gli e è che di un una io mio mia non per con oggi ma molto sono ho della nel ieri anche mi",
  pt: "o a os as e é que de um uma eu meu minha não para com hoje mas muito foi estou do da no na em ontem",
  ca: "el la els les i és que de un una jo meu meva no per amb avui però molt he va dels ahir amb són",
  nl: "de het een en is ik niet mijn met voor vandaag maar heel was heb van naar wij dat op ook",
  pl: "i jest nie to że na się w z do ja mój dzisiaj ale bardzo był jestem dla mam wczoraj moja",
  ro: "și este nu un o la de pe cu eu meu astăzi azi dar foarte am sunt pentru că mea ieri",
  sv: "och är jag inte det att en ett min med för idag men mycket var har på som vi igår av",
  tr: "ve bir bu ben çok için ama bugün değil ile da de benim var gün dün daha gittim",
};
const SETS = Object.entries(WORDS).map(([lang, words]) => [lang as Lang, new Set(words.split(" "))] as const);

/** Idioma en el que está escrito el texto, o null si aún no está claro. */
export function detect(text: string): Lang | null {
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  if (letters < 8) return null;
  for (const [script, lang] of SCRIPTS) {
    const found = text.match(new RegExp(script.source, script.flags + "g"))?.length ?? 0;
    if (found > (lang === "uk" ? 1 : letters * 0.3) || (lang === "ja" && found > letters * 0.1)) return lang;
  }
  const words = text.toLowerCase().replace(/’/g, "'").match(/[\p{L}']+/gu) ?? [];
  if (words.length < 5) return null;
  const scores = SETS.map(([lang, set]) => [lang, words.filter((w) => set.has(w)).length] as const).sort((a, b) => b[1] - a[1]);
  const [first, second] = scores;
  return first[1] >= 2 && first[1] > second[1] ? first[0] : null;
}
