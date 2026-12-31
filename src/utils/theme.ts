export const THEMES = ["pink", "ocean", "forest", "sunset", "lavender", "night"];
export const THEME_KEY = "journalearn-theme";
export const LANG_KEY = "journalearn-lang";

/** Se ejecuta antes de pintar la página, para que no parpadee con otro color. */
export const themeScript = `document.documentElement.dataset.theme=localStorage.getItem("${THEME_KEY}")||(matchMedia("(prefers-color-scheme:dark)").matches?"night":"pink")`;
