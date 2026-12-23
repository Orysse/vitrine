export const langs = ["fr", "en"] as const;
export type Lang = (typeof langs)[number];
export type L10n = Record<Lang, string>;

// UI strings only. The page’s content lives in src/content.ts and src/profile.ts.
// A key missing from one language fails `astro check`.
const ui = {
  fr: {
    "site.title": "Abel Chartier",
    "site.description":
      "Abel Chartier, étudiant ingénieur à l’EPITA en système, réseau et sécurité, à Paris.",
    "flow.trust": "Convection de Rayleigh-Bénard, calculée avec TRUST.",
    "flow.source": "Voir le calcul",
    "flow.pause": "Pause",
    "flow.play": "Lecture",
    "flow.more": "En entier",
    "flow.less": "Réduire",
    "homelab.reboot": "Redémarrer un nœud",
    "contact.label": "Contact",
    "contact.email": "E-mail",
    "contact.cv": "CV (PDF)",
    today: "aujourd’hui",
    "notfound.title": "Page introuvable",
    "notfound.back": "Retour à l’accueil",
  },
  en: {
    "site.title": "Abel Chartier",
    "site.description":
      "Abel Chartier, engineering student at EPITA in systems, networks and security, in Paris.",
    "flow.trust": "Rayleigh-Bénard convection, computed with TRUST.",
    "flow.source": "See the case",
    "flow.pause": "Pause",
    "flow.play": "Play",
    "flow.more": "Full view",
    "flow.less": "Reduce",
    "homelab.reboot": "Restart a node",
    "contact.label": "Contact",
    "contact.email": "Email",
    "contact.cv": "Resume (PDF)",
    today: "today",
    "notfound.title": "Page not found",
    "notfound.back": "Back to the home page",
  },
} as const satisfies Record<Lang, Record<string, string>>;

export type UiKey = keyof (typeof ui)["fr"];

// Compile-time check that both languages have exactly the same keys.
const _sameKeys: Record<UiKey, string> = ui.en;
void _sameKeys;

export function t(lang: Lang, key: UiKey): string {
  return ui[lang][key];
}

export function path(lang: Lang): string {
  return lang === "fr" ? "/" : "/en/";
}
