export const langs = ["fr", "en"] as const;
export type Lang = (typeof langs)[number];
export type L10n = Record<Lang, string>;

// UI strings only. Content strings live in src/content/*.yaml and src/profile.ts.
// A key missing from one language fails `astro check`.
const ui = {
  fr: {
    "site.title": "Abel Chartier — Systèmes, réseaux, sécurité",
    "site.description":
      "Abel Chartier, étudiant ingénieur à l'EPITA, majeure Système, Réseau et Sécurité, promo 2027. Infrastructure, Nix, Kubernetes, et un registre de bières.",
    "lang.switch": "English",
    "lang.switch.label": "Read this page in English",
    "nav.skip": "Aller au contenu",
    "bar.site": "vitrine.abe.lc",
    "bar.cv": "CV (PDF)",
    "works.title": "Expérience",
    "work.today": "aujourd'hui",
    "work.open": "Voir",
    "work.close": "Fermer",
    "education.title": "Formation",
    "marquee.label": "Technologies utilisées",
    "footer.github": "GitHub",
    "footer.linkedin": "LinkedIn",
    "footer.email": "E-mail",
    "work.links": "Dépôts",
    "hero.line1": "Systèmes,",
    "hero.line2": "réseaux,",
    "hero.line3": "sécurité.",
    "hero.role":
      "À La Forge, l'équipe IT de la pédagogie de l'EPITA, je construis les images NixOS des salles machines.",
    "notfound.title": "Page introuvable",
    "notfound.back": "Retour à l'accueil",
    "nav.label": "Sections",
    "brew.page.title": "Le brassin en cours, Abel Chartier",
    "brew.page.description": "La recette et le calendrier du brassin en cours.",
    "brew.kicker": "Le brassin en cours",
    "brew.brewed": "Brassage",
    "brew.recipe": "Recette de",
    "brew.figures": "Chiffres du brassin",
    "brew.steps": "Calendrier",
    "brew.day": "J",
    "nav.beers": "Untappd",
    "nav.brew": "Brassin",
    "beer.untappd": "Mes bières sur Untappd",
    "beer.toBrew": "Le brassin en cours",
    "page.home": "Accueil",
    "footer.listenbrainz": "ListenBrainz",
    "footer.untappd": "Untappd",
  },
  en: {
    "site.title": "Abel Chartier — Systems, networks, security",
    "site.description":
      "Abel Chartier, engineering student at EPITA, Systems, Networks and Security major, class of 2027. Infrastructure, Nix, Kubernetes, and a beer register.",
    "lang.switch": "Français",
    "lang.switch.label": "Lire cette page en français",
    "nav.skip": "Skip to content",
    "bar.site": "vitrine.abe.lc",
    "bar.cv": "Resume (PDF)",
    "works.title": "Experience",
    "work.today": "today",
    "work.open": "View",
    "work.close": "Close",
    "education.title": "Education",
    "marquee.label": "Technologies used",
    "footer.github": "GitHub",
    "footer.linkedin": "LinkedIn",
    "footer.email": "Email",
    "work.links": "Repositories",
    "hero.line1": "Systems,",
    "hero.line2": "networks,",
    "hero.line3": "security.",
    "hero.role":
      "At La Forge, EPITA's teaching IT team, I build the NixOS images for the machine rooms.",
    "notfound.title": "Page not found",
    "notfound.back": "Back to the home page",
    "nav.label": "Sections",
    "brew.page.title": "The brew in progress, Abel Chartier",
    "brew.page.description": "The recipe and schedule of the brew in progress.",
    "brew.kicker": "The brew in progress",
    "brew.brewed": "Brew day",
    "brew.recipe": "Recipe by",
    "brew.figures": "Brew figures",
    "brew.steps": "Schedule",
    "brew.day": "D",
    "nav.beers": "Untappd",
    "nav.brew": "Brew",
    "beer.untappd": "My beers on Untappd",
    "beer.toBrew": "The brew in progress",
    "page.home": "Home",
    "footer.listenbrainz": "ListenBrainz",
    "footer.untappd": "Untappd",
  },
} as const satisfies Record<Lang, Record<string, string>>;

export type UiKey = keyof (typeof ui)["fr"];

// Compile-time check that both languages have exactly the same keys.
const _sameKeys: Record<UiKey, string> = ui.en;
void _sameKeys;

export function t(lang: Lang, key: UiKey): string {
  return ui[lang][key];
}

/** The two detail pages, per language. */
export const pages = {
  brew: { fr: "/brassin/", en: "/en/brew/" },
} as const satisfies Record<string, Record<Lang, string>>;

/** "/" for fr, "/en/" for en, plus an optional "#hash". */
export function path(lang: Lang, hash?: string): string {
  const base = lang === "fr" ? "/" : "/en/";
  return hash ? `${base}#${hash}` : base;
}
