/** Two looks: cream (default, the style guide) and chocolate (dark). The choice lives only on the visitor's phone. */
export type Theme = 'cream' | 'choc';
export const THEME_KEY = 'sbe:theme';
export const THEME_COLORS: Record<Theme, string> = { cream: '#FAF6F0', choc: '#2E1E17' };

/** A saved choice wins; otherwise follow the phone's dark mode; otherwise cream. */
export function resolveTheme(stored: string | null, prefersDark: boolean): Theme {
  if (stored === 'cream' || stored === 'choc') return stored;
  return prefersDark ? 'choc' : 'cream';
}

export const otherTheme = (theme: Theme): Theme => (theme === 'choc' ? 'cream' : 'choc');

/**
 * Runs inline in <head>, before the page paints, so a chocolate visitor never sees a cream flash.
 * Self-contained on purpose: no imports exist at that point. Storage can throw (private mode), so it is guarded.
 */
export const themeBootScript = `(function(){var d=document.documentElement,s=null;try{s=localStorage.getItem(${JSON.stringify(THEME_KEY)})}catch(e){}
var t=(${resolveTheme.toString()})(s,matchMedia('(prefers-color-scheme: dark)').matches);d.dataset.theme=t;if(s)d.dataset.themeChosen='';
var m=document.querySelector('meta[name="theme-color"]');if(m)m.content=${JSON.stringify(THEME_COLORS)}[t];})();`;
