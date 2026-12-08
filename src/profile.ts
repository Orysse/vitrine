import type { L10n } from "./i18n";

export const profile = {
  name: "Abel Chartier",
  status: {
    fr: "Étudiant SRS, EPITA 2027",
    en: "SRS student, EPITA 2027",
  } satisfies L10n,
  major: {
    fr: "Système, Réseau et Sécurité",
    en: "Systems, Networks and Security",
  } satisfies L10n,
  now: {
    fr: "Employé à temps partiel à La Forge, l'équipe IT de la pédagogie de l'EPITA, depuis février 2026",
    en: "Part-time employee at La Forge, EPITA's teaching IT team, since February 2026",
  } satisfies L10n,
  location: "Paris",
  spoken: {
    fr: "Français (langue maternelle) · Anglais (professionnel, TOEIC 970)",
    en: "French (Native) · English (Professional, TOEIC 970)",
  } satisfies L10n,
  links: {
    github: "https://github.com/Orysse",
    homelabNix: "https://github.com/Orysse/homelab-nix",
    homelabCluster: "https://github.com/Orysse/homelab-cluster",
    config: "https://github.com/Orysse/config",
    source: "https://github.com/Orysse/vitrine",
    linkedin: "https://www.linkedin.com/in/abel-chartier-95b527250/",
    listenbrainz: "https://listenbrainz.org/user/Orysse/",
    untappd: "https://untappd.com/user/Orysse",
  },
  email: "abel.chartier@gmail.com",
  cv: {
    fr: "/cv/ABEL_CHARTIER_CV_fr.pdf",
    en: "/cv/ABEL_CHARTIER_CV_en.pdf",
  },
};
