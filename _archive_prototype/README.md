# InsoleAce comfort quest prototype

A responsive visual prototype for an animated InsoleAce marketing website with a separate `/shop/` storefront. The generated hero artwork is in `assets/insoleace-hero.png`. Transparent EVA and MCR concept renders are in `assets/eva-insole.png` and `assets/mcr-insole.png`; replace these with approved product photography before production.

## Run locally

Open PowerShell in this folder and run:

```powershell
py -m http.server 8000
```

Then open:

- Marketing site: http://localhost:8000/
- Storefront: http://localhost:8000/shop/

Stop the local server with `Ctrl+C`.

## Prototype interactions

- The hero automatically opens a coded three-layer SVG insole, labels its surface, cushioning and arch support, and lets visitors focus a layer or replay the opening. The next section is a code-driven motion-lab sequence with EVA/MCR product renders that change as visitors scroll or tap the story steps.
- The shop has material cards, size selectors, and a demo bag count with local feedback.
- No checkout, payment, inventory, order submission, or contact form is connected. Adding to the bag changes only the visible prototype state.
- Motion respects the operating system's reduced-motion preference.

## Before production

Confirm all product details, prices, size ranges, inventory, delivery/returns, health-related copy, image rights, and contact information with InsoleAce. A production store needs a secure commerce backend, real cart and checkout, payment provider, taxes/shipping configuration, privacy and terms pages, analytics consent decisions, and owner approval. The existing live shop URLs and SEO redirects need a migration plan before launch.



