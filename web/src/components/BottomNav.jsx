import { NavLink } from 'react-router-dom';
import { Radio, Disc3, IndianRupee, SlidersHorizontal } from 'lucide-react';

const TABS = [
  { to: '/', labelHi: 'Shift', labelDeva: 'शिफ़्ट', labelEn: 'Home', Icon: Radio },
  { to: '/tape', labelHi: 'Tape', labelDeva: 'टेप', labelEn: 'Timeline', Icon: Disc3 },
  { to: '/hisaab', labelHi: 'Hisaab', labelDeva: 'हिसाब', labelEn: 'Summary', Icon: IndianRupee },
  {
    to: '/settings',
    labelHi: 'Settings',
    labelDeva: 'सेटिंग्स',
    labelEn: 'Setup',
    Icon: SlidersHorizontal,
  },
];

export default function BottomNav({ language = 'hinglish' }) {
  return (
    <nav
      aria-label="Primary navigation"
      className="no-print shrink-0 border-t border-border bg-surface px-2 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-4 gap-1 py-1.5">
        {TABS.map(({ to, labelHi, labelDeva, labelEn, Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex min-h-tap flex-col items-center justify-center rounded-recorder px-1 py-1.5 transition-colors ${
                isActive ? 'text-brand' : 'text-muted hover:text-text'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon className="h-5 w-5" strokeWidth={isActive ? 2.25 : 1.75} />
                <span className="mt-1 text-xs font-semibold leading-none">
                  {language === 'deva' ? labelDeva : labelHi}
                </span>
                <span className="mt-0.5 text-[10px] leading-none opacity-75">
                  {labelEn}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
