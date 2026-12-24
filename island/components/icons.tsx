import React from 'react';

type IconProps = { size?: number };

const make = (paths: React.ReactNode) => ({ size = 18 }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {paths}
  </svg>
);

export const MusicIcon = make(<><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></>);
export const TimerIcon = make(<><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2 2M9 2h6" /></>);
export const CalendarIcon = make(<><rect x="3" y="4" width="18" height="18" rx="3" /><path d="M16 2v4M8 2v4M3 10h18" /></>);
export const EyeOffIcon = make(<><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 22 12a13 13 0 0 1-2.2 3M6.6 6.6A13 13 0 0 0 2 12s3.5 7 10 7a10 10 0 0 0 5.4-1.6" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></>);
export const BackIcon = make(<path d="M19 12H5M11 18l-6-6 6-6" />);
export const PlayIcon = make(<path d="M7 4l13 8-13 8z" fill="currentColor" />);
export const PauseIcon = make(<path d="M8 5v14M16 5v14" strokeWidth={3} />);
export const NextIcon = make(<><path d="M5 5l10 7-10 7z" fill="currentColor" /><path d="M19 5v14" /></>);
export const PrevIcon = make(<><path d="M19 5L9 12l10 7z" fill="currentColor" /><path d="M5 5v14" /></>);
export const ResetIcon = make(<><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></>);
export const ExternalIcon = make(<><path d="M15 3h6v6M10 14L21 3" /><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /></>);
export const CheckIcon = make(<path d="M20 6L9 17l-5-5" />);
export const TrashIcon = make(<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5" />);
export const PlusIcon = make(<path d="M12 5v14M5 12h14" />);
export const ChevronLeftIcon = make(<path d="M15 18l-6-6 6-6" />);
export const ChevronRightIcon = make(<path d="M9 18l6-6-6-6" />);
export const CloseIcon = make(<path d="M18 6L6 18M6 6l12 12" />);
