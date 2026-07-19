Build a static e-commerce marketplace page at the home route, inspired by Nike's clean, high-contrast structural philosophy: a sticky multi-layer header, a massive minimal hero, a responsive CSS Grid product catalog, and fluid hover interactions. All styling is Tailwind v4 and uses semantic design tokens in src/styles.css.

Plan details:

1. Design tokens in src/styles.css
- Add a new palette: near-black ink, off-white surfaces, electric accent, subtle rings.
- Define font tokens for a clean, geometric sans-serif pair.
- Add utilities for pill buttons, fluid card lift, and subtle gradients.

2. Update src/routes/__root.tsx
- Replace the default meta title/description with marketplace-specific copy.
- Add Google Font link for the chosen typeface.

3. Replace the placeholder src/routes/index.tsx
- Build a sticky top utility bar + primary nav with centered category links and a search bar.
- Add a hero section with large tracking-tight headline, short description, and pill CTA.
- Add a responsive product grid: 1 column on mobile, 2 on sm, 3 on xl, 4 on 2xl.
- Each card has a fixed aspect-ratio image zone, badge, title, variant, price, rating, and stock status.
- Add a sidebar filter rail on desktop and a category chip row on mobile.
- Add a footer trust bar.
- Keep the page static: no data fetching, all products are hardcoded demo data.

4. Generate images
- Create one hero image and several product images matching the futuristic marketplace theme using the image generation tool.
- Save them under src/assets/ and import them into the page.

5. Add sitemap and robots (project setup)
- Add src/routes/sitemap[.]xml.ts with a public entries list.
- Add public/robots.txt allowing all indexing.

6. Verify
- Run the build and inspect the preview to confirm the grid is responsive and no placeholder remains.