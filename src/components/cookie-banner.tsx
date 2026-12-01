import { useEffect, useRef, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { needsAnswer, onConsentChange, readChoice, saveChoices } from "@/lib/consent";

export const OPEN_COOKIE_SETTINGS = "open-cookie-settings";

export function openCookieSettings() {
  window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS));
}

export function CookieBanner() {
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [gpc, setGpc] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const onPolicy = pathname === "/privacy";
  const modal = open && !onPolicy;

  useEffect(() => {
    setGpc((navigator as unknown as { globalPrivacyControl?: boolean }).globalPrivacyControl === true);
    void needsAnswer(["analytics"]).then((n) => n && setOpen(true));
    const onOpen = () => {
      setAnalytics(readChoice("analytics") === "granted");
      setSettings(true);
      setOpen(true);
    };
    window.addEventListener(OPEN_COOKIE_SETTINGS, onOpen);
    const off = onConsentChange(() => setAnalytics(readChoice("analytics") === "granted"));
    return () => {
      window.removeEventListener(OPEN_COOKIE_SETTINGS, onOpen);
      off();
    };
  }, []);

  // Modal behaviour: inert page, scroll lock, focus trap. Plain panel on the policy page.
  useEffect(() => {
    const app = document.getElementById("app-content");
    if (!open) return;
    if (modal) {
      app?.setAttribute("inert", "");
      document.body.style.overflow = "hidden";
      panelRef.current?.querySelector<HTMLElement>("button")?.focus();
    } else {
      const h = panelRef.current?.offsetHeight ?? 0;
      document.body.style.paddingBottom = `${h}px`;
    }
    return () => {
      app?.removeAttribute("inert");
      document.body.style.overflow = "";
      document.body.style.paddingBottom = "";
    };
  }, [open, modal, settings]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!modal || e.key !== "Tab" || !panelRef.current) return;
    const f = panelRef.current.querySelectorAll<HTMLElement>("button, a[href], [role=switch]");
    const first = f[0];
    const last = f[f.length - 1];
    if (!first || !last) return;
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  const decide = (choice: "granted" | "denied") => {
    saveChoices({ analytics: choice });
    setOpen(false);
    setSettings(false);
  };

  if (!open) return null;

  return (
    <div className={modal ? "fixed inset-0 z-[90] flex items-center justify-center bg-burgundy-deep/60 p-4" : "fixed inset-x-0 bottom-0 z-[90] p-3"}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal={modal ? true : undefined}
        aria-labelledby="cookie-title"
        onKeyDown={onKeyDown}
        className="mx-auto w-full max-w-lg rounded-3xl border bg-card p-6 text-card-foreground shadow-2xl"
      >
        <h2 id="cookie-title" className="text-2xl font-semibold">
          {settings ? "Cookie settings" : "Your privacy"}
        </h2>
        {!settings ? (
          <p className="mt-3 text-sm text-muted-foreground">
            We count visits without identifying you. If you accept, we also measure clicks. This helps us improve the site.{" "}
            <Link to="/privacy" className="font-medium text-foreground underline underline-offset-4">Privacy policy</Link>
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {gpc ? <p className="text-sm text-muted-foreground">Your browser's privacy signal applies, so optional measurement stays off.</p> : null}
            <div className="flex items-center justify-between gap-4 rounded-2xl bg-muted p-4">
              <div>
                <p className="font-medium">Necessary</p>
                <p className="text-sm text-muted-foreground">Sign-in and keeping the site working. Always on.</p>
              </div>
              <span className="text-sm font-medium">Always on</span>
            </div>
            <label className="flex items-center justify-between gap-4 rounded-2xl bg-muted p-4">
              <div>
                <p className="font-medium">Analytics, provided by Lovable</p>
                <p className="text-sm text-muted-foreground">Measures clicks to help us improve the site.</p>
              </div>
              <Switch checked={!gpc && analytics} disabled={gpc} onCheckedChange={setAnalytics} aria-label="Analytics" />
            </label>
          </div>
        )}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <Button variant="outline" size="lg" className="rounded-full" onClick={() => decide("denied")}>Deny</Button>
          <Button variant="outline" size="lg" className="rounded-full" onClick={() => decide("granted")}>Accept</Button>
        </div>
        <div className="mt-3 text-center">
          {settings ? (
            <Button variant="link" onClick={() => decide(analytics && !gpc ? "granted" : "denied")}>Save settings</Button>
          ) : (
            <Button variant="link" onClick={() => { setAnalytics(readChoice("analytics") === "granted"); setSettings(true); }}>Settings</Button>
          )}
        </div>
      </div>
    </div>
  );
}
