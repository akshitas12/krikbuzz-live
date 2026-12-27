import { Bot, House, MessageCircle, Radio, Target, Trophy, User } from 'lucide-react';
import { useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { useOnline } from '../offline';

const LINKS = [
  { to: '/', label: 'Home', icon: House },
  { to: '/match', label: 'Live', icon: Radio },
  { to: '/predict', label: 'Predict', icon: Target },
  { to: '/fanzone', label: 'Fan Zone', icon: MessageCircle },
  { to: '/leaderboard', label: 'Ranks', icon: Trophy, desktopOnly: true },
  { to: '/ask', label: 'Ask AI', icon: Bot, desktopOnly: true },
  { to: '/profile', label: 'Profile', icon: User },
];

export default function Layout() {
  const { pathname } = useLocation();
  const online = useOnline();

  // Name the browser tab after the page, which screen readers announce
  useEffect(() => {
    const page = LINKS.find((link) => link.to === pathname)?.label;
    document.title = page ? `${page} · Krikbuzz Live` : 'Krikbuzz Live';
  }, [pathname]);

  return (
    <div className="min-h-screen md:flex">
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:z-20 focus:bg-violet focus:p-3 focus:text-white">
        Skip to content
      </a>
      {/* Bottom bar on phones, sidebar on larger screens */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-10 flex justify-around border-t border-line bg-card p-2
          md:sticky md:top-0 md:h-screen md:w-56 md:flex-col md:justify-start md:gap-1 md:border-t-0 md:border-r md:p-4"
      >
        <p className="mb-6 hidden font-display text-xl font-bold md:block">
          KRIKBUZZ <span className="text-lime">LIVE</span>
        </p>
        {LINKS.map(({ to, label, icon: Icon, desktopOnly }) => (
          <NavLink
            key={to}
            to={to}
            end
            className={({ isActive }) =>
              `${desktopOnly ? 'hidden md:flex' : 'flex'} flex-col items-center gap-1 rounded-lg px-3 py-2 text-sm md:flex-row md:gap-3 ${
                isActive ? 'bg-violet text-white' : 'text-muted hover:text-ink'
              }`
            }
          >
            <Icon size={20} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>

      <main id="content" tabIndex={-1} className="mx-auto w-full max-w-3xl p-4 pb-24 md:p-8">
        {!online && (
          <p role="status" className="mb-4 rounded-lg border border-extra p-3 text-extra">
            You are offline. Showing the last saved score.
          </p>
        )}
        <Outlet />
      </main>
    </div>
  );
}