// The V10 motion rules (design/handoff HANDOFF.md, "Real motion"). Only transform and opacity move, nothing
// bounces or overshoots, and all of it is off for people who ask their computer for reduced motion.
//
//   .b            a button: lifts 1px on hover (mouse only), sinks a little when pressed.
//   .bk           a black button: its background lightens a little on hover.
//   .e1 to .e4    a screen's blocks rising once when it opens, in this order (700ms, then 300, 360 and 420ms in).
//   .es           an illustration settling into place (never hidden or faded).
//   .on-dark      the screen is dark, so the focus ring is white.
export const MOTION_CSS = `
.b{transition:transform 150ms cubic-bezier(.2,.8,.2,1),background-color 150ms cubic-bezier(.2,.8,.2,1),border-color 150ms cubic-bezier(.2,.8,.2,1)}
@media (hover:hover) and (pointer:fine){.b:hover{transform:translateY(-1px)}.bk:hover{background-color:#2B2B2B !important}}
.b:active{transform:translateY(1px) scale(.985);transition-duration:90ms}
.on-dark a:focus-visible,.on-dark button:focus-visible{outline-color:#FFFFFF}
@keyframes v6rise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
@keyframes v6settle{from{transform:scale(.98)}to{transform:none}}
.e1{animation:v6rise 700ms cubic-bezier(.22,1,.36,1) both}
.e2{animation:v6rise 520ms cubic-bezier(.22,1,.36,1) 300ms both}
.e3{animation:v6rise 520ms cubic-bezier(.22,1,.36,1) 360ms both}
.e4{animation:v6rise 520ms cubic-bezier(.22,1,.36,1) 420ms both}
.es{animation:v6settle 900ms cubic-bezier(.22,1,.36,1) both;transform-origin:50% 60%}
@media (prefers-reduced-motion:reduce){.e1,.e2,.e3,.e4,.es{animation:none}.b,.b:hover,.b:active{transform:none}}
`;
