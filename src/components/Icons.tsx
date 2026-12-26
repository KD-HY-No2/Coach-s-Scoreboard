import type { SVGProps } from 'react';

const Svg = (props: SVGProps<SVGSVGElement>) => (
  <svg
    viewBox="0 0 24 24"
    width="1em"
    height="1em"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    {...props}
  />
);

export const IconUndo = () => (
  <Svg><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></Svg>
);
export const IconSettings = () => (
  <Svg><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" /><circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="18" r="2" /></Svg>
);
export const IconPresets = () => (
  <Svg><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></Svg>
);
export const IconLock = () => (
  <Svg><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></Svg>
);
export const IconUnlock = () => (
  <Svg><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 7.5-2" /></Svg>
);
export const IconExpand = () => (
  <Svg><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></Svg>
);
export const IconShrink = () => (
  <Svg><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /></Svg>
);
export const IconKeyboard = () => (
  <Svg><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M6 9h0M10 9h0M14 9h0M18 9h0M6 13h0M18 13h0M8 16h8M10 13h4" /></Svg>
);
export const IconNewGame = () => (
  <Svg><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></Svg>
);
export const IconPencil = () => (
  <Svg><path d="M4 20h4L19 9l-4-4L4 16v4Z" /><path d="m13.5 6.5 4 4" /></Svg>
);
export const IconClose = () => (
  <Svg><path d="M6 6l12 12M18 6 6 18" /></Svg>
);
export const IconPlus = () => <Svg><path d="M12 5v14M5 12h14" /></Svg>;
export const IconMinus = () => <Svg><path d="M5 12h14" /></Svg>;
export const IconTrash = () => (
  <Svg><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></Svg>
);
export const IconPlay = () => <Svg fill="currentColor" stroke="none"><path d="M7 4.5v15l13-7.5z" /></Svg>;
export const IconPause = () => (
  <Svg fill="currentColor" stroke="none"><rect x="6" y="4.5" width="4" height="15" rx="1" /><rect x="14" y="4.5" width="4" height="15" rx="1" /></Svg>
);
export const IconTrophy = () => (
  <Svg><path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" /><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8M9 17h6" /></Svg>
);
export const IconCheck = () => <Svg><path d="m5 12 5 5 9-10" /></Svg>;
export const IconPhone = () => (
  <Svg><rect x="6" y="2.5" width="12" height="19" rx="2.5" /><path d="M11 18h2" /></Svg>
);
export const IconCrown = () => (
  <Svg><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5L3 8Z" /></Svg>
);
export const IconShuffle = () => (
  <Svg><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" /></Svg>
);
export const IconCopy = () => (
  <Svg><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h8" /></Svg>
);
export const IconList = () => (
  <Svg><path d="M9 6h11M9 12h11M9 18h11M4 6h0M4 12h0M4 18h0" /></Svg>
);
