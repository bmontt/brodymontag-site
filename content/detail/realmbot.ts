// realmbot: the detail page below the card copy. STE (docs/portfolio-style-plan.md §4).
// Facts checked 2026-10-20 against realmbot@5ad9543 (docs/adr 0002 and 0006,
// decisions/*.yaml, packages/rb-brain arbiter, governor and gate,
// docs/research/threshold-tuning.md, docs/plan §M1) and the vault note
// Coding/Projects/realmbot.md (the soak, the test count).
// Facts added 2026-12-09 against realmbot@ab651d2 (branch robust-phase-a, the last commit,
// 2026-10-22; main is still 5ad9543): docs/research/kev-spike.md, docs/research/
// soak-s2-2026-10-22.md, docs/plan/robust-natural-plan.md (finding E1, stories R1 R2 R10),
// packages/rb-runtime/src/rb_runtime/supervisor.py, commits cb5dd21, 08cc13b, 0987b20, and
// a `pytest -q` run in the project venv on 2026-12-09 (3,274 passed, 3 skipped, 1 xfailed). The excerpts stay pinned at 5ad9543.
// The repo is private: excerpts show text only.

import type { DetailDoc } from "./types";

const doc: DetailDoc = {
  key: "realmbot",
  kind: "project",
  updated: "2026-12-09",
  sections: [
    {
      heading: "how it works",
      blocks: [
        {
          id: "figure",
          type: "figure",
          name: "realmbot",
          caption: "figure 1 · a tick, and who owns it · schematic",
          alt: "Server ticks pass along a track. Deterministic code answers every tick. About once a second, the model picks a mode, and the heuristic answers when the model is late, unsure or down.",
        },
        {
          id: "how",
          type: "prose",
          text: "The bot splits control into layers. The reflex layer runs on every server tick in deterministic code: safety checks, dodges, paths and the mode executors. The protocol layer sends every required reply. The tactical layer asks the decision model, about once a second, which of seven modes to run.",
        },
        {
          id: "how-2",
          type: "prose",
          text: "Each question comes from a versioned YAML spec, with its options and its thresholds. The arbiter takes the model's mode only if the answer is fresh and sure enough. Otherwise the heuristic answers. A token-bucket governor paces the calls under Jev's limit of 1,200 requests a minute for each key.",
        },
        {
          id: "how-3",
          type: "prose",
          text: "A supervisor owns one bot. Each login makes a new connection. If a connection ends, a table of failure classes picks the next step. The steps are a retry after a wait, a login probe, a new character after a death, and a park. A bot that reaches its retry limit parks, and the process exits with a report.",
        },
        {
          id: "flow",
          type: "diagram",
          caption: "figure 2 · the layers and the arbiter",
          alt: "Packets go to the protocol layer. It feeds the reflex layer on every tick and the decision loop about once a second. The model and the heuristic both answer, and the arbiter picks the mode that the reflex layer runs.",
          mermaid: `flowchart TD
  A[game server] -->|packets| B[protocol layer]
  B -->|every tick| C[reflex layer]
  B -->|about 1 Hz| D[decision loop]
  D -->|governor| E[decision model]
  D --> F[heuristic]
  E --> G[arbiter]
  F --> G
  G -->|mode| C`,
        },
        {
          id: "arbiter",
          type: "code",
          caption: "the arbiter: safety first, then the model only if it is fresh and sure",
          excerpt: "realmbot/arbiter-select",
          lang: "python",
          highlight: [215, 216],
        },
      ],
    },
    {
      heading: "decisions",
      blocks: [
        {
          id: "layers",
          type: "decision",
          title: "The model picks only the mode",
          status: "accepted",
          date: "2026-09-23",
          context: "Jev answers in 70 to 500 ms. That is longer than a server tick, and some packets need a reply on time.",
          decision: "Jev answers only in the tactical layer and picks one of seven modes. Deterministic reflex code carries the mode out, and a safety check always overrides it.",
          cost: ["The arbiter needs TTL and hysteresis rules, so that a stale or weak answer does not reach the reflex layer."],
        },
        {
          id: "kev",
          type: "decision",
          title: "Kev stands in for Jev, and the heuristic keeps control",
          status: "accepted",
          date: "2026-10-20",
          context: "Jev access did not come. The earlier test double matched the expected answer on 1 of 10 seed scenarios.",
          decision: "Kev-0.8B runs on the laptop behind the same client code as Jev, and behind every fallback. It exercises the real client path. It decides nothing.",
          cost: ["Kev-0.8B matches the expected answer on 2 of 10 seed scenarios, and each of its mode answers falls back. Kev-4B needs 15.44 GiB to load. After about 25 minutes on a 24 GB laptop, it gave no answer, because the laptop used swap memory."],
        },
        {
          id: "supervisor",
          type: "decision",
          title: "A supervisor owns the restart policy",
          status: "accepted",
          date: "2026-10-21",
          context: "Nothing restarted a bot. Any disconnect ended the run, and a death or a silent connection had no handler.",
          decision: "A supervisor makes a new connection for each login and picks the next step from a table by failure class. Each class has a retry limit. When the limit is reached, the bot parks.",
          cost: ["A park needs a person to read the report. A sleep of the host counts as a network failure, so a laptop on battery can park a bot."],
        },
        {
          id: "mode-spec",
          type: "code",
          caption: "the mode question: seven options and their harness",
          excerpt: "realmbot/mode-spec",
          lang: "yaml",
        },
        {
          id: "heuristic",
          type: "decision",
          title: "A heuristic first, and as the fallback for every call",
          status: "accepted",
          date: "2026-09-23",
          context: "Jev was in early access, with self-reported benchmarks. Without a control group, no test can show that the model helps.",
          decision: "A rule-based heuristic answers each question behind the same interface as the model. It answers when the model times out, is unsure, returns a 429 or has an open circuit breaker. It is also the control group.",
          cost: ["Each question needs a heuristic rule and a model spec, which is about twice the work."],
        },
        {
          id: "tuning",
          type: "decision",
          title: "The danger threshold comes from a reliability curve, not a guess",
          status: "accepted",
          date: "2026-10-01",
          context: "The first thresholds in the specs were placeholders.",
          decision: "A sweep over out-of-fold predictions picked the danger threshold and its hysteresis margin: 0.30 and 0.24. The mode question still uses placeholders.",
          cost: ["0.30 is the lowest point of the sweep, and any threshold from 0.30 to 0.45 scores about the same. The sweep used the stand-in tabular model."],
        },
        {
          id: "danger-spec",
          type: "code",
          caption: "the danger spec after the sweep",
          excerpt: "realmbot/danger-harness",
          lang: "yaml",
          highlight: [21, 22],
        },
      ],
    },
    {
      heading: "results",
      blocks: [
        {
          id: "figures",
          type: "table",
          columns: ["figure", "kind", "value"],
          rows: [
            ["soak against the local server", "measured", "60 min, 0 disconnects"],
            ["server ticks answered, NEWTICK → MOVE", "measured", "17,997"],
            ["PING → PONG replies", "measured", "1,200"],
            ["decode errors", "measured", "0"],
            ["danger accuracy with fallback, threshold 0.55 → 0.30", "measured", "0.527 → 0.591"],
            ["danger coverage, same change", "measured", "0.48 → 1.00"],
          ],
          method: "soak: 3,600 s against a local zig server on 2026-09-24. Danger: 4,455 out-of-fold rows from 57 episodes, scored with the stand-in tabular model.",
          asOf: "2026-10-01",
        },
        {
          id: "later",
          type: "table",
          columns: ["figure", "kind", "value"],
          rows: [
            ["seed scenarios with the expected answer: Kev-0.8B, then Kev-4B, then the heuristic", "measured", "2, 1 and 8 of 10"],
            ["answer time of Kev-0.8B for a new state, p50 and p95", "measured", "132 ms and 188 ms"],
            ["answer time of Kev-4B, p95", "measured", "1,262 to 2,481 ms"],
            ["soak S2: injected faults that the bot recovered from", "measured", "5 of 5"],
            ["soak S2: time to get back in the world, shortest to longest", "measured", "0 s to 60.1 s"],
          ],
          method: "Kev: ten seed scenarios with a fixed expected answer, run on a 24 GB laptop on 2026-10-20 (docs/research/kev-spike.md at ab651d2). The times are end to end through the Jev client code. Soak S2: a 4-hour run against the local server on 2026-10-22. Five faults went in during the first three hours. They were two pauses of the server, a restart of the server, a death and a restart of Redis. The laptop then slept on battery, so the run is not valid as a whole.",
          asOf: "2026-10-22",
        },
      ],
    },
    {
      heading: "limits",
      blocks: [
        {
          id: "limits",
          type: "callout",
          kind: "limits",
          items: [
            "Every test used stand-ins. Jev itself never answered a question.",
            "The repository holds no soak result from after the fixes of 2026-10-22. The first S2 run is not valid, because the laptop slept.",
            "The Kev figures come from ten seed scenarios. They show that Kev does not decide well here, not how Jev would.",
            "The data for the sweep holds only Wizard rows from the Nexus and the Vault.",
            "The soak tested the protocol and the replies for one hour. It did not test play.",
            "No live A/B test compares the model with the heuristic yet.",
            "The danger gain is 6.4 points, with a 95% interval of 1.2 to 11.0. One of five folds shows a loss.",
          ],
        },
      ],
    },
    {
      heading: "status and next",
      blocks: [
        {
          id: "status",
          type: "callout",
          kind: "status",
          items: [
            "Done: the protocol, the reflex layer, the arbiter, the action gate, the governor and the evals, with 2,025 tests (2026-10-01).",
            "Done by 2026-10-22: the Kev stand-in, the supervisor, the watchdogs, a fault proxy for tests and the soak S1. In a pytest run on 2026-12-09, 3,274 tests passed, 3 were skipped and 1 failed as expected.",
            "Blocked: no access to Jev. Paused since 2026-10-22, the day of the last commit. The work after 2026-10-01 is on branches that are not merged into main.",
            "Next: a valid S2 soak on mains power, then the live A/B test against the heuristic, then runs with more than one bot.",
          ],
        },
      ],
    },
  ],
};

export default doc;
