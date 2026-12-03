# NearServe design

## System

The public marketplace uses the editorial Ink direction with NearServe’s blue for primary actions. The cap and gutters are shared with the signed-in workspace. Use the existing NearServe mark, self-hosted Epilogue for body text, and Bricolage Grotesque at optical size 36 and weight 800 for headings.

- Home pairs the route into onboarding with the original three-panel stack of product screenshots.
- Pricing compares customer and worker fees and a worked example. Service details expand on request.
- Help groups questions by topic and reveals one answer at a time.
- Account and onboarding screens lead with the current task.
- Signed-in screens lead with bookings, jobs, earnings, or results. Place counts in a row with labels and reserve strong color for actions or actual state.

## Tokens

`app/tokens.css` defines the palette, type, radii, gutters, and section spacing. `app/globals.css` exposes the semantic palette to Tailwind. Both themes use the same roles.

- Use background, card, secondary, and border for surface structure.
- Use primary for the current action, focus for keyboard position, and muted foreground for supporting text.
- Use success, warning, or destructive only when the screen can name the state.
- Reserve elevation for a surface that opens over another surface.
- Use tabular spacing for comparable fees, counts, and earnings.

## Controls and motion

Place the visible label next to its control. Keep public actions at least 44 pixels high. Give icon-only controls an accessible name and a visible focus outline. Stack columns in reading order on narrow screens.

Use one staged entrance on the home hero. The product panels fan out on hover or keyboard focus. Use brief transitions for route headings, drawers, dialogs, disclosures, and changes in workspace content. Keep content visible at load and respect reduced motion. Product media plays on request with native controls. The public footer reveals as the main content scrolls away and returns to normal flow for reduced motion and keyboard focus.
