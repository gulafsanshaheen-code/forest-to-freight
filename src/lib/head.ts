import { APP } from "@/config/app";

/** Standard head() for a page: title, description and share tags. */
export function pageHead(title: string, description: string, opts: { noindex?: boolean } = {}) {
  const t = `${title} — ${APP.name}`;
  const meta: Record<string, string>[] = [
    { title: t },
    { name: "description", content: description },
    { property: "og:title", content: t },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ];
  if (opts.noindex) meta.push({ name: "robots", content: "noindex" });
  return { meta };
}
