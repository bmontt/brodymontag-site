// fm1-drum: the detail page below the card copy. STE (docs/portfolio-style-plan.md §4).
// Facts checked 2026-12-09 against fm1-drum@9b4f357 (public, bmontt/fm1-drum, main, the
// only commit; the tag v0.1.0 points at it): README.md, docs/DESIGN.md (sections 2, 4, 6, 7, 9),
// firmware/src/app/flashmap.h, and the release notes of the pre-release v0.1.0 (gh release view).
// Measured on 2026-12-09 on the Mac: ./build.sh (51 tests passed, 0 failed) and
// python3 tools/check_image.py build/fm1-drum.fwsc --app build/fm1-drum-app.bin (69 passed,
// 0 failed). The files in build/ come from the device build of 2026-12-07: the package has
// 609,682 bytes and the SHA-256 of the release file, the app image has 234,388 bytes. The sizes
// of RAM and of the pool are the figures of docs/DESIGN.md section 6 (reported, the link of
// 2026-12-07). The run on a real unit is the word of the README and of the release notes.
// The page of the switcher lists FM-1 Drum since fm1-web@087882d.

import type { DetailDoc } from "./types";

const REPO = "https://github.com/bmontt/fm1-drum";
const AT = "9b4f357f10e57cde03344e2ecef168ed02956595";

const doc: DetailDoc = {
  key: "fm1-drum",
  kind: "project",
  updated: "2026-12-09",
  sections: [
    {
      heading: "how it works",
      blocks: [
        {
          id: "how",
          type: "prose",
          text: "FM-1 Drum is a firmware for the M-VAVE FM-1. It is a drum sequencer that plays samples, with eight sample lanes. It is a fork of X0X by Charles Vestal, and X0X is a fork of Felucca. The licence is GPL-3.0-only.",
        },
        {
          id: "how-2",
          type: "prose",
          text: "A lane plays one sample. The sample is a factory sound or a sample from an upload slot. The factory kit has 11 sounds. A sample is 22,050 Hz, mono, IMA ADPCM, with 4 bits for each sample. The script tools/upload_kit.py loads WAV files into a slot.",
        },
        {
          id: "how-3",
          type: "prose",
          text: "Each lane has its own filter, drive, crush and pan, and two sends. The audio goes from the lanes to the reverb and the delay, then to the master, then through the punch-in effect to the output. The resampler records the output after the punch-in effect and before the MASTER knob, and it stores the take in slot R.",
        },
        {
          id: "how-4",
          type: "prose",
          text: "The sequencer has 64 steps. It has chance and cycle conditions, step locks, motion, a song mode, ratchets of 2 to 4 hits and a Euclidean fill. The punch-in effects play while a key is held: stutter, half speed, reverse and tape stop. The engine runs on one core.",
        },
        {
          id: "how-5",
          type: "prose",
          text: "The command ./build.sh builds a host simulator and runs the unit tests and the scripted scenarios. The simulator runs the same app on a 1 MiB flash image. The command ./build_device.sh makes the package in a container without network, and it does not touch an FM-1.",
        },
        {
          id: "flow",
          type: "diagram",
          caption: "figure 1 · the audio path and the flash map check",
          alt: "Eight sample lanes feed the reverb and delay sends, then the master, then the punch-in effect, then the output. The resampler records the output and stores a take in slot R. Each flash write in the storage, the upload and the resampler first asks the flash map.",
          mermaid: `flowchart LR
  A[8 sample lanes] --> B[reverb and delay sends]
  B --> C[master]
  C --> D[punch-in effect]
  D --> E[output]
  D --> F[resampler]
  F --> G[take in slot R]
  G --> A
  H[upload tool] --> I[slots A, B, C]
  I --> A
  G -. asks .-> M{flash map}
  I -. asks .-> M
  J[storage of the project] -. asks .-> M`,
        },
        {
          id: "flash-map",
          type: "code",
          excerpt: "fm1-drum/flash-map",
          lang: "c",
          caption: "firmware/src/app/flashmap.h, lines 10-27: the map in the header comment",
        },
        {
          id: "flash-check",
          type: "code",
          excerpt: "fm1-drum/flash-check",
          lang: "c",
          caption: "firmware/src/app/flashmap.h, lines 50-54: the check as a macro",
        },
      ],
    },
    {
      heading: "decisions",
      blocks: [
        {
          id: "map",
          type: "decision",
          title: "One list decides what the firmware may write",
          status: "accepted",
          date: "2026-12-07",
          context: "The flash of the FM-1 is 1 MiB. Three regions must stay safe from the storage and the samples. They are the app slot, the area of the update loader and the sector of the chip.",
          decision: "flashmap.h is the only list of the regions that a write may touch. The storage hooks, the sample upload and the resampler ask fmap_store_ok or fmap_sample_ok before each erase and each program. A range that starts or ends outside a region is refused whole. Each scenario of the simulator ends with the line expect flashbad 0.",
          cost: [
            "Only ota.c, the update code from Felucca, writes the area of the update loader. It has its own range check outside this map.",
            "This firmware does not read the data of another firmware in the storage regions. The first start uses the factory kit and writes its own objects at the first save.",
          ],
        },
        {
          id: "macro",
          type: "decision",
          title: "The last range check is a macro",
          status: "accepted",
          date: "2026-12-07",
          context: "The flash driver runs from RAM while the flash is off. A call from that code into the flash fails. The first link for the device found such a call.",
          decision: "The check is the macro FMAP_WRITE_OK, and the driver uses it. The build fails if RAM code calls into the flash.",
          cost: [
            "The macro evaluates its arguments more than once, so a caller must pass plain values.",
          ],
        },
        {
          id: "delay",
          type: "decision",
          title: "A delay line of 1.36 s, not 2 s",
          status: "accepted",
          date: "2026-12-07",
          context: "The pool of RAM is the tight resource. Without a cut it needed 389,591 B of 344,064 B, which is 113 percent.",
          decision: "The delay line holds 60,000 samples, which is 1.36 s. X0X uses 88,200 samples, which is 2 s.",
          cost: [
            "A delay division that is longer than the line plays at half its length. This happens for the division 1/2 under 89 BPM.",
            "A line of 2 s needs a smaller punch-in ring or a smaller undo memory.",
          ],
        },
        {
          id: "decor",
          type: "decision",
          title: "Glyphs only where nothing has a function",
          status: "accepted",
          date: "2026-12-07",
          context: "The first version drew each control as glyph cells. That was hard to read and to use.",
          decision: "Each control and each value is a solid shape. A decoration in ASCII glyphs sits only where nothing has a function. The setting GLO > DECOR: OFF removes it, and the golden images keep the plain screen unchanged, pixel for pixel.",
          cost: [
            "The decoration costs 3,764 B of flash and 2,784 B of RAM, and nothing of the pool (reported in docs/DESIGN.md).",
            "The setting GLO > MOTION: OFF stops the motion of the screen change.",
          ],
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
            ["tests that pass on the host simulator", "measured", "51 of 51"],
            ["checks of the device image that pass, with no FM-1", "measured", "69 of 69"],
            ["size of the package, equal to the release file", "measured", "609,682 B"],
            ["size of the app image, in a slot of 581,564 B", "measured", "234,388 B"],
            ["RAM for .data and .bss, in a region of 98,304 B", "reported", "76,468 B"],
            ["real FM-1 units that ran the firmware", "reported", "1"],
          ],
          method: "./build.sh at 9b4f357 gives the line \"fm1-drum tests: 51 passed, 0 failed\". The command python3 tools/check_image.py build/fm1-drum.fwsc --app build/fm1-drum-app.bin gives \"image checks: 69 passed, 0 failed\". The README names 72 checks, because three more need the X0X 1.3.1 package, which I did not use. The sizes are the sizes of the files in build/ from the device build of 2026-12-07. The SHA-256 of the package equals the one of the release file. The RAM figure and the run on a real unit come from docs/DESIGN.md and from the README, and I did not measure them again.",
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
            "The factory samples are weak. The first test on a real unit found that the firmware worked well, but the samples were weak.",
            "One real FM-1 ran it, a unit with the new flash chip. A real unit did not test the old flash chip, the store of takes in slot R, or the CPU load with all effects on.",
            "No check without a device can show if the image starts. No such check shows the sound, the load of the CPU, the screen, the panel, USB or the flash speed.",
            "The pool has 10,868 B spare (reported in docs/DESIGN.md). The build fails under 8,192 B spare, so a larger factory kit or a longer delay needs a cut elsewhere.",
            "The release is a first test release. Keep a way back before an install: a snapshot of the current firmware, and m-bootloader if you can.",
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
            "Done 2026-12-07: the first install on one real FM-1 passed. USB shows audio and MIDI only, and the sequencer and the sample lanes work.",
            "Done 2026-12-07: the repository is public, and the pre-release v0.1.0 holds the package that ran on the unit.",
            "Done 2026-12-07: the firmware switcher at brodymontag.com/fm1 lists FM-1 Drum (fm1-web commit 087882d).",
            "Open: the factory samples. The README names two candidates: better render settings or new recordings for the kit, and a check of the ADPCM loss on short transients.",
            "Not tested on a real unit: the old flash chip, the store of takes in slot R, and the CPU load with all effects on.",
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
            { label: "the source at 9b4f357", href: `${REPO}/tree/${AT}` },
            { label: "the README at 9b4f357", href: `${REPO}/blob/${AT}/README.md` },
            { label: "the design notes at 9b4f357 (docs/DESIGN.md)", href: `${REPO}/blob/${AT}/docs/DESIGN.md` },
            { label: "the flash map at 9b4f357 (flashmap.h)", href: `${REPO}/blob/${AT}/firmware/src/app/flashmap.h` },
            { label: "the pre-release v0.1.0", href: `${REPO}/releases/tag/v0.1.0` },
            { label: "the firmware switcher", href: "https://www.brodymontag.com/fm1" },
          ],
        },
      ],
    },
  ],
};

export default doc;
