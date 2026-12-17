import { PRIMARY_NAVIGATION } from '../../data/navigation';

export function HeaderNavigation() {
  return (
    <nav
      aria-label="Main navigation"
      className="absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 items-center gap-8 nav:flex"
    >
      {PRIMARY_NAVIGATION.map((item) => (
        <a
          key={item.href}
          href={item.href}
          className="nav-link focus-ring relative rounded-sm py-1 text-[13.5px] font-normal text-zinc-400 transition-colors duration-150 hover:text-zinc-100"
        >
          {item.label}
        </a>
      ))}
    </nav>
  );
}
