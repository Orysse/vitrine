import type { L10n } from "./i18n";
import { profile } from "./profile";

export type Entry = {
  id: string;
  title: L10n;
  /** "2026-02", or "2024" when only the year is known. */
  start?: string;
  /** Left out while it is ongoing. */
  end?: string;
  text: L10n;
  links?: { label: string; url: string }[];
};

const same = (s: string): L10n => ({ fr: s, en: s });

export const intro: L10n = {
  fr: "J’habite à Paris et je finis mes études d’ingénieur à l’EPITA, en système, réseau et sécurité. Le reste du temps, je brasse de la bière, je joue du piano ou je bricole mon homelab.",
  en: "I live in Paris and I’m finishing my engineering degree at EPITA, in systems, networks and security. The rest of the time I brew beer, play the piano or tinker with my homelab.",
};

export const sections: { id: string; title: L10n; entries: Entry[] }[] = [
  {
    id: "experience",
    title: { fr: "Expérience", en: "Experience" },
    entries: [
      {
        id: "forge",
        title: same("La Forge, EPITA"),
        start: "2026-02",
        text: {
          fr: "Je travaille à temps partiel dans l’équipe infra de l’école, celle qui développe et héberge les outils pédagogiques. Je m’occupe des images NixOS des salles machines et de l’intranet, et j’aide les profs et les élèves quand quelque chose coince.",
          en: "I work part-time in the school’s infrastructure team, the one that builds and hosts the teaching tools. I look after the NixOS images for the machine rooms and the intranet, and I help teachers and students when something breaks.",
        },
      },
      {
        id: "cea",
        title: same("CEA Saclay"),
        start: "2025-09",
        end: "2026-01",
        text: {
          fr: "En stage, j’ai refait l’intégration continue de TRUST, leur plateforme de simulation thermohydraulique. Avant, c’était un script qui tournait la nuit sur des PC de chercheurs. Je l’ai remplacé par un pipeline GitLab CI.",
          en: "As an intern, I rebuilt the continuous integration of TRUST, their thermohydraulics simulation platform. It used to be a script that ran at night on researchers’ PCs. I replaced it with a GitLab CI pipeline.",
        },
      },
      {
        id: "redpill",
        title: same("RedPill Group"),
        start: "2024-07",
        end: "2024-08",
        text: {
          fr: "Deux mois de stage, où j’ai aidé à migrer une infrastructure vers Kubernetes, chez OVHcloud.",
          en: "A two-month internship where I helped move an infrastructure to Kubernetes, at OVHcloud.",
        },
      },
    ],
  },
  {
    id: "etudes",
    title: { fr: "Études", en: "Education" },
    entries: [
      {
        id: "epita",
        title: same("EPITA"),
        start: "2022",
        text: {
          fr: "Mon école d’ingénieurs. Je suis en majeure Système, Réseau et Sécurité, promo 2027.",
          en: "My engineering school. I’m majoring in Systems, Networks and Security, class of 2027.",
        },
      },
      {
        id: "its",
        title: same("ITS, Surabaya"),
        start: "2024-02",
        end: "2024-07",
        text: {
          fr: "J’ai passé un semestre d’échange en Indonésie, à l’Institut Teknologi Sepuluh Nopember.",
          en: "I spent an exchange semester in Indonesia, at Institut Teknologi Sepuluh Nopember.",
        },
      },
    ],
  },
  {
    id: "a-cote",
    title: { fr: "À côté", en: "The rest" },
    entries: [
      {
        id: "beer",
        title: { fr: "Bière", en: "Beer" },
        text: {
          fr: "Je brasse en amateur. En ce moment, c’est une sour à l’orange sanguine. Je suis aussi à LATEB, l’asso de dégustation de l’EPITA.",
          en: "I brew at home. Right now it’s a blood orange sour. I’m also in LATEB, EPITA’s beer-tasting club.",
        },
        links: [{ label: "Untappd", url: profile.links.untappd }],
      },
      {
        id: "music",
        title: { fr: "Musique", en: "Music" },
        text: {
          fr: "Je joue du piano, et je garde une trace de tout ce que j’écoute.",
          en: "I play the piano, and I keep a log of everything I listen to.",
        },
        links: [{ label: "ListenBrainz", url: profile.links.listenbrainz }],
      },
      {
        id: "homelab",
        title: same("Homelab"),
        text: {
          fr: "Des machines sous NixOS et un cluster Kubernetes, avec toute la config sur GitHub. C’est là que tourne ce site.",
          en: "NixOS machines and a Kubernetes cluster, with all the config on GitHub. This site runs there.",
        },
        links: [
          { label: "homelab-nix", url: profile.links.homelabNix },
          { label: "homelab-cluster", url: profile.links.homelabCluster },
          { label: "config", url: profile.links.config },
        ],
      },
      {
        id: "atelier",
        title: same("L’Atelier, EPITA"),
        start: "2024",
        text: {
          fr: "Une asso étudiante dont je suis vice-trésorier et tech lead. Je m’occupe aussi de ses serveurs.",
          en: "A student club where I’m vice-treasurer and tech lead. I also look after the servers.",
        },
      },
    ],
  },
];
