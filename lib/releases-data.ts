export interface ReleaseLink {
  platform: string;
  href: string;
}

/** one platform's player for a release (components/release-player.tsx) */
export interface PlayerSource {
  /** spotify | apple | soundcloud: picks the bubble's icon */
  id: string;
  label: string;
  /** the embed */
  src: string;
  /** the release on that platform */
  href: string;
}

export interface Track {
  title: string;
  /** m:ss: the track length in ms, rounded down (as the Spotify player shows it) */
  length?: string;
}

export interface Release {
  id: string;
  title: string;
  date: string;
  type: "single" | "ep" | "album" | "mix";
  tags: string[];
  links: ReleaseLink[];
  description?: string;
  /** the release's tracks, in order; set for an EP or album */
  tracks?: Track[];
  /** embeds for the player on /music; a release without them links out */
  player?: PlayerSource[];
}

import { content } from "./content";

// Copy lives in content.json (music.releases.items); Release stays the typed
// contract. JSON widens the `type` union, so cast through unknown re-narrows.
export const releases: Release[] = content.music.releases.items as unknown as Release[];
