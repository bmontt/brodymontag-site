// fm1: the detail page below the card copy. STE (docs/portfolio-style-plan.md §4).
// Facts checked 2026-12-07 against fm1-web@45588fa (public, bmontt/fm1-web, main):
// README.md, tui.html, about.html, NOTICE, index.html (the footer note),
// js/app.js (the flow, the name of a snapshot), js/snap.js (the helper, the
// fingerprint), js/store.js, js/device.js (the package checks), js/sim.js,
// tests/run.js and data/catalog.json (the counts of firmwares). The tests ran
// again for this page on 2026-12-07 (deno 2.7.7): 26 passed, 0 failed. No test
// ran on a real FM-1. brodymontag.com/fm1 is not live yet (the rewrites wait in
// pull request 13), so the links go to GitHub Pages.

import type { DetailDoc } from "./types";

const doc: DetailDoc = {
  key: "fm1",
  kind: "project",
  updated: "2026-12-07",
  sections: [
    {
      heading: "how it works",
      blocks: [
        {
          id: "how",
          type: "prose",
          text: "The page asks the browser for MIDI access with SysEx. It reads the identity of the firmware on the unit and finds that identity in its list. The flow has six steps: connect, identify, choose, get ready, install and check.",
        },
        {
          id: "how-2",
          type: "prose",
          text: "The list holds 24 firmwares. The page hosts 21 of them, each as the unchanged release file of a project with an open licence. For the firmware of M-VAVE and for Baud Girl FM-1+VA, the user gives the page a file or uses the installer of the maker.",
        },
        {
          id: "how-3",
          type: "prose",
          text: "Before an install, the page checks the size, the SHA-256 and the identity of the package. It writes only after the user confirms each line of a \"get ready\" list. The install goes through the update route of the firmware, with the protocol of the updater of M-VAVE. Then the page reads the identity again and compares it with the package.",
        },
        {
          id: "how-4",
          type: "prose",
          text: "Before a switch, the page can save a snapshot of the whole unit, which is 1 MiB. A firmware cannot read its own flash for the page, so the page starts a helper from M-Flasher. The firmware stores the helper, about 8 KiB, through its own update route and restarts. The helper runs from RAM and reads the whole flash. The page compares the read with a CRC-32 that the unit computes, and the snapshot stays in IndexedDB in the browser.",
        },
        {
          id: "how-5",
          type: "prose",
          text: "A later switch back can put that snapshot on the unit again, with the presets in it. The page can also give a snapshot as two files, in the form of an M-Flasher backup.",
        },
        {
          id: "how-6",
          type: "prose",
          text: "A Mac tool in the same repository is the same picker in the Terminal, on top of M-Flasher. It talks to the FM-1 in download mode, so it also works when the page cannot reach the unit. A switch saves the whole flash as files, and a switch back restores it.",
        },
        {
          id: "flow",
          type: "diagram",
          caption: "figure 1 · from the connection to the check of the identity",
          alt: "The page connects over Web MIDI and reads the identity of the firmware. The user chooses a firmware and confirms the get ready list. If the user selects a snapshot, a helper reads the whole unit, and the snapshot goes to the browser. A fresh install goes through the update route. A switch back writes a snapshot through the helper. Then the page reads the identity again.",
          mermaid: `flowchart TD
  A[connect over Web MIDI] --> B[read the identity of the firmware]
  B --> C[choose a firmware from the list]
  C --> D[get ready list and one button]
  D --> E[helper reads the whole unit]
  E --> F[snapshot in the browser, with a name from its fingerprint]
  D --> G[fresh install through the update route]
  E --> G
  F --> H[switch back, the helper writes a snapshot]
  G --> I[read the identity again]
  H --> I`,
        },
      ],
    },
    {
      heading: "decisions",
      blocks: [
        {
          id: "fingerprint",
          type: "decision",
          title: "A snapshot gets its name from the firmware in it",
          status: "accepted",
          date: "2026-12-07",
          context: "Six firmwares in the list answer with the same identity, FM-1_900. The answer of the user can be wrong, and a snapshot with a wrong name could go back on the unit.",
          decision: "The page makes a fingerprint of a snapshot: the name, the length and a CRC-32 of each firmware file in it. A package gives the same fingerprint for the firmware that it installs, so the page compares the two. The 16-bit checksums in the file table are not enough, because Melodee and CoralFlower share them.",
          cost: [
            "A snapshot that matches none of the possible packages gets no name, and a switch does not put it back.",
            "For a firmware with no package on the page, the page cannot confirm the name. The \"get ready\" list then says so.",
          ],
        },
        {
          id: "helper",
          type: "decision",
          title: "The helper only reads before a fresh install",
          status: "accepted",
          date: "2026-12-07",
          context: "M-Flasher calls its web library and its helper experimental. A helper write that stops in the middle can leave a unit that needs M-Flasher in download mode.",
          decision: "Before a fresh install, the helper only reads. The install goes through the normal update route, which can continue after a stop. Only \"put a snapshot back\" writes through the helper, and the unit checks the whole image before it erases.",
          cost: [
            "The start of the helper stores about 8 KiB on the unit through the update route.",
            "A switch back with presets keeps the risk of the helper write.",
            "After a helper write that stopped, the page continues only from its error sheet. After a reload, it does not find a unit that still runs the helper.",
          ],
        },
        {
          id: "sim",
          type: "decision",
          title: "A simulated FM-1 for the demo and the tests",
          status: "accepted",
          date: "2026-12-07",
          context: "A firmware install changes a device. The demo and the tests must show each step, and they must not open a real MIDI port.",
          decision: "js/sim.js is a simulated FM-1 behind the Web MIDI interface. It follows the update protocol, and it holds a 1 MiB flash and the commands of the helper. The demo mode and the tests run on it with the real packages.",
          cost: [
            "The simulated helper follows the code of M-Flasher as I read it, not a real helper.",
            "A pass on the simulated FM-1 proves nothing about a real unit.",
          ],
        },
        {
          id: "licence",
          type: "decision",
          title: "A repository of its own, under GPL-3.0-only",
          status: "accepted",
          date: "2026-12-07",
          context: "The update engine comes from the web installer of X0X, a fork of Felucca, and it is GPL-3.0-only. The snapshot library from M-Flasher is MIT.",
          decision: "The page and the Mac tool are GPL-3.0-only, in a public repository of their own. The page is a static site on GitHub Pages. Its code stays out of the repository of this site.",
          cost: ["This site needs two rewrites to show the page at brodymontag.com/fm1. That change waits in an open pull request."],
        },
      ],
    },
    {
      heading: "results",
      blocks: [
        {
          id: "tests",
          type: "table",
          columns: ["figure", "kind", "value"],
          rows: [
            ["tests that pass on the simulated FM-1, with no browser and no unit", "measured", "26 of 26"],
            ["firmwares in the list", "measured", "24"],
            ["hosted firmwares, each with its own fingerprint", "measured", "21"],
            ["firmwares that share the identity FM-1_900", "measured", "6"],
            ["tests on a real FM-1", "measured", "0"],
          ],
          method: "deno run --allow-read tests/run.js at 45588fa, with deno 2.7.7. The unit in each test is js/sim.js, and no test opens a real MIDI port. The counts of firmwares come from data/catalog.json, and one test confirms the 21 different fingerprints.",
          asOf: "2026-12-07",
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
            "No test ran on a real FM-1. The footer of the page says so.",
            "The page needs Chrome or Edge on a computer and a firmware that runs. It does not reach a unit in download mode, and it does not install a bootloader.",
            "Snapshots are experimental. They stay in one browser, and the browser can clear its storage.",
            "A firmware can refuse the helper. Then the page installs with no snapshot, and the unit can lose the presets of the old firmware.",
            "The Mac tool ran its switch steps on one FM-1 before it moved into this repository. The copy here ran only with a simulated M-Flasher.",
            "The project is not affiliated with M-VAVE. A firmware install changes the device, at the risk of the user.",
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
            "Done by 2026-12-07: the page, the Mac tool, the simulated FM-1 and 26 tests, in a public repository.",
            "Done: the page is public on GitHub Pages. Its footer says that no test ran on a real unit.",
            "Next: a test on a real FM-1.",
            "Next: the page at brodymontag.com/fm1. The pull request with the two rewrites is open.",
            "Known gap: after a reload, the page does not find a unit that still runs the helper.",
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
            { label: "the page", href: "https://bmontt.github.io/fm1-web/" },
            { label: "the demo on a simulated FM-1", href: "https://bmontt.github.io/fm1-web/?demo" },
            { label: "the source at 45588fa", href: "https://github.com/bmontt/fm1-web/tree/45588fa11a5a182cbd7452dbbaabdaf0eea35dfa" },
            { label: "the tests at 45588fa (tests/run.js)", href: "https://github.com/bmontt/fm1-web/blob/45588fa11a5a182cbd7452dbbaabdaf0eea35dfa/tests/run.js" },
            { label: "sources and licences of the firmwares", href: "https://bmontt.github.io/fm1-web/about.html" },
          ],
        },
      ],
    },
  ],
};

export default doc;
