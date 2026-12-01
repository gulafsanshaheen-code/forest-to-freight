import { createFileRoute, Link } from "@tanstack/react-router";
import { openCookieSettings } from "@/components/cookie-banner";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/cookies")({ head: () => pageHead("Cookie policy", "Which cookies and storage this site uses."), component: Cookies });

function Cookies() {
  return (
    <main id="main" className="mx-auto max-w-2xl px-6 py-16">
      <Link to="/site" className="text-sm text-muted-foreground underline underline-offset-4">← Back</Link>
      <h1 className="mt-6 text-4xl font-semibold">Cookie policy</h1>
      <p className="mt-2 text-sm text-muted-foreground">Placeholder text for the demo — replace with your own policy.</p>
      <div className="mt-8 space-y-6 leading-relaxed">
        <section><h2 className="text-xl font-semibold">Strictly necessary</h2><p className="mt-2">Needed for the site to work, such as keeping you signed in and remembering your cookie choice. These are always on.</p></section>
        <section><h2 className="text-xl font-semibold">Optional measurement</h2><p className="mt-2">Only with your consent. Nothing optional runs before you choose Accept.</p></section>
        <section><h2 className="text-xl font-semibold">Change your choice</h2><p className="mt-2"><button type="button" onClick={openCookieSettings} className="underline">Open cookie settings</button></p></section>
      </div>
    </main>
  );
}
