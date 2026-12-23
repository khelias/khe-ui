# ADR-006: A demo says so under its name, and its menu links the real site

- **Status:** Accepted (2026-12-23; originally 2026-11-16)
- **Related:** [estate ADR-035](https://github.com/khelias/khe-architecture/blob/main/decisions/035-family-shell-and-design-check-with-its-exceptions.md) (point 11, a demo's note), [estate ADR-014](https://github.com/khelias/khe-architecture/blob/main/decisions/014-shared-ui-packages.md), [ADR-001](001-light-dom-markup-and-custom-properties.md)

## Context

The family reaches the house, the trips and the stories through khe.ee,
because that is the address they remember. From there they land on the
demos: `khe.ee/ha/`, `khe.ee/trips/` and `khe.ee/stories/`. A demo has to
tell a stranger that what they see is made up, and give the family a way on
to the real site.

Through 0.16.0 both stood in a grey line under the header: a label, a
sentence and the link. On a phone it took 52px off the top of every visit,
for a sentence read once and a link only the family uses.

The real sites differ in how they are reached. `home.khe.ee` answers on the
home network and over Tailscale only. `trips.khe.ee` and `stories.khe.ee`
sit behind Cloudflare Access outside the home network, and both read a
`?lang` parameter for the page's language.

This decision was estate ADR-034; it moved here because it decides an
option of this package's header and nothing beyond it.

## Decision

1. **A demo says what is made up in two or three words under its name**, in
   the header's row, so its header is no taller than any other: "Väljamõeldud
   maja", "Made-up house". The rest of what the demo needs to say, such as
   the trips demo's frozen date, stands on its own page.
2. **A demo whose real site the family reaches carries one link to it**, at
   the end of the rooms menu and labelled for the family: "Pere
   sisselogimine →" in Estonian, "Family sign-in →" in English, the same
   words on every demo. The `href` is the real site's root, with the page's
   language as `?lang` where the site reads it, and without it where the site
   has its own (Home Assistant).
3. **Both belong to the package's header**, not markup each app adds
   (estate ADR-014). The app passes the note and the address; the link's words
   are the package's, since two apps that kept their own had drifted apart. The
   markup is in [`AGENTS.md`](../../AGENTS.md). Unejänku has neither, since its stories are
   real: it says under its list of stories that the rest stay with the family,
   with the link there.
4. **A stranger who follows the link meets the sign-in page**, or for the
   home site a name that does not resolve. The label says the link is for
   the family, and that dead end is accepted.

## Alternatives considered

- **No link:** the family has no way on from the demo they land on.
- **A family entry on the landing:** a second door for the same thing; the
  demo is where the family already is.
- **The line under the header (through 0.16.0):** the family reached the link
  without opening the menu, but every visitor paid the line's height.
- **The words and the link at the end of the page, as Unejänku has them:**
  the house demo fills the screen and has no end.

## Consequences

- The family's way to the real site is one tap longer than it was.
  A browser without the Popover API (Safari before 17) shows no menu, so no
  link either; there the family opens the real site by its own address.
- The note has to fit beside the switches at 360px, so it stays at two or
  three words; a longer one ellipsizes.
- The three addresses are public in the demos' markup. They were already
  named in the estate's public docs, and each one is guarded by its own
  network or sign-in.
- The family reaches the house at home or over Tailscale and the trips and
  stories through Access; a family member the Access policy does not admit
  still meets its sign-in page.
