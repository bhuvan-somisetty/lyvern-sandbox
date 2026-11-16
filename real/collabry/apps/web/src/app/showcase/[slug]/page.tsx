import type { PublicShowcase } from "@collabry/shared-types";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Reveal } from "@/components/motion";
import { StagePill, typeLabels } from "@/components/projects/project-bits";
import { FeedbackForm } from "@/components/showcase/feedback-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { serverGet } from "@/lib/server-api";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";

// One request per render, shared by metadata and the page.
const load = cache(async (slug: string) => (await serverGet<PublicShowcase>(`/showcases/${encodeURIComponent(slug)}`))?.data ?? null);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const s = await load((await params).slug).catch(() => null);
  if (!s) return { title: "Showcase not found", robots: { index: false } };
  return {
    title: `${s.title}: ${s.headline}`,
    description: s.summary,
    alternates: { canonical: `/showcase/${s.slug}` },
    openGraph: { type: "article", title: s.title, description: s.headline, url: `/showcase/${s.slug}`, publishedTime: s.publishedAt },
  };
}

const safeHref = (u: string | null) => (u && /^https?:\/\//i.test(u) ? u : null);

export default async function ShowcaseDetail({ params }: { params: Promise<{ slug: string }> }) {
  const s = await load((await params).slug);
  if (!s) notFound();
  const demo = safeHref(s.demoUrl);
  const repo = safeHref(s.repoUrl);

  // Accurate structured data only: what the team published, nothing inferred.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: s.title,
    headline: s.headline,
    description: s.summary,
    url: `${site.url}/showcase/${s.slug}`,
    datePublished: s.publishedAt,
    ...(s.team.length ? { creator: s.team.map((m) => ({ "@type": "Person", name: m.fullName })) } : {}),
    ...(repo ? { codeRepository: repo } : {}),
  };

  return (
    <>
      <SiteNav />
      <main id="main" className="bg-charcoal">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
        <section className="grain relative isolate overflow-hidden bg-ink pb-20 pt-32 md:pb-28 md:pt-40">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="glow -right-32 top-0 size-[34rem] bg-aqua/40" />
            <div className="glow -left-40 bottom-[-10rem] size-[30rem] bg-sky/30 [animation-delay:-8s]" />
          </div>
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <Link href="/showcase" className="type-label text-mist hover:text-paper">
              ← All showcases
            </Link>
            <Reveal className="mt-8">
              <div className="flex flex-wrap items-center gap-2">
                <StagePill stage={s.stage} />
                <span className="type-label text-[var(--text-muted)]">{typeLabels[s.projectType]}</span>
                {s.repoLanguage && <span className="type-label rounded-full bg-white/10 px-2.5 py-1 text-mist">{s.repoLanguage}</span>}
              </div>
              <h1 className="type-wide mt-6 text-[clamp(3rem,9vw,7.5rem)]">{s.title}</h1>
              <p className="type-serif mt-6 max-w-4xl text-[clamp(1.5rem,3.5vw,2.5rem)] text-sky">{s.headline}</p>
              <div className="mt-10 flex flex-wrap gap-3">
                {demo && (
                  <a href={demo} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-2 rounded-full bg-rose px-7 py-4 font-semibold text-ink shadow-[0_18px_50px_-14px_#FF5A6A]">
                    Try it live <span aria-hidden>↗</span>
                  </a>
                )}
                {repo && (
                  <a href={repo} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-2 rounded-full border border-white/20 px-7 py-4 font-medium hover:border-chartreuse hover:text-chartreuse">
                    View the code{s.repoStars ? ` · ${s.repoStars} ${s.repoStars === 1 ? "star" : "stars"}` : ""}
                  </a>
                )}
              </div>
            </Reveal>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
          <div>
            <h2 className="type-label text-sky">The story</h2>
            <div className="mt-5 whitespace-pre-line text-lg leading-relaxed text-mist">{s.story}</div>
          </div>
          <aside className="space-y-6">
            <div>
              <div className="rounded-[var(--radius-card)] bg-paper p-7 text-charcoal">
                <h2 className="type-label text-emerald">The team</h2>
                {s.team.length === 0 ? (
                  <p className="mt-3 text-sm text-charcoal/75">This team chose not to list names publicly.</p>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {s.team.map((m) => (
                      <li key={m.username} className="flex items-baseline justify-between gap-3 border-b border-charcoal/10 pb-3 last:border-0 last:pb-0">
                        <span className="font-semibold">{m.fullName}</span>
                        <span className="type-label text-charcoal/60">{m.roleTitle}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="type-label mt-5 text-charcoal/60">Published {new Date(s.publishedAt).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}</p>
              </div>
            </div>
            <div>
              <FeedbackForm slug={s.slug} title={s.title} />
            </div>
          </aside>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
