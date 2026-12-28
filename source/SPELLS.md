# Spell calculations in 1.12.5

Rules profile: Olden Era 0.82.24, Steam build 27416097. `app/spell-combat.js` extends the existing spell engine; intermediate values retain their precision. Only presentation is limited to one decimal. The game's final damage rounding remains unchanged.

## Mana

The pinned Game Atlas snapshot supplies per-level mana_costs. Eighteen spells have varying costs. The effective level includes school adjustments. The engine applies the flat mana modifier after selecting the corresponding cost and honors free casting. The English book presents base descriptions followed by level changes.

## Spellbook

The 83 base records use level descriptions from the Russian OldenEra.gg spell pages (https://www.oldenera.gg/ru/spells/{slug}) cached as a snapshot in app/spell-texts.js. The 22 special variants retain their own descriptions and formulas. The book selects a hero's own masterful variant automatically. A checkbox remains available for other previews. The effective level after equipment and specialization drives the text and calculation. A manual spell power override only affects spell previews. Hero level changes the linked hero or the detached copy.

An enemy school specialist prevents casting before any damage, pure damage, effect, periodic tick or execution is resolved. No mana is spent. The blocked school remains accessible for reference. See [specialists](SPECIALISTS.md).

## Guillotine

The numeric value in the description is a percentage, not damage. The `space_11_magic_decimate` dealers in `MECHANICS.formulas.spell_magic_dealers` specify `percent_damage_type: max_unit`: use maximum HP of **one** target creature, including applicable HP bonuses. Do not multiply by the target stack count.

| Spell level | Base HP fraction | Per Spell Power |
|---|---:|---:|
| 1 | 0.30 | 0.03 |
| 2 | 0.45 | 0.03 |
| 3–4 | 0.45 | 0.06 |

For application number N while the target's marker is active, regular Guillotine uses `1 + (N − 1)` and Masterful Guillotine uses `1 + 2 × (N − 1)`. These are additive increases relative to the original damage. The marker has a one-round duration in the bundled data. Reset N to 1 after the marker expires. The counter describes the next specified application; earlier damage is not automatically deducted from the target. Set its current count and top creature HP in the battle calculator.

The damage remains **magic** damage (`magic_pure` with `magic_damage` tag), so spell immunity, incoming magic modifiers, resistance and applicable outgoing magic bonuses still participate. This internal damage type must not be mistaken for resistance-bypassing pure damage.

For regular level 4, supply the initial battle count to check the 25% execution threshold against the target's entered current count. Zero means that the initial count was not provided, and no execution is assumed. The calculation does not simulate subsequent actions or the timing of threshold triggers after the selected hit. The bundled Masterful descriptions do not specify this execution, so it is not inherited automatically. These conditions are shown in the calculation log.

## Other damage and losses

Damaging spells display damage and creature casualties separately. The existing top creature HP and total stack health determine losses, capped at the target count. Naira's Kiss exposes the number of actions of the marked target; it reports the corresponding periodic damage under unchanged combat modifiers. It is not damage at the moment of casting. Other periodic, multi-target and scripted effects retain the limitations listed in the app's calculation rules.

## Skill percentages

`Engine.chances` is unchanged. The displayed value is `weight / adjusted total weight × 100%`, including a hero's applicable weight override. It is the share in the full class table, not a usefulness score or an exact probability of appearing in the game's final level-up offer. Eligibility filtering, ranks, filled slots and special pools can change that offer. The UI shows the weights and separates special pools; completed expert skills are identified as completed.

## References

- [Game Atlas: Guillotine, levels and Masterful variant](https://olden-era.gameatlas.games/spells/space_11_magic_decimate/).
- [Official wiki: Guillotine](https://wiki.hoodedhorse.com/Heroes_of_Might_and_Magic_Olden_Era/Guillotine).
- Bundled build-specific raw dealer records in `app/mechanics.json`; damage-basis interpretation cross-checked against the Game Atlas combat calculator.

Game-derived formulas and descriptions retain their original ownership. See `THIRD-PARTY-NOTICES.md`.
