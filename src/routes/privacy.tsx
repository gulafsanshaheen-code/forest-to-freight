import { createFileRoute, Link } from "@tanstack/react-router";
import { APP } from "@/config/app";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: `Privacy policy — ${APP.name}` },
      { name: "description", content: `How ${APP.name} handles data and cookies.` },
      { property: "og:title", content: `Privacy policy — ${APP.name}` },
      { property: "og:description", content: `How ${APP.name} handles data and cookies.` },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Privacy,
});

function Privacy() {
  return (
    <main id="main" className="mx-auto max-w-2xl px-6 py-16">
      <Link to="/" className="text-sm text-muted-foreground underline underline-offset-4">← Back</Link>
      <h1 className="mt-6 text-4xl font-semibold">Privacy policy</h1>
      <p className="mt-2 text-sm text-muted-foreground">Placeholder text for the demo — replace with your own policy.</p>
      <div className="mt-8 space-y-6 leading-relaxed">
        <section><h2 className="text-xl font-semibold">What we collect</h2><p className="mt-2">Account details you use to sign in, and the business records you enter into {APP.name}.</p></section>
        <section><h2 className="text-xl font-semibold">Visit measurement</h2><p className="mt-2">We count page visits without identifying you. With your consent we also measure clicks to improve the site. You can change this at any time in Cookie settings.</p></section>
        <section><h2 className="text-xl font-semibold">Necessary storage</h2><p className="mt-2">Our hosting sets one strictly necessary cookie so pages load reliably, and your sign-in session is kept in your browser.</p></section>
        <section><h2 className="text-xl font-semibold">Contact</h2><p className="mt-2">Questions about your data: privacy@timbertrade.demo</p></section>
      </div>
    </main>
  );
}
