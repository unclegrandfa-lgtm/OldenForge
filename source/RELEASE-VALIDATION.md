# OldenForge 1.12.6 verification

- 213 Node.js tests, including the 19-hydra execution threshold, wounded stacks, repeated attacks, progression from 1 to 50 for all 108 heroes, talent offers, stance deltas, conditional laws, spells, equipment and sets.
- Verified 38 paired perks with ranks 1–3, removal, and the five school interactions. Edge checked matching combat rows for unit and hero attacks at wide and compact widths.
- All four Wish to Learn heroes checked at levels 1–50. Tests cover eight school bans at every spell rank, all 23 named spell and avatar specialists and the four spell damage or mana specialists.
- All 31 skill tables are linked. The total weights are checked at each level-up for all 108 heroes. The build 27416097 data contains no Leadership entry for either Necropolis class. Zero weight in the base pool does not exclude external game events.
- Assembly tested for all 154 unit entries. Cases include specialist receiver lists for normal and upgraded creatures, opposing penalties, hero resources and spell scaling. Map income, adventure events, later rounds and positional effects are not comprehensively simulated.
- 8 native data-package checks.
- 1403 successful checks across 36 headless Edge runs. Run source/browser-smoke.cjs without arguments or with --planner, --layout-details, --usability, --changes111, --release112, --sets, --specialties and --frames individually.
- Equipment bounds, all 14 empty slots and the support menu font and spacing are checked in Edge.
- The wheel is checked for duplicate borders, aligned corners and inset controls. Spell card spacing is checked for single and multi-level spells.
- The set catalogue was measured on seven window sizes in Russian and English. Every page is checked for icon and text overflow, including the last set. The test also simulates a crowded set strip.
- Rank II and III previews are checked above the perks. Cancelling leaves the hero level unchanged.
- The simulator covers attack exchanges. It does not simulate full battle rounds, city law costs or the exact game random sequence.
- UI checks use Edge. No interactive native WebView2 session or in-game comparison is claimed.
