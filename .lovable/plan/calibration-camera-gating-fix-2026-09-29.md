# Calibration camera gating fix

## Goal
Keep the current calibration and shop visuals unchanged while preventing camera access before an explicit calibration start.

## Changes
- Preserve the existing nine-point calibration screen, styling, spacing, and shop layout.
- Change the host gate so ordinary shop, category, product, search, cart, checkout, and task visits cannot start the camera before calibration is completed.
- Keep the existing shop Calibrate control, but route it through consent when consent is missing and directly to calibration when consent exists.
- Add behavior to the existing calibration control so camera access begins only after the user explicitly starts calibration.
- After successful calibration and validation, persist an active-calibration flag and allow the gaze runtime on study commerce routes.
- Hide the WebGazer preview during calibration and validation through host-side control/CSS only, without editing vendored `src/zia/` logic.
- Update the logic-seam documentation with the exact gate, signatures, callers, status, and changed seam comments.

## Verification
- Confirm `/shop` does not request camera access before explicit calibration, even when consent already exists.
- Confirm calibration starts only after the explicit action.
- Confirm all nine dots remain unobstructed at desktop and mobile sizes.
- Confirm the project compiles and record the final camera gate in the summary under **LOGIC ENTRY POINTS**.

## Technical details
- All changes remain in host routes/components and shared study state; `src/zia/` stays untouched.
- Existing TanStack route IDs and visual classes remain unchanged except where behavior needs an invisible wrapper or state hook.
