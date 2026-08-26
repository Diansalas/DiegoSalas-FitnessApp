// This app is designed mobile-first (phone widths only, ~430px max). On a
// genuinely wide viewport (desktop web), constraining content to a mobile
// width left a narrow column with a wall of empty space on either side --
// worse than just letting it fill the screen. This cap only kicks in past
// typical tablet width, and is generous enough that desktop content actually
// uses the screen instead of floating in a mobile-shaped island. Native
// phones never approach this width, so the constraint is a no-op there.
export const MAX_CONTENT_WIDTH = 1100;
