import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';

export type AdminIconName =
  | 'layoutDashboard'
  | 'mic'
  | 'music'
  | 'barChart'
  | 'ticket'
  | 'scanLine'
  | 'users'
  | 'clipboardCheck'
  | 'calendarDays'
  | 'circleDollarSign'
  | 'shoppingBag'
  | 'trendingUp'
  | 'refreshCw'
  | 'arrowUpRight'
  | 'search'
  | 'plus'
  | 'pencil'
  | 'trash'
  | 'eye'
  | 'eyeOff'
  | 'mail'
  | 'phone'
  | 'mapPin'
  | 'keyRound'
  | 'lockKeyhole'
  | 'shieldCheck'
  | 'check'
  | 'checkCircle'
  | 'alertCircle'
  | 'clock'
  | 'externalLink'
  | 'save'
  | 'userRound'
  | 'logOut'
  | 'menu'
  | 'chevronLeft'
  | 'chevronDown'
  | 'x'
  | 'camera'
  | 'cameraOff'
  | 'qrCode'
  | 'image';

type Props = {
  name: AdminIconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
};

/**
 * Vector icons matching Lucide glyphs used across frontend/src/app/admin.
 */
export function AdminIcon({ name, size = 18, color = '#4f46e5', strokeWidth = 1.9 }: Props) {
  const common = {
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'layoutDashboard' ? (
        <>
          <Rect x="3" y="3" width="7" height="9" rx="1" {...common} />
          <Rect x="14" y="3" width="7" height="5" rx="1" {...common} />
          <Rect x="14" y="12" width="7" height="9" rx="1" {...common} />
          <Rect x="3" y="16" width="7" height="5" rx="1" {...common} />
        </>
      ) : name === 'mic' ? (
        <>
          <Path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" {...common} />
          <Path d="M19 10v2a7 7 0 0 1-14 0v-2" {...common} />
          <Line x1="12" x2="12" y1="19" y2="22" {...common} />
        </>
      ) : name === 'music' ? (
        <>
          <Circle cx="8" cy="18" r="4" {...common} />
          <Path d="M12 18V2l7 4" {...common} />
        </>
      ) : name === 'barChart' ? (
        <>
          <Path d="M3 3v16a2 2 0 0 0 2 2h16" {...common} />
          <Path d="M18 17V9" {...common} />
          <Path d="M13 17V5" {...common} />
          <Path d="M8 17v-3" {...common} />
        </>
      ) : name === 'ticket' ? (
        <>
          <Path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" {...common} />
          <Path d="M13 5v2" {...common} />
          <Path d="M13 17v2" {...common} />
          <Path d="M13 11v2" {...common} />
        </>
      ) : name === 'scanLine' ? (
        <>
          <Path d="M3 7V5a2 2 0 0 1 2-2h2" {...common} />
          <Path d="M17 3h2a2 2 0 0 1 2 2v2" {...common} />
          <Path d="M21 17v2a2 2 0 0 1-2 2h-2" {...common} />
          <Path d="M7 21H5a2 2 0 0 1-2-2v-2" {...common} />
          <Path d="M7 12h10" {...common} />
        </>
      ) : name === 'users' ? (
        <>
          <Path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" {...common} />
          <Circle cx="9" cy="7" r="4" {...common} />
          <Path d="M22 21v-2a4 4 0 0 0-3-3.87" {...common} />
          <Path d="M16 3.13a4 4 0 0 1 0 7.75" {...common} />
        </>
      ) : name === 'clipboardCheck' ? (
        <>
          <Rect x="8" y="2" width="8" height="4" rx="1" ry="1" {...common} />
          <Path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" {...common} />
          <Path d="m9 14 2 2 4-4" {...common} />
        </>
      ) : name === 'calendarDays' ? (
        <>
          <Path d="M8 2v4" {...common} />
          <Path d="M16 2v4" {...common} />
          <Rect x="3" y="4" width="18" height="18" rx="2" {...common} />
          <Path d="M3 10h18" {...common} />
          <Path d="M8 14h.01" {...common} />
          <Path d="M12 14h.01" {...common} />
          <Path d="M16 14h.01" {...common} />
          <Path d="M8 18h.01" {...common} />
          <Path d="M12 18h.01" {...common} />
        </>
      ) : name === 'circleDollarSign' ? (
        <>
          <Circle cx="12" cy="12" r="10" {...common} />
          <Path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8" {...common} />
          <Path d="M12 18V6" {...common} />
        </>
      ) : name === 'shoppingBag' ? (
        <>
          <Path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" {...common} />
          <Path d="M3 6h18" {...common} />
          <Path d="M16 10a4 4 0 0 1-8 0" {...common} />
        </>
      ) : name === 'trendingUp' ? (
        <>
          <Polyline points="22 7 13.5 15.5 8.5 10.5 2 17" {...common} />
          <Polyline points="16 7 22 7 22 13" {...common} />
        </>
      ) : name === 'refreshCw' ? (
        <>
          <Path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" {...common} />
          <Path d="M21 3v5h-5" {...common} />
          <Path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" {...common} />
          <Path d="M8 16H3v5" {...common} />
        </>
      ) : name === 'arrowUpRight' ? (
        <>
          <Path d="M7 7h10v10" {...common} />
          <Path d="M7 17 17 7" {...common} />
        </>
      ) : name === 'search' ? (
        <>
          <Circle cx="11" cy="11" r="8" {...common} />
          <Path d="m21 21-4.3-4.3" {...common} />
        </>
      ) : name === 'plus' ? (
        <>
          <Path d="M5 12h14" {...common} />
          <Path d="M12 5v14" {...common} />
        </>
      ) : name === 'pencil' ? (
        <>
          <Path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" {...common} />
          <Path d="m15 5 4 4" {...common} />
        </>
      ) : name === 'trash' ? (
        <>
          <Path d="M3 6h18" {...common} />
          <Path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" {...common} />
          <Path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" {...common} />
        </>
      ) : name === 'eye' ? (
        <>
          <Path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" {...common} />
          <Circle cx="12" cy="12" r="3" {...common} />
        </>
      ) : name === 'eyeOff' ? (
        <>
          <Path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" {...common} />
          <Path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" {...common} />
          <Path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" {...common} />
          <Path d="m2 2 20 20" {...common} />
        </>
      ) : name === 'mail' ? (
        <>
          <Rect x="2" y="4" width="20" height="16" rx="2" {...common} />
          <Path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" {...common} />
        </>
      ) : name === 'phone' ? (
        <Path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" {...common} />
      ) : name === 'mapPin' ? (
        <>
          <Path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" {...common} />
          <Circle cx="12" cy="10" r="3" {...common} />
        </>
      ) : name === 'keyRound' ? (
        <>
          <Path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z" {...common} />
          <Circle cx="16.5" cy="7.5" r=".5" fill={color} stroke={color} />
        </>
      ) : name === 'lockKeyhole' ? (
        <>
          <Circle cx="12" cy="16" r="1" {...common} />
          <Rect x="3" y="10" width="18" height="12" rx="2" {...common} />
          <Path d="M7 10V7a5 5 0 0 1 10 0v3" {...common} />
        </>
      ) : name === 'shieldCheck' ? (
        <>
          <Path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" {...common} />
          <Path d="m9 12 2 2 4-4" {...common} />
        </>
      ) : name === 'check' ? (
        <Path d="M20 6 9 17l-5-5" {...common} />
      ) : name === 'checkCircle' ? (
        <>
          <Circle cx="12" cy="12" r="10" {...common} />
          <Path d="m9 12 2 2 4-4" {...common} />
        </>
      ) : name === 'alertCircle' ? (
        <>
          <Circle cx="12" cy="12" r="10" {...common} />
          <Line x1="12" x2="12" y1="8" y2="12" {...common} />
          <Line x1="12" x2="12.01" y1="16" y2="16" {...common} />
        </>
      ) : name === 'clock' ? (
        <>
          <Circle cx="12" cy="12" r="10" {...common} />
          <Polyline points="12 6 12 12 16 14" {...common} />
        </>
      ) : name === 'externalLink' ? (
        <>
          <Path d="M15 3h6v6" {...common} />
          <Path d="M10 14 21 3" {...common} />
          <Path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" {...common} />
        </>
      ) : name === 'save' ? (
        <>
          <Path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" {...common} />
          <Path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7" {...common} />
          <Path d="M7 3v4a1 1 0 0 0 1 1h7" {...common} />
        </>
      ) : name === 'userRound' ? (
        <>
          <Circle cx="12" cy="8" r="5" {...common} />
          <Path d="M20 21a8 8 0 0 0-16 0" {...common} />
        </>
      ) : name === 'logOut' ? (
        <>
          <Path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" {...common} />
          <Polyline points="16 17 21 12 16 7" {...common} />
          <Line x1="21" x2="9" y1="12" y2="12" {...common} />
        </>
      ) : name === 'menu' ? (
        <>
          <Line x1="4" x2="20" y1="12" y2="12" {...common} />
          <Line x1="4" x2="20" y1="6" y2="6" {...common} />
          <Line x1="4" x2="20" y1="18" y2="18" {...common} />
        </>
      ) : name === 'chevronLeft' ? (
        <Path d="m15 18-6-6 6-6" {...common} />
      ) : name === 'chevronDown' ? (
        <Path d="m6 9 6 6 6-6" {...common} />
      ) : name === 'x' ? (
        <>
          <Path d="M18 6 6 18" {...common} />
          <Path d="m6 6 12 12" {...common} />
        </>
      ) : name === 'camera' ? (
        <>
          <Path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" {...common} />
          <Circle cx="12" cy="13" r="3" {...common} />
        </>
      ) : name === 'cameraOff' ? (
        <>
          <Line x1="2" x2="22" y1="2" y2="22" {...common} />
          <Path d="M7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16" {...common} />
          <Path d="M9.5 4h5L17 7h3a2 2 0 0 1 2 2v7.5" {...common} />
          <Path d="M14.121 15.121A3 3 0 1 1 9.88 10.88" {...common} />
        </>
      ) : name === 'qrCode' ? (
        <>
          <Rect width="5" height="5" x="3" y="3" rx="1" {...common} />
          <Rect width="5" height="5" x="16" y="3" rx="1" {...common} />
          <Rect width="5" height="5" x="3" y="16" rx="1" {...common} />
          <Path d="M21 16h-3a2 2 0 0 0-2 2v3" {...common} />
          <Path d="M21 21v.01" {...common} />
          <Path d="M12 7v3a2 2 0 0 1-2 2H7" {...common} />
          <Path d="M3 12h.01" {...common} />
          <Path d="M12 3h.01" {...common} />
          <Path d="M12 16v.01" {...common} />
          <Path d="M16 12h1" {...common} />
          <Path d="M21 12v.01" {...common} />
          <Path d="M12 21v-1" {...common} />
        </>
      ) : (
        <>
          <Rect width="18" height="18" x="3" y="3" rx="2" ry="2" {...common} />
          <Circle cx="9" cy="9" r="2" {...common} />
          <Path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" {...common} />
        </>
      )}
    </Svg>
  );
}
