import Link from 'next/link';
import { ChevronRight, LayoutDashboard, Megaphone } from 'lucide-react';
import type { ReactNode } from 'react';

export default function SponsorHeader({ dashboard, title, children, actions }: {
  dashboard?: boolean;
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  const Icon = dashboard ? LayoutDashboard : Megaphone;
  return (
    <header className="border-b border-border bg-card dark:bg-card/50">
      <div className="mx-auto max-w-7xl px-4 pt-6 pb-8 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-7 flex items-center gap-2 text-[13px] text-muted-foreground">
          <Link href="/" className="hover:text-foreground hover:underline">Home</Link>
          <ChevronRight size={14} aria-hidden />
          <span aria-current="page" className="font-medium text-foreground">{dashboard ? 'Sponsor dashboard' : title}</span>
        </nav>
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="flex max-w-2xl items-start gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary sm:size-14">
              <Icon size={26} aria-hidden />
            </span>
            <div>
              <h1 className="text-3xl leading-tight font-bold tracking-tight sm:text-4xl">{title}</h1>
              {children}
            </div>
          </div>
          {actions}
        </div>
      </div>
    </header>
  );
}
