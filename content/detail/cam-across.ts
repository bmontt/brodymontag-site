// cam-across: the detail page below the card copy. STE (docs/portfolio-style-plan.md §4).
// Facts checked 2026-12-09 against cam-across@d785e7e (public, bmontt/cam-across, origin/main):
// README.md, docs/adr-log.md (entries of 2026-11-27 to 2026-12-01), data/config.json,
// scripts/lib/puzzle.js, scripts/lib/grid.js, scripts/lint-random.js, public/js/sync.js,
// test/palette.test.js, .github/workflows/ci.yml.
// Measured on 2026-12-09 on the Mac, in a copy of d785e7e made with git archive (Node v25.7.0;
// CI uses Node 22): npm test (tests 266, pass 266, fail 0) and npm run build ("verified 365
// puzzles (2026-12-25 … 2027-12-24)"). The count of 365 files, 10 patterns and 38 palettes comes
// from ls and from the exports of grid.js and palette.js. The bank has 10,659 entries (the length
// of the array in data/banks/cam-bank-v1/words.json). The CI run is the run of GitHub, not mine.
// The smoke test (headless Chrome) ran only in CI. No person tested a real Google sign-in.
// GET https://camacross.dev/api/config answered "enabled": true on 2026-12-09.

import type { DetailDoc } from "./types";

const REPO = "https://github.com/bmontt/cam-across";
const AT = "d785e7e13c14cc51a47a18845f2da26a0672462c";

const doc: DetailDoc = {
  key: "cam-across",
  kind: "project",
  updated: "2026-12-09",
  sections: [
    {
      heading: "how it works",
      blocks: [
        {
          id: "how",
          type: "prose",
          text: "Cam Across is a daily 5x5 crossword. I made it as a gift. A build script made 365 puzzles, from 2026-12-25 to 2027-12-24. The site is static, and the browser only reads the puzzle files.",
        },
        {
          id: "how-2",
          type: "prose",
          text: "The generator is a pure function of the date and of the earlier puzzles. The date seeds the random numbers. For each date, the build makes 64 candidates. Each candidate uses one of 10 grid patterns and a fill search of 4,000 nodes at most. Quality gates remove weak candidates, and the build keeps the one with the highest difficulty score.",
        },
        {
          id: "how-3",
          type: "prose",
          text: "A second program checks each puzzle on its own. The command npm run build makes every date again and compares it with the file, byte for byte. The pages need no server. The optional sign-in uses three Vercel Functions to save progress.",
        },
        {
          id: "flow",
          type: "diagram",
          caption: "figure 1 · the build of one daily puzzle",
          alt: "The date and the earlier puzzles give the plan and the history. The build makes 64 candidates. Each candidate fills a grid with at most 4,000 nodes and passes the quality gates or is dropped. The candidate with the highest difficulty score becomes the puzzle file. A validator checks the file, and the manifest records its score and sha256.",
          mermaid: `flowchart TD
  D[date] --> P[plan]
  H[earlier puzzles] --> R[history rules]
  P --> C[64 candidates]
  R --> C
  C --> F[fill, 4,000 nodes at most]
  F --> G{quality gates}
  G -- fail --> X[dropped]
  G -- pass --> S[difficulty score]
  S --> B[highest score]
  B --> J[puzzle file]
  J --> V[validator]
  V --> M[manifest with sha256]`,
        },
        {
          id: "select",
          type: "code",
          excerpt: "cam-across/select-candidate",
          lang: "js",
          caption: "scripts/lib/puzzle.js, lines 84-102: the choice of one candidate",
        },
      ],
    },
    {
      heading: "decisions",
      blocks: [
        {
          id: "hardest",
          type: "decision",
          title: "The hardest candidate that passes the gates",
          status: "accepted",
          date: "2026-12-01",
          context: "Each date has 64 candidates. A rule is necessary to pick one of them.",
          decision: "The gates remove junk fill, duplicate answers, a clue that contains another answer, and more than one name, abbreviation or foreign word. The build keeps the candidate with the highest difficulty score. A tie goes to more on-flavour entries, then to the lower candidate number.",
          cost: [
            "The score is 80 percent the mean familiarity tier of the answers and 20 percent how open the grid is. It is a model of difficulty, and I did not check it against the times of real solvers.",
            "Every puzzle is 5x5. The ADR log records that a 7x7 grid with blocks only in the corners filled too rarely.",
          ],
        },
        {
          id: "history",
          type: "decision",
          title: "A puzzle depends on the puzzles before it",
          status: "accepted",
          date: "2026-12-01",
          context: "The preference for hard puzzles gave the same answers again and again. Two Fridays a week apart had the same grid.",
          decision: "An answer does not come back within 120 days. A puzzle shares fewer than 3 answers with any earlier puzzle. The build makes the dates in order, and the verify command makes each date from the files before it.",
          cost: [
            "To change a date that is not out yet, I must delete its file and every later file, then run the generator again.",
            "A date that is already in the manifest keeps the bank that it shipped with.",
          ],
        },
        {
          id: "nodes",
          type: "decision",
          title: "Node counts, not time",
          status: "accepted",
          date: "2026-11-30",
          context: "The build must give the same bytes on every machine. A search that stops at a time limit can give a different result on a slow machine.",
          decision: "Every search stops at a count of nodes. The script lint-random.js fails the build if the generator code uses Math.random, Date.now or another clock.",
          cost: [
            "The lint reads lines of text, and it does not follow the code. It checks the generator files only.",
          ],
        },
        {
          id: "lint",
          type: "code",
          excerpt: "cam-across/lint-random",
          lang: "js",
          caption: "scripts/lint-random.js, lines 6-14: the banned calls and the check",
        },
        {
          id: "accounts",
          type: "decision",
          title: "Optional sign-in with no library",
          status: "accepted",
          date: "2026-12-01",
          context: "Progress lives in the local storage of one browser. A person who changes device loses it.",
          decision: "Sign-in is optional. Google gives the identity, and three functions in api/ check the token with Web Crypto and keep one document for each person. One pure file, public/js/sync.js, merges two documents, and the browser and the server both import it. A whole state wins for each date: a solved state beats an unsolved one, and the later change wins among unsolved states.",
          cost: [
            "The statement \"no server at runtime\" now holds for play only. Sync needs a Google client, a session secret and an Upstash Redis database.",
            "A whole state wins, so letters from two devices are never mixed for one date.",
          ],
        },
        {
          id: "merge",
          type: "code",
          excerpt: "cam-across/merge-order",
          lang: "js",
          caption: "public/js/sync.js, lines 86-109: the order of two states and the join by date",
        },
      ],
    },
    {
      heading: "results",
      blocks: [
        {
          id: "results",
          type: "table",
          columns: ["figure", "kind", "value"],
          rows: [
            ["tests that pass", "measured", "266 of 266"],
            ["puzzles that npm run build made again and found equal to their files", "measured", "365 of 365"],
            ["puzzle files in public/puzzles, from 2026-12-25 to 2027-12-24", "measured", "365"],
            ["grid patterns", "measured", "10"],
            ["palettes, each with a scene", "measured", "38"],
            ["entries in the bank cam-bank-v1", "measured", "10,659"],
            ["GitHub CI run at d785e7e (tests, build, browser smoke test)", "reported", "passed on 2026-12-02"],
          ],
          method: "I ran npm test in a copy of d785e7e on 2026-12-09, with Node v25.7.0. The last lines were \"tests 266\", \"pass 266\" and \"fail 0\". I ran npm run build in the same copy. It printed \"verified 365 puzzles (2026-12-25 … 2027-12-24)\". The counts of files, patterns and palettes come from ls and from the exports PATTERNS and PALETTE_IDS. The bank count is the length of the array in words.json. The CI figure is the result of GitHub run 46909536039, and I did not run the browser smoke test.",
          asOf: "2026-12-09",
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
            "No person tested a real Google sign-in yet. The tests call the functions with fake requests and a key pair that the test makes.",
            "An AI model drafted the clues of the bank, and machine checks validated them. The repository does not show a full human review of the clues.",
            "The difficulty score is a formula. I did not check it against the times of real solvers.",
            "Every puzzle is 5x5. A larger grid needs blocks inside the grid or a larger bank.",
            "The browser smoke test ran in CI only. I ran the other checks on one Mac.",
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
            "Done 2026-12-01: the generator makes all 365 dates, and the colour palettes and scenes are in the site.",
            "Done 2026-12-02: the optional sign-in and the privacy page are in the repository, and the CI run at the latest commit passed.",
            "Checked 2026-12-09: the site answers, and GET /api/config shows that the sync is on.",
            "Next: the first puzzle opens on 2026-12-25. Each later date opens on its day, in New York time.",
            "Open: a person must test a real Google sign-in on two devices.",
          ],
        },
      ],
    },
    {
      heading: "proof",
      blocks: [
        {
          id: "proof",
          type: "links",
          items: [
            { label: "the site", href: "https://camacross.dev" },
            { label: "the source at d785e7e", href: `${REPO}/tree/${AT}` },
            { label: "the README at d785e7e", href: `${REPO}/blob/${AT}/README.md` },
            { label: "the decision log at d785e7e (docs/adr-log.md)", href: `${REPO}/blob/${AT}/docs/adr-log.md` },
            { label: "the CI workflow at d785e7e", href: `${REPO}/blob/${AT}/.github/workflows/ci.yml` },
            { label: "the CI run at d785e7e", href: `${REPO}/actions/runs/46909536039` },
          ],
        },
      ],
    },
  ],
};

export default doc;
