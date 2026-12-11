"use client";

// ── release-player ────────────────────────────────────────────────────────────
// The releases, newest first (content.json music.releases.items). The newest
// release leads: its title, a line of facts and a player, one platform at a
// time, with a column of round platform bubbles beside the embed. Below it,
// every earlier release is a row; a row with embeds loads that release into
// the same player, a row without them links out. The player keeps the picked
// platform when the next release has it.
// The first embed is deferred like every third-party embed; any other embed
// loads the first time it is picked and stays mounted while its release is in
// the player, so switching platforms back is instant. The panel keeps one
// height, so switching never moves the page.

import { useRef, useState, type KeyboardEvent } from "react";
import { FaSoundcloud, FaSpotify } from "react-icons/fa";
import { SiApplemusic } from "react-icons/si";
import type { IconType } from "react-icons";
import DeferredIframe from "@/components/deferred-iframe";
import { glow, IRIDESCENT } from "@/lib/glow";
import type { Release } from "@/lib/releases-data";

const ICONS: Record<string, IconType> = { spotify: FaSpotify, apple: SiApplemusic, soundcloud: FaSoundcloud };
const HEIGHT = 352;
const ALLOW = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";

/** "ep · December 5, 2026 · 5 tracks" */
function facts(r: Release) {
  const n = r.tracks?.length;
  return [r.type, r.date, n ? `${n} ${n === 1 ? "track" : "tracks"}` : null].filter(Boolean).join(" · ");
}

export default function ReleasePlayer({ releases }: { releases: Release[] }) {
  const [current, setCurrent] = useState(0);
  const [platform, setPlatform] = useState(releases[0]?.player?.[0]?.id ?? "");
  // platforms already loaded for the release in the player; the first one waits
  // for the page (DeferredIframe) until a person picks anything
  const [visited, setVisited] = useState<Set<string>>(() => new Set([platform]));
  const [touched, setTouched] = useState(false);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const release = releases[current];
  const sources = release?.player ?? [];
  const active = Math.max(0, sources.findIndex((s) => s.id === platform));

  const pickPlatform = (i: number) => {
    const id = sources[i].id;
    setPlatform(id);
    setVisited((v) => (v.has(id) ? v : new Set(v).add(id)));
    setTouched(true);
  };
  const pickRelease = (i: number) => {
    if (i === current) return;
    const next = releases[i].player ?? [];
    const id = next.some((s) => s.id === platform) ? platform : (next[0]?.id ?? "");
    setCurrent(i);
    setPlatform(id);
    setVisited(new Set([id]));
    setTouched(true);
  };
  // arrow keys move along the column, like any tab list
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (active + step + sources.length) % sources.length;
    pickPlatform(next);
    tabs.current[next]?.focus();
  };

  if (!release) return null;
  const lead = current === 0;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <p className="mb-1.5 font-mono text-xs text-foreground/60">{lead ? "latest release" : "now in the player"}</p>
        <p className="font-mono text-xl text-foreground/90 sm:text-2xl" aria-live="polite">
          {release.title}
        </p>
        <p className="mt-1 font-mono text-xs text-foreground/60">{facts(release)}</p>
        {release.tracks && release.tracks.length > 1 && (
          <ol className="mt-3 flex flex-wrap gap-x-5 gap-y-1 font-mono text-xs text-foreground/70">
            {release.tracks.map((t, i) => (
              <li key={t.title}>
                <span className="text-foreground/45">{i + 1}</span> {t.title}
                {t.length && <span className="text-foreground/45"> {t.length}</span>}
              </li>
            ))}
          </ol>
        )}
        {release.description && <p className="copy-sm mt-3 max-w-prose">{release.description}</p>}
      </div>

      {sources.length > 0 && (
        <div className="iri-cycle flex gap-3">
          <div role="tablist" aria-label="listen on" aria-orientation="vertical" onKeyDown={onKey} className="flex shrink-0 flex-col gap-2.5">
            {sources.map((s, i) => {
              const Icon = ICONS[s.id];
              const on = i === active;
              return (
                <button
                  key={s.id}
                  ref={(el) => {
                    tabs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`listen-${s.id}`}
                  aria-selected={on}
                  aria-controls={`listen-${s.id}-panel`}
                  tabIndex={on ? 0 : -1}
                  title={s.label}
                  onClick={() => pickPlatform(i)}
                  className="flex h-11 w-11 items-center justify-center rounded-full border transition-[background-color,border-color,box-shadow] duration-300 focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-white/60"
                  style={{
                    borderColor: on ? glow(IRIDESCENT, 0.55) : "rgba(255, 255, 255, 0.1)",
                    background: on ? glow(IRIDESCENT, 0.14) : "rgba(255, 255, 255, 0.02)",
                    boxShadow: on ? `0 0 14px -3px ${glow(IRIDESCENT, 0.45)}` : "none",
                  }}
                >
                  {Icon ? (
                    <Icon className="h-[18px] w-[18px]" style={{ color: on ? glow(IRIDESCENT, 0.95) : "rgba(255, 255, 255, 0.55)" }} aria-hidden />
                  ) : (
                    <span className="font-mono text-2xs">{s.label.slice(0, 2)}</span>
                  )}
                  <span className="sr-only">{s.label}</span>
                </button>
              );
            })}
          </div>

          <div className="relative min-w-0 flex-1 overflow-hidden rounded-xl" style={{ height: HEIGHT }}>
            {sources.map((s, i) => {
              const on = i === active;
              const props = {
                title: `${release.title} on ${s.label}`,
                width: "100%",
                height: HEIGHT,
                frameBorder: "0",
                allow: ALLOW,
                className: "absolute inset-0 block h-full w-full",
              } as const;
              return (
                <div
                  key={`${release.id}-${s.id}`}
                  role="tabpanel"
                  id={`listen-${s.id}-panel`}
                  aria-labelledby={`listen-${s.id}`}
                  hidden={!on}
                  className="absolute inset-0"
                >
                  {!visited.has(s.id) ? null : touched ? <iframe {...props} src={s.src} /> : <DeferredIframe {...props} src={s.src} />}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {releases.length > 1 && (
        <div>
          <p className="mb-3 font-mono text-xs text-foreground/60">all releases</p>
          <ol className="flex flex-col border-t border-white/10">
            {releases.map((r, i) => {
              const on = i === current;
              const playable = (r.player?.length ?? 0) > 0;
              const outbound = r.links[0];
              return (
                <li key={r.id} className="border-b border-white/10">
                  <div className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-baseline sm:gap-3">
                    {playable ? (
                      <button
                        type="button"
                        onClick={() => pickRelease(i)}
                        aria-pressed={on}
                        className="group flex min-w-0 flex-1 items-baseline gap-3 text-left focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-white/60"
                      >
                        <span aria-hidden className={`w-3 shrink-0 font-mono text-xs ${on ? "text-accent" : "text-foreground/40 group-hover:text-foreground/80"}`}>
                          {on ? "▸" : "▹"}
                        </span>
                        <span className={`min-w-0 font-mono text-sm sm:truncate ${on ? "text-foreground" : "text-foreground/80 group-hover:text-foreground"}`}>{r.title}</span>
                        <span className="sr-only">{on ? ", in the player" : ", load into the player"}</span>
                      </button>
                    ) : (
                      <a
                        href={outbound?.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex min-w-0 flex-1 items-baseline gap-3 focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-white/60"
                      >
                        <span aria-hidden className="w-3 shrink-0 font-mono text-xs text-foreground/40">↗</span>
                        <span className="min-w-0 font-mono text-sm text-foreground/80 sm:truncate group-hover:text-foreground">{r.title}</span>
                        <span className="sr-only">, on {outbound?.platform}</span>
                      </a>
                    )}
                    <span className="shrink-0 pl-6 font-mono text-2xs text-foreground/55 sm:pl-0 sm:text-xs">
                      {r.type} · {r.date}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </div>
  );
}
