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
  fr: "J’habite à Paris et je termine mes études d’ingénieur à l’EPITA, en système, réseau et sécurité. À côté, je brasse de la bière, je joue du piano et je m’occupe de mon homelab.",
  en: "I live in Paris and I am finishing my engineering degree at EPITA, in systems, networks and security. Outside of that, I brew beer, play the piano and look after my homelab.",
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
          fr: "L’équipe infra de l’école, qui développe et héberge les outils pédagogiques. J’y travaille à temps partiel, sur les images NixOS des salles machines, l’intranet et le support aux enseignants et aux élèves.",
          en: "The school’s infrastructure team, which develops and hosts the teaching tools. I work there part-time, on the NixOS images for the computer labs, the intranet, and support for teachers and students.",
        },
      },
      {
        id: "cea",
        title: same("CEA Saclay"),
        start: "2025-09",
        end: "2026-01",
        text: {
          fr: "Pendant mon stage, j’ai refait l’intégration continue de TRUST, une plateforme de simulation thermohydraulique. Un script lancé la nuit sur des PC de chercheurs est devenu un pipeline GitLab CI.",
          en: "During my internship I rebuilt the continuous integration of TRUST, a thermal-hydraulics simulation platform. A script run at night on researchers’ PCs became a GitLab CI pipeline.",
        },
      },
      {
        id: "redpill",
        title: same("RedPill Group"),
        start: "2024-07",
        end: "2024-08",
        text: {
          fr: "Un stage de deux mois, pendant lequel j’ai participé à la migration d’une infrastructure vers un cluster Kubernetes hébergé chez OVHcloud.",
          en: "A two-month internship, during which I helped migrate an infrastructure to a Kubernetes cluster hosted on OVHcloud.",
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
          fr: "Diplôme d’ingénieur, majeure Système, Réseau et Sécurité, promo 2027.",
          en: "Engineering degree, Systems, Networks and Security major, class of 2027.",
        },
      },
      {
        id: "its",
        title: same("ITS, Surabaya"),
        start: "2024-02",
        end: "2024-07",
        text: {
          fr: "Un semestre d’échange en Indonésie, à l’Institut Teknologi Sepuluh Nopember.",
          en: "An exchange semester in Indonesia, at Institut Teknologi Sepuluh Nopember.",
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
          fr: "Je brasse en amateur, et en ce moment c’est une sour à l’orange sanguine. Je fais aussi partie de LATEB, l’association de dégustation de l’EPITA.",
          en: "I am a home brewer, and the current batch is a blood orange sour. I am also part of LATEB, EPITA’s beer-tasting association.",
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
          fr: "Des machines NixOS et un cluster Kubernetes, dont la configuration est publique. Ce site tourne dessus.",
          en: "NixOS machines and a Kubernetes cluster, with a public configuration. This site runs on it.",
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
          fr: "Je suis vice-trésorier et tech lead de cette association étudiante, et je m’occupe de ses serveurs.",
          en: "I am deputy treasurer and tech lead of this student association, and I look after its servers.",
        },
      },
    ],
  },
];
