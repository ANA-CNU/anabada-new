# ANABADA design system

## Public site

Use a near-black canvas and grayscale typography around editorial covers and the existing dashboard widgets. The home starts with one square hero squircle containing a soft pastel gradient and the ANABADA wordmark. The existing rank dashboard sits alongside it. Stack monthly draw, contest archive, live activity, problem totals, events, and latest posts below. The public header and footer fit the window. The 1440px desktop content scrolls horizontally inside the page body when needed. The header keeps navigation centered and uses a second row when the controls need room. The footer uses one, two or three columns based on its own width.

| Role | Token | Value |
| --- | --- | --- |
| Canvas | `--paper` | `#0b0b0c` |
| Primary text and actions | `--ink` | `#f5f5f6` |
| Supporting text | `--muted` | `#a6a6ad` |
| Rules | `--line` | `#303036` |
| Secondary display text | `--accent` | `#d4d4dc` |
| Raised surface | `--surface` | `#151517` |
| Raised selection or highlight | `--surface-hover` | `#202023` |

Use Korean system sans, 14/16px text, restrained type weight and fluid display headings. The dashboard widgets retain their existing visual design. Primary actions are white capsules. The solved.ac sign-in action uses white text on green (`#087f3f`, `#066b35` on hover). Keyboard focus uses a visible light outline. Apply the same palette to sign-in, participation and the board.

The home masthead blends light lavender (#e0cff5), peach (#f8d8ce), and mint (#cceedd) over cream (#f5e9d8) with graphite type (#181521). The cover adds a 28px lattice of small translucent white dots. Pointer proximity increases the dot radius up to 5.25px, with faster easing near the pointer. The dots settle at their original size on exit. Touch and reduced-motion environments display the static lattice. The contest archive uses soft lavender, mint, and peach gradients for its three series. Edition rows link to problems on Baekjoon or AOJ, with a separate link for the local editorial when available. The series keeps its three-column desktop layout. Side-by-side cards reserve two lines for the title to align descriptions and edition rows. The edition rows share the card inset and reserve two action slots. Board post cards use the existing surface squircle with soft mint, lilac, and peach gradients. The board archive and homepage use square covers in three columns. Post detail pages have a wide cover. Post titles and metadata sit beneath the image. The board title search uses a monochrome capsule control. The footer aligns the project, main features, and contributors in three equal desktop columns. The features and contributors lists use the same 28px row height. Each contributor occupies one row with a shared GitHub icon. Policy and contact controls sit below.

The dedicated contest page opens with Thinking Programming as the page heading. Full-width dotted backdrops use navy for Thinking Programming, gold for SW-IT Contest and sky blue for ANAGETDON. Each backdrop fades to the site canvas as it reaches the end of its section. The first series pairs a wide capture of an illustrated Baekjoon problem with two staggered portrait problem sheets. SW-IT Contest places the official poster beside a wide, fixed-ratio photo gallery, with landscape and portrait problem previews from Baekjoon and AOJ below. The 2026 detail page reuses the poster and gallery. Gallery buttons display one photo at a time and wrap at either end. ANAGETDON pairs its poster with its event photograph and keeps an interactive three-quarter stack of AOJ problem sheets below. Images use accessible descriptions without printed captions. Each preview links to the original problem. Each archive pairs a square introduction card on the left with a newest-first list of problem and editorial links on the right.

## Mobile public experience

Phone requests for public pages and member workflows use a separate App Router layout at the canonical URLs, including contest editions, account, public profile, policies, and blog writing. Admin routes keep their existing layout. The document owns vertical scrolling. A fixed bottom bar accounts for the device safe area and exposes the same four labeled destinations on every mobile screen. Direct links and browser history keep the public paths. Tablet and desktop requests use the established public site.

Carry the public site's near-black canvas, grayscale ramps, original BADA logo, and pastel cover palette into the mobile screens. Both system appearances use this palette. The home cover keeps the ANABADA. wordmark, graphite type and the static dot lattice on lavender, peach, and mint. A full-width white control squircle below the cover invites participation, with the community solve total as secondary copy. The card opens the same participation guide at /enter in the mobile shell. The guide puts two illustrated prize cards below the group link, followed by numbered steps, rules and contact cards. The prize art uses the public product photos from the coupon issuer. [Baemin ₩10,000 voucher](https://biz.giftishow.com/ggoods/detail?goodsNo=57909) and [Starbucks iced americano coupon](https://biz.giftishow.com/ggoods/detail?goodsNo=56242).

Use Korean system sans. The mobile scale uses 11–12px for tab labels and secondary data, 14–16px for row content, 20px for section headings, and 32px for page headings. Main horizontal padding is 20px and grouped sections are separated by 24px. Use tabular numerals for ranking and totals. Compact data lists use 52px or taller rows and fine separators. Home ranking rows have a 68px minimum height, with the trophy and avatar leading the name and score. Full rankings place monthly and cumulative counts below the identity. Use shared squircle geometry for content cards and rounded grouped navigation. Size button faces for their role. Section shortcuts, back controls, compact round links and pagination use quiet capsules. Policy links use smaller low-emphasis capsules. Forms and sheets use prominent filled submit actions and subdued alternatives. Stack related account and archive routes as tappable rows in a shared rounded surface. Keep the painted face compact where the layout can maintain a 44px hit area, and use clear hover, focus and press feedback. The grouped rows in iOS Settings, compact filters in GitHub Mobile, and emphasis levels of Android Compose buttons inform these treatments. See [Apple lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables), [GitHub Mobile filters](https://github.blog/changelog/2026-07-10-github-mobile-improved-filters-and-sorting-for-copilot-sessions/), [Apple Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons) and [Android Compose Buttons](https://developer.android.com/develop/ui/compose/components/button).

Mobile press feedback takes 90ms for compact action faces and icons, with a lighter inset motion on wide calls to action. List rows change tone while their contents stay aligned. The active tab indicator slides in 280ms. Bottom sheets move vertically with a backdrop fade, and the centered poster viewer opens with a slight zoom. Both overlays take 210ms and keep native focus and dismissal behavior. Disclosure arrows rotate as their content appears. Reduced motion applies press and navigation states immediately and uses a 100ms opacity fade for overlays.

The home shows a three-row ranking preview and recent solved problems. Both ranking lists use the existing gold, silver, and bronze trophy artwork for the first three places, followed by a profile avatar and the member name. Each row opens the same solved.ac profile as the desktop list. The rankings tab uses a 32px avatar with a 12px gap to the name. Monthly and total solves align below the name at 11px. A filled triangle and the magnitude of a rank change appear beside the name when the rank changes. The previous-month draw section follows the current ranking and shows up to seven places from the active draw board. Keep the avatar and single-line member name on the left. Align the solve count and points in separate right-aligned columns and use the rank colors for the first three positions. SW-IT Contest and ANAGETDON center the rounded portrait poster beside a padded details column. Center the title and small description and align the compact year and link pairs under them. Tapping the poster opens a viewport-fitted modal with the full image, an original-image link, and a visible close button. Escape or a backdrop tap dismisses the viewer and focus returns to the poster trigger. Edition links use compact capsules with 44px touch targets. The year archive links share a single rounded panel. Blog reading uses a search-led list and a single-column article with local scrolling for wide code, math, and tables. Empty and unavailable data have separate labels, and the bottom navigation remains available in both states.

Thinking Programming uses the same side-by-side poster and details layout. Its warm paper cover uses the illustration from the featured Baekjoon problem, with the number and title set as live text. The whole cover opens the original problem. List the editions by year beside the poster, with a compact problem link on each row.

Login puts the solved.ac action first and shows callback errors on the same screen. Account, blog editing, and policies use single-column layouts. The blog toolbar puts the date order, a filter button, and title search on one row. The filter opens a bottom sheet for date order and tag search. The writer action sits in a dedicated action row. Article titles use 28px type with author and date below, 16px body copy, and 24px paragraph rhythm. Mobile editor actions use a compact row that can wrap on narrow screens or at larger text sizes. The filled publish or save action aligns to the trailing edge. Draft and published lists use separate headings and grouped rows. They reuse the existing session, editing actions, and policy copy. Public profiles group recent activity beneath the avatar and solved.ac link. Contest editions lead with links to the problem set and official PDF.

Each tab includes an icon and a text label. Selection uses the white capsule from the public site's primary action, stronger type, and `aria-current`. The mobile layout keeps the bottom bar mounted between destinations. One white capsule translates along the equal-width tab track in 280ms with `cubic-bezier(.22, .78, .22, 1)` and can retarget as soon as another destination is requested. Link labels fade their color over 120ms. Reduced motion removes both transitions. Text links retain visible focus. These patterns follow Apple's HIG [Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars) and [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility).

The mobile shell places a plain shared footer directly on the page below a neutral top rule. Both footer rules align with the content edges. The ANABADA section puts a short description above its links. The contributor section begins its two-by-two name grid immediately below its heading. At 27rem of footer width, use a five-to-three column split with a 16px gap. The four ANABADA links share a row and the contributor grid fills its column. At narrower widths, use equal columns and two rows of project links. Stack the sections when the available width is below 15.5rem. Headings use centered desktop icons, with 16px type at the wider layout. Project and policy links have 32px minimum heights, and contributor links have 26px minimum heights with centered GitHub icons. Group the policy links and copyright below a divider, with copyright against the trailing edge when both fit in one row. The footer scrolls with the document and clears the fixed tab bar and device safe area.

On mobile home, put events below recent solves. Ongoing cards show the event name, Seoul-time deadline, and compact Baekjoon problem links with 44px touch targets. Up to eight links fit in a four-column grid. Longer lists scroll horizontally across two rows, with part of the next column visible at the leading position. Group past events in a single surface with the title, date range, and problem count on each expandable row. Preserve the API order and show separate empty and unavailable states for each list.

## Dashboard and existing interactive screens

## 1. Atmosphere and identity

Preserve the existing community dashboard: bright surfaces, blue accents, compact rankings, and readable Korean content. Continuous exponent-4 squircle corners are the shared surface signature. These screens retain their existing design tokens.

## 2. Color

`src/index.css` is the color source of truth. Preserve its background, foreground, card, popover, primary, secondary, muted, accent, destructive, border, input, ring, chart, and sidebar variables and their dark overrides. Existing page atmosphere, text treatments, controls, badges, charts, and score boards retain their visual effects. Only card and panel surface backgrounds replace gradients with the existing translucent single-color fill.

## 3. Typography

Preserve the existing system font stack and Tailwind type scale. Body, metadata, headings, and ranking numerals retain their current sizes, weights, line heights, and Korean wrapping behavior, except for the compact monthly-draw hierarchy: its title is 32px desktop / 24px mobile at weight 400; podium rank/name/stats are 28px (32px for first), 20px, and 14–15px at weight 400; compact rank/name/stats are 20px, 18px, and 14px at weight 400. Winner-card content is center-aligned, and names retain overflow wrapping.

## 4. Spacing and layout

Preserve the existing Tailwind spacing scale, responsive breakpoints, grids, flex sizing, and route layouts. SquircleSurface adds no layout wrapper. Scrollable panels use a separate inner scroll viewport; the surface itself must not own scrolling and an external focus ring simultaneously.

## 5. Components and corner taxonomy

| Token | Radius | Role |
| --- | --- | --- |
| compact | 10px | Small indicators and dense controls |
| control | 16px | Buttons, inputs, compact rows |
| surface | 28px | Cards, list rows, square icon holders |
| panel | 40px | Dialogs, sheets, larger panels |
| hero | 52px | Large featured surfaces |

The high-radius ladder above is the global corner contract: use the semantic token rather than compensating in individual components. Nested surfaces still choose the next smaller token where appropriate; check that their inset leaves a visibly coherent inner curve, and never make an inner surface rounder than its outer surface.

Use `SquircleSurface` from `@/components/ui/squircle`. Its default element is a div; `asChild` merges onto one semantic child, preserving its ref, events, ARIA, and data attributes. `radius` defaults to surface. `corners` supports all, left, right, top, bottom, and none; calendar range middles use none to remain square.

Use `ScoreReasonText` for score-history reasons wherever they are displayed: it preserves inherited compact text styling while rendering only `#<numeric problem id>` references as accessible external links with visible underline and keyboard focus.

CSS paints the corner shape before hydration. Browsers with native `corner-shape: squircle` use the semantic radius tokens directly. Other browsers use a responsive polygon sampled from a fourth-power superellipse. `data-squircle-fallback` on the document root forces that CSS path for browser QA. After hydration `data-squircle-mode` reports the browser path. The fallback adds border and shadow effects through `@lisse/core` 0.7.2 without replacing the CSS clip path. Shadow mask IDs use a module-local counter to keep them unique.

True circles (avatars, dots, spinners and circular glows), capsules (fully rounded pills), and geometry arrows are exceptions. Keep `rounded-full` only for these roles. Use `rounded-none` for intentionally square range middles. Any other radius exception requires a same-line `squircle-exception: <reason>` annotation reviewed with its consumer.

Nested surfaces choose the next smaller semantic radius where appropriate; the inner radius should approximate `max(0, outer radius - inset)`. Never increase a nested surface's radius beyond its outer surface. Prefer a square inner scroll viewport when it already sits within a shaped outer surface.

Page code must not import Lisse or write ordinary rounded utilities / inline borderRadius / CSS border-radius. The project adapter owns geometry. The non-React Kakao overlay adapter is the one approved additional Lisse consumer.

## 6. Motion and interaction

Keep existing hover, pressed, disabled, loading, and Radix open/closed states. Geometry never overwrites `data-state`. Monthly-draw cards use an outer, unclipped hover wrapper so their native and fallback shadow siblings scale together: only hover-capable fine pointers receive `transform: scale(1.03)` over 200ms, and `prefers-reduced-motion: reduce` disables both transform and transition. Resize updates are shared and frame-batched by Lisse. Respect the application's reduced-motion behavior.

## 7. Depth and surface effects

The monthly draw keeps the page background unboxed: its ranking cards sit directly on the existing atmosphere rather than inside a second panel. Those cards use the established `surface` squircle geometry and one `rgba(255,255,255,.045)` fill; medal distinction is limited to border and shadow. The shared flat gold crown raster is the only crown source, with CSS filters for silver and bronze variants.

Native borders, shadows, and focus rings remain CSS-owned. In fallback mode CSS clips the content on the first paint. After hydration Lisse draws borders and shadows in an unclipped SVG sibling on its parent. Border width is retained for layout, while only border paint and box-shadow are transferred. The adapter refreshes effects on focus, hover, state/class/style changes, and completed transitions.

Focus effects must be on the semantic focus target. Do not put `overflow-hidden` on its effect anchor or ancestors unless the focus target has sufficient inset. A parent that clips overflow must provide a separate interior viewport and room for focus indicators. Portalled overlays retain their Radix portal boundaries. Sibling effects copy the host transform, transform origin, opacity, and fixed positioning; active CSS animations refresh this coordinate system each frame. Prefer animating a containing element when possible.

A clip path also clips pseudo-element hit targets. Put expanded touch targets on an unclipped outer semantic control with a SquircleSurface visual child, or use actual padding instead of negative-inset pseudo elements.

## 8. Accessibility constraints and migration debt

Keyboard users must retain visible focus, semantic roles, label associations, tab order, and disabled behavior. Korean labels must remain readable at mobile/tablet/desktop widths. Decorative SVGs are hidden from assistive technology and pointer input. Side-by-side icons and labels share a vertically centered flex row. Use a decorative SVG for action arrows. When an icon describes a group with multiple lines, center it against the complete text group.

Wave 1 intentionally reports existing corner usages with `npm run check:corners -- --baseline` (or `--report`). Wave 4 removes unapproved usages and enables the default strict check. Existing baseline lint failures are tracked by execution evidence, not waived as new design rules. Broad color, typography, performance, and dev-tool migrations are outside this geometry-only approved plan.

### Recent solves

The home shows up to eight members, one latest solve per member. The card track owns horizontal scrolling and centers one problem card with a 20px peek on each side. Use 8px gaps and 16px card insets. Stack the 14px tier and 22–24px problem title on the left, with an 11px problem number on the right. Put the 32px avatar and 15px member name below the title. Align the relative solve time at the trailing edge of that row in muted 11px type. Scale the visible card height from 92% at the sides to 100% at the center in proportion to the scroll position. Tapping the card opens the original problem. Hover and keyboard focus brighten the tier glow. Holding the card increases the glow and slightly scales the card inward. Reduced motion uses the immediate glow for feedback. The track uses touch scrolling and center snapping, advances every five seconds while visible, and includes previous, next and pause controls. It stops on keyboard focus, hover, or when the tab or track leaves view. Reduced motion uses a constant card height, disables automatic rotation, and makes control-driven navigation immediate.

Problem difficulty uses the stored solved.ac level, with Bronze through Ruby and subtiers V through I. Card accents and glows share the tier palette: bronze #e2a775, silver #c9d1df, gold #ffdc84, platinum #75e5cb, diamond #89c9ff, ruby #ff91a5. Bronze uses a copper spiral, silver a group of folded facets, gold a celestial halo, platinum a mint aurora, diamond a faceted blue flame, and ruby a layered red flame with embers. Unrated cards use a static graphite crescent. Bronze, silver, platinum, and unrated use transparent WebP artwork built from overlapping color shapes and soft gradients. Keep the artwork in the right 60% with a dark fade beneath the caption. Short artwork cues last 0.7–1.8 seconds and run once when a card settles at the center in view. Reduced motion shows the complete artwork without movement. Keep artwork motion separate from the foreground content and the scroll-driven card scale. The layered reflection approach draws on [Glare Hover](https://reactbits.dev/animations/glare-hover).

The activity archive opens at /activity. The table uses four columns for problem, tier, solver and KST solve time. Keep each of the four table columns on a single line at 320px. Give the header and body cells matching horizontal insets, with extra space against the outer edges. Show the Baekjoon handle in the solver column and truncate long titles and handles in the list. For recent entries show the time, and for older entries show the date. Tapping a row opens a compact detail panel with the full title, problem number, difficulty, solver and KST timestamp, plus links to the original problem and the solver profile. The panel sits at the bottom on phones and centers on larger screens. Closing it returns focus to the row trigger. Pagination shows 20 records per page. Keep the standard page shell and use the mobile shell for phones.

[solved.ac problem levels](https://help.solved.ac/ko/problem/level) · [W3C carousel interaction](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/)
