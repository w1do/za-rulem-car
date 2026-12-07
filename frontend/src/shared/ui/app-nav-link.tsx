import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';

import { cn } from '@/shared/lib/utils';

type NavLinkVariant = 'pill' | 'tab' | 'sidebar';

const baseClasses = 'inline-flex items-center gap-2 text-sm font-medium transition-colors duration-200';

const variantClasses: Record<NavLinkVariant, string> = {
  pill: 'rounded-lg px-3 py-1.5 text-muted-foreground hover:bg-secondary/60 hover:text-foreground',
  tab: 'border-b-2 border-transparent px-1 py-2.5 text-muted-foreground hover:text-foreground',
  sidebar:
    'w-full rounded-lg px-3 py-2 text-muted-foreground hover:bg-secondary/60 hover:text-foreground',
};

const activeClasses: Record<NavLinkVariant, string> = {
  pill: 'bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary',
  tab: 'border-primary text-primary',
  sidebar: 'bg-primary/15 text-primary hover:bg-primary/15 hover:text-primary',
};

interface AppNavLinkProps {
  to: string;
  end?: boolean;
  icon?: LucideIcon;
  variant?: NavLinkVariant;
  children: ReactNode;
  className?: string;
}

export function AppNavLink({
  to,
  end,
  icon: Icon,
  variant = 'pill',
  children,
  className,
}: AppNavLinkProps) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(baseClasses, variantClasses[variant], isActive && activeClasses[variant], className)
      }
    >
      {Icon ? <Icon className="size-4 shrink-0" /> : null}
      {children}
    </NavLink>
  );
}
