# Heroic Strike calculation

Rules profile: **0.82.24 / 27416097**. Implementation: `app/hero-strike.js`. Tests: `source/hero-strike.test.cjs`.

The model assembles base damage, then multiplies it by `1 + growth × (level − 1)`. It uses 30 initial base damage, Combat rank bonuses 20/25/30, 20% initial growth and an extra 10 percentage points from Mighty Strike. Attack-versus-defense scaling and creature luck are not reused for this action.

Protector of Jadame adds `2 × (Attack + Defense + Spell Power + Knowledge)` to base damage. Those are the hero's final attributes from the common stat pipeline. Artifact switching removes both heroes' items and sets before building that pipeline; it leaves the saved build and spellbook intact.

Blademaster, the four strike specialists, Orb of Destruction and its upgrade, Force of Nature, Protective Sorcery, Excalibur's tier limit, Caduceus, the complete Hero of Tales set, and Execution are covered by explicit tests. Learned ranks gate perks granted by Holy Sigils. Source stat bonuses and percentage talents are applied before final attribute percentages.

The set resolves two applications in sequence, updating remaining target HP between them. Execution uses a separately supplied initial stack count; 0 means current count. Normal, lucky and unlucky outcomes are explicit choices. Focus spent before the strike is a manual condition for Burst of Energy. The function is pure: it forecasts one action without advancing rounds or consuming resources in the saved scenario.

Poison ticks, future initiative/speed changes, conditional extra uses, random cooldown resets, and area damage to unspecified neighboring stacks are described separately and not added as guaranteed immediate damage. The battle simulator does not model every scripted encounter mechanic. Future game builds require verification before reusing this rules profile.

Data: the bundled game snapshot and its raw skill/artifact/law records. Formula cross-check: [OldenEra.gg, Heroic Strike guide, updated for build 27416097](https://www.oldenera.gg/news/olden-era-heroic-strike-guide). Patch changes cross-check: [0.82.24](https://www.oldenera.gg/news/olden-era-patch-0-82-24-new-dragons-talents-mythical-artifacts). Older Game Atlas pages can contain pre-patch values; they are not used to overwrite the pinned snapshot.

## Build potential and target damage (1.8)

The build calls `Engine.heroStrikePotential`: use the hero's own stats, skills, talents and equipment, a neutral reference target, and all planned set applications. Target HP, current count, enemy strike protections, and early target death cannot cap this value. This is numerical strike damage, not a conversion of conditional extra kills into HP.

The battle calculation calls `Engine.heroStrike` against the real target. It applies target protections, resolves the available applications sequentially, and caps each applied hit at remaining HP. Extra kills and execution are separate conditional contributions and cannot create losses beyond the target stack. The report retains `potentialDamage` for the numeric hit sequence before HP/early-stop limits and `appliedDamage` for what the target actually takes. A full Hero of Tales set must not make a stronger Protector build look weaker merely because its first application kills a small target.

## Stance comparison in 1.12

The damage delta uses the same loadouts and target with and without the selected stance. Each comparison includes percentage modifiers, rounds per application and uses the planned number of applications before the HP cap. The stance already contributes to the sum of attributes for Protector of Jadame. The delta is displayed separately and never added twice.
