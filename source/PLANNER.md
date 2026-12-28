# Hero planner in 1.12

## Talent milestones

Engine.promotion combines the skill or stat sampler with [0.82.24 talent rules](https://steamdb.info/patchnotes/27416097/). At 8, 18 and 50 choose from three distinct unlearned talents. At 30–39 a single option is replaced by a talent half the time, then every level from 40 to 49. All draws stop after the third talent. The seeded generator approximates the choices. Manual level changes can recover missed choices without extra growth.

## Progression

Wish to Learn grants one extra attribute point at every even level. The allocation uses the existing class table with a separate seeded sequence. Only the total points are certain. Ordinary rolls and saved choices remain unchanged. The editable base excludes the specialty. The effects layer adds it once at the active level, before percentage modifiers. See [specialists](SPECIALISTS.md).

The minimum level is max(1, 1 + sum of ranks + levels spent on talents and bonus stats − starting skill count). Purchased ranks consume unused levels before granting another level. Editing a manually assigned level of 28 or 50 allows all eight skills to reach Expert without further advancement. Replacing a perk is free. Ranks II and III require a confirmed perk. Canceling leaves the state untouched.

The growth seed determines the ordinary stat gain. Once all eight skills reach Expert, the planner offers three different additional stats. Their order is simulated, with uniform sampling without replacement. Picking one grants a bonus point in addition to the ordinary growth roll. Simulated growth replays these bonuses from saved history. Level 50 stops further advancement.

See [skill rules](https://wiki.hoodedhorse.com/Heroes_of_Might_and_Magic_Olden_Era/Навыки). This estimates choices and does not predict the game's random sequence.

Undo keeps the last reset snapshot in memory per active side, preserving equipment. Battle level overrides are temporary and expire on leaving the calculator.

## Equipment scope

Per-side includeArtifacts defaults to true and roundtrips in scenarios. When false, public stat, resource, source, creature-damage, heroic-strike and spell calculation entrypoints use an empty equipment loadout without mutating the stored equipment. This disables items, sets and sigil-granted perks. Manual skill/perk/talent bonuses remain active. Property previews explicitly force inclusion so users can still inspect an ignored item. The global battle context.includeArtifacts can additionally disable both sides in battle only. Detached calculation sides retain their own copy of this setting until relinked.

## Class recommendations and displayed percentages

The faction skill comes first. Martial classes prioritize offence/defence/formation/battle artistry/tactics; magic classes prioritize spell skills and schools. Support skills follow, then economy/exploration and the other archetype's skills. Within a group the original class-table weight sorts descending, including personal hero overrides at the selected level.

Engine.levelOffers draws up to three distinct eligible skills, starting with the faction skill when it can advance. It samples without replacement within the best available priority group, using the original weights; it moves to the next group when necessary. New skills are excluded at eight occupied slots, and rank III cannot advance. This is a class-oriented hypothetical recommendation model, **not an implementation or prediction of the complete game offer generator**. The percentages under icons remain normalized shares of the original full class table; usefulness ordering never changes those values. Eligible pool shares in the model are diagnostic values, not the game's exact offer probability.

## Interface and startup

The Windows form starts at 1300 × 1200 pixels. The wheel starts at 732 pixels, or a remembered setting inside 702–762; zoom uses 30-pixel steps and does not automatically track window size. The skill picker fits up to five columns and groups magic schools together. All eligible class skills, including learned upgrades, fit on one page at the default size. On smaller windows it retains readable pages; only descriptions too tall for the available card scroll locally. Numeric bonuses stay inline, bold and coloured. Search starts collapsed and expands from the magnifier next to Close.

Hero cards have fixed equal heights and wrap names and class labels as needed. Portraits are larger; subclass and selected talents use individual icons to the right, with full descriptions in a fixed hover/focus tooltip. They add no text row and cannot shift combat stat baselines. Spell levels and short attack choices use buttons with aria-pressed state. No full-page repaint or entrance animation is introduced.
