import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/brand/illustrations";
import { openCookieSettings } from "@/components/cookie-banner";
import { TrustSignals } from '@/components/site/trust-signals';
import { APP } from "@/config/app";

export const Route = createFileRoute("/site")({ component: SiteLayout });

const NAV = [{ to: "/site", label: "Home", exact: true }, { to: "/site/products", label: "Products" }, { to: "/site/sourcing", label: "Sourcing" }, { to: "/site/about", label: "About" }, { to: "/site/contact", label: "Contact" }] as const;

function SiteLayout() {
  return (
    <div className="min-h-screen overflow-x-clip bg-background">
      <header className="sticky top-0 z-30 border-b border-cream/10 bg-burgundy/95 text-cream backdrop-blur">
        <nav className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-6 py-4" aria-label="Site">
          <Link to="/site" className="flex items-center gap-2"><LogoMark className="h-8 w-8 text-oak" /><span className="font-display text-xl font-semibold">{APP.name}</span></Link>
          <ul className="order-3 flex w-full gap-5 overflow-x-auto text-sm md:order-none md:w-auto">
            {NAV.map((n) => <li key={n.to}><Link to={n.to} activeOptions={{ exact: "exact" in n }} className="whitespace-nowrap text-cream/75 hover:text-cream" activeProps={{ className: "text-oak font-semibold" }}>{n.label}</Link></li>)}
          </ul>
          <div className="ml-auto flex gap-2">
            <Button asChild size="sm" className="rounded-full bg-oak text-burgundy-deep hover:bg-oak/90"><Link to="/b2b">B2B access</Link></Button>
            <Button asChild size="sm" variant="ghost" className="rounded-full text-cream hover:bg-cream/10 hover:text-cream"><Link to="/auth">Staff sign in</Link></Button>
          </div>
        </nav>
      </header>
      <main id="main"><Outlet /></main>
      <TrustSignals/>
      <footer className="border-t">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} {APP.name}. Demo site with placeholder content.</p>
          <div className="flex flex-wrap gap-5">
            <Link to="/privacy" className="hover:text-foreground">Privacy policy</Link>
            <Link to="/cookies" className="hover:text-foreground">Cookie policy</Link>
            <button type="button" onClick={openCookieSettings} className="hover:text-foreground">Cookie settings</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
