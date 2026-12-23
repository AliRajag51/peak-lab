import React, { useContext, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, Check, Clock, FileCheck, FlaskConical, Link2, ShieldCheck } from "lucide-react";
import { products, bestsellers } from "../data/products";
import { PageHead, Ridges } from "../components/PageKit";
import ProductCard from "../components/ProductCard";
import NotFound from "./NotFound";
import { Place } from "../router";

/*
 * The blog: WordPress posts (src/lib/wp/posts.js, /api/blog), so a post published
 * in WordPress shows here by itself. The article is a safe tree built on the
 * server (src/lib/rich-text.js), rendered as React elements, never as HTML.
 * The wording around the articles is the storefront's own.
 */

/* ---------- data ---------- */

let listCache = null;
const postCache = new Map();

function useBlogList() {
  // The posts the server sent with this page, if it was a blog page.
  const sent = useContext(Place).content?.posts;
  const [state, setState] = useState(() => {
    const posts = listCache || sent;
    return posts ? { posts, ready: true } : { posts: [], ready: false };
  });
  useEffect(() => {
    if (sent && !listCache) {
      listCache = sent;
      return undefined;
    }
    let alive = true;
    fetch("/api/blog")
      .then((r) => (r.ok ? r.json() : { posts: [] }))
      .then((data) => {
        listCache = data.posts || [];
        if (alive) setState({ posts: listCache, ready: true });
      })
      .catch(() => alive && setState((s) => ({ ...s, ready: true })));
    return () => {
      alive = false;
    };
  }, [sent]);
  return state;
}

function useBlogPost(slug) {
  const { content } = useContext(Place);
  const sent = content?.post?.slug === slug ? content.post : null;
  const [state, setState] = useState(() => {
    const post = postCache.get(slug) || sent;
    return post ? { post, status: "ready" } : { post: null, status: "loading" };
  });
  useEffect(() => {
    if (sent && !postCache.has(slug)) {
      postCache.set(slug, sent);
      return undefined;
    }
    let alive = true;
    if (postCache.has(slug)) setState({ post: postCache.get(slug), status: "ready" });
    fetch(`/api/blog/${encodeURIComponent(slug)}`)
      .then((r) => (r.status === 404 ? { missing: true } : r.ok ? r.json() : { failed: true }))
      .then((data) => {
        if (!alive) return;
        if (data.post) {
          postCache.set(slug, data.post);
          setState({ post: data.post, status: "ready" });
        } else setState((s) => (s.post ? s : { post: null, status: data.missing ? "missing" : "failed" }));
      })
      .catch(() => alive && setState((s) => (s.post ? s : { post: null, status: "failed" })));
    return () => {
      alive = false;
    };
  }, [slug, sent]);
  return state;
}

const dateText = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
};
const minutesOf = (post) => post.minutes || Math.max(1, Math.round((post.excerpt || "").split(/\s+/).length / 40));

/* The name a product goes by: "CJC-1295 No DAC + Ipamorelin – 5mg + 5mg" -> "cjc-1295 no dac + ipamorelin". */
const shortName = (name) => String(name || "").replace(/\s+[–-]\s+.*$/, "").replace(/\s*\(.*\)\s*$/, "").trim();
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const SHELF = { peptides: 0, glps: 1, blends: 2, sprays: 3 };

/* Products a post is about: those named in its title (TB-500, BPC-157); vials before sprays and blends. */
function productsFor(post, limit = 2) {
  const title = ` ${String(post?.title || "").toLowerCase()} `;
  return products
    .filter((p) => p.category !== "membership" && p.category !== "kits" && !/storage case/i.test(p.name))
    .map((p) => ({ p, key: shortName(p.name).toLowerCase() }))
    .filter(({ key }) => key.length >= 3 && new RegExp(`[^a-z0-9]${escape(key)}[^a-z0-9]`).test(title))
    .sort((a, b) => (SHELF[a.p.category] ?? 9) - (SHELF[b.p.category] ?? 9) || b.key.length - a.key.length)
    .map(({ p }) => p)
    .slice(0, limit);
}

const isCoaPost = (post) => /\bcoa\b|certificate of analysis/i.test(`${post?.title} ${(post?.tags || []).join(" ")}`);

/* ---------- covers ---------- */

/* WordPress's cover when the post has one; otherwise a cover in the label's colours with the product it is about. */
function Cover({ post, size = "card" }) {
  if (post.cover?.src) {
    return (
      <div className={`blog-cover blog-cover-${size}`}>
        <img src={post.cover.src} alt={post.cover.alt || ""} loading={size === "hero" ? "eager" : "lazy"} className="blog-cover-photo" />
      </div>
    );
  }
  const [product] = productsFor(post, 1);
  const coa = isCoaPost(post);
  return (
    <div className={`blog-cover blog-cover-${size} blog-cover-made`} aria-hidden="true">
      <Ridges />
      <span className="blog-cover-grid" />
      {product?.imageLarge || product?.image ? (
        <img src={product.imageLarge || product.image} alt="" loading="lazy" className="blog-cover-vial" />
      ) : (
        <span className="blog-cover-icon">{coa ? <FileCheck size={size === "hero" ? 64 : 44} strokeWidth={1.4} /> : <FlaskConical size={size === "hero" ? 64 : 44} strokeWidth={1.4} />}</span>
      )}
      <span className="blog-cover-word">{product ? shortName(product.name) : coa ? "COA" : "Research"}</span>
    </div>
  );
}

function Meta({ post, light = false }) {
  return (
    <p className={`blog-meta${light ? " is-light" : ""}`}>
      <span>
        <CalendarDays size={14} aria-hidden="true" /> {dateText(post.date)}
      </span>
      <span>
        <Clock size={14} aria-hidden="true" /> {minutesOf(post)} min read
      </span>
    </p>
  );
}

const label = (post) => post.categories?.[0] || "Research";

/* ---------- the list ---------- */

function PostCard({ post }) {
  return (
    <article className="blog-card group">
      <a href={`/blog/${post.slug}`} className="blog-card-link" aria-label={post.title}>
        <Cover post={post} />
        <div className="blog-card-body">
          <span className="blog-chip">{label(post)}</span>
          <h3 className="blog-card-title">{post.title}</h3>
          <p className="blog-card-excerpt">{post.excerpt}</p>
          <div className="blog-card-foot">
            <Meta post={post} />
            <span className="blog-read">
              Read <ArrowRight size={15} aria-hidden="true" />
            </span>
          </div>
        </div>
      </a>
    </article>
  );
}

function FeaturedPost({ post }) {
  return (
    <article className="blog-featured group">
      <a href={`/blog/${post.slug}`} className="blog-featured-link">
        <Cover post={post} size="wide" />
        <div className="blog-featured-body">
          <p className="eyebrow text-blue-deep">Latest article</p>
          <span className="blog-chip mt-4">{label(post)}</span>
          <h2 className="blog-featured-title">{post.title}</h2>
          <p className="blog-featured-excerpt">{post.excerpt}</p>
          <Meta post={post} />
          <span className="btn btn-ink mt-6 self-start">
            Read the article <ArrowRight size={16} aria-hidden="true" />
          </span>
        </div>
      </a>
    </article>
  );
}

function Skeleton() {
  return (
    <div className="grid gap-6 md:grid-cols-3" aria-busy="true" aria-label="Loading articles">
      {[0, 1, 2].map((i) => (
        <div key={i} className="blog-card blog-skeleton">
          <div className="blog-cover blog-cover-card" />
          <div className="blog-card-body">
            <span className="block h-4 w-20 rounded-full bg-ink/10" />
            <span className="mt-4 block h-6 w-11/12 rounded bg-ink/10" />
            <span className="mt-3 block h-4 w-full rounded bg-ink/5" />
            <span className="mt-2 block h-4 w-4/5 rounded bg-ink/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function BlogIndex() {
  const { posts, ready } = useBlogList();
  const [topic, setTopic] = useState("All");
  const topics = useMemo(() => ["All", ...new Set(posts.flatMap((p) => p.categories || []))], [posts]);
  const shown = topic === "All" ? posts : posts.filter((p) => (p.categories || []).includes(topic));
  const [first, ...rest] = shown;

  return (
    <>
      <PageHead title="The Peak Lab Blog" icon={BookOpen}>
        Clear, referenced overviews of the compounds we carry, how every batch is tested, and how to read a
        certificate of analysis.
      </PageHead>

      <section className="wrap py-12 md:py-16" aria-label="Articles">
        {topics.length > 2 && (
          <div className="blog-topics" role="tablist" aria-label="Topics">
            {topics.map((t) => (
              <button key={t} type="button" role="tab" aria-selected={topic === t} className={`blog-topic${topic === t ? " is-on" : ""}`} onClick={() => setTopic(t)}>
                {t}
              </button>
            ))}
          </div>
        )}

        {!ready ? (
          <Skeleton />
        ) : !first ? (
          <div className="page-card mx-auto max-w-xl text-center">
            <BookOpen size={34} className="mx-auto text-blue-deep" aria-hidden="true" />
            <h2 className="mt-3 font-display text-2xl font-bold tracking-[-0.03em]">New articles are on the way</h2>
            <p className="mt-2 text-muted">In the meantime, every batch's results are on the COA page.</p>
            <a href="/coa" className="btn btn-ink mt-6">View COAs</a>
          </div>
        ) : (
          <>
            <FeaturedPost post={first} />
            {rest.length > 0 && (
              <>
                <h2 className="h-section mt-16 text-[clamp(1.6rem,2.6vw,2.4rem)]">More articles</h2>
                <div className="mt-7 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {rest.map((post) => (
                    <PostCard key={post.slug} post={post} />
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </section>

      <section className="px-3 pb-14 sm:px-5 md:pb-20" aria-label="Quality">
        <div className="blog-band mx-auto max-w-7xl">
          <ShieldCheck size={30} strokeWidth={1.8} className="text-blue-deep" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-[22px] font-bold tracking-[-0.02em]">Every batch is third-party tested</h2>
            <p className="mt-1 text-muted">HPLC purity and mass spectrometry identity, published for every lot we ship.</p>
          </div>
          <a href="/coa" className="btn btn-line">View COAs</a>
          <a href="/shop" className="btn btn-ink">Shop peptides</a>
        </div>
      </section>
    </>
  );
}

/* ---------- the article ---------- */

const BLOCKS = new Set(["p", "h2", "h3", "h4", "ul", "ol", "li", "blockquote", "table", "thead", "tbody", "tr", "th", "td", "hr", "br", "img", "figcaption", "strong", "em", "u", "a", "code", "sup", "sub"]);

function Rich({ nodes }) {
  return nodes.map((node, index) => <RichNode key={index} node={node} />);
}

function RichNode({ node }) {
  if (typeof node === "string") return node;
  const { tag, attrs, children } = node;
  if (!BLOCKS.has(tag)) return <Rich nodes={children} />;
  if (tag === "br" || tag === "hr") return React.createElement(tag);
  if (tag === "img") return <img src={attrs.src} alt={attrs.alt || ""} width={attrs.width} height={attrs.height} loading="lazy" className="blog-figure" />;
  if (tag === "table") {
    return (
      <div className="blog-table">
        <table>
          <Rich nodes={children} />
        </table>
      </div>
    );
  }
  const props = { ...attrs };
  if (tag === "th" || tag === "td") {
    if (props.colSpan) props.colSpan = Number(props.colSpan);
  }
  return React.createElement(tag, props, <Rich nodes={children} />);
}

/* The section in view, for the table of contents. */
function useActiveHeading(ids) {
  const [active, setActive] = useState(ids[0] || null);
  useEffect(() => {
    if (!ids.length || typeof IntersectionObserver === "undefined") return;
    const seen = new Map();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => seen.set(e.target.id, e.isIntersecting));
        const first = ids.find((id) => seen.get(id));
        if (first) setActive(first);
      },
      { rootMargin: "-90px 0px -65% 0px" },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [ids.join("|")]); // eslint-disable-line react-hooks/exhaustive-deps
  return active;
}

function Contents({ headings }) {
  const active = useActiveHeading(headings.map((h) => h.id));
  if (headings.length < 2) return null;
  const go = (event, id) => {
    event.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    history.replaceState(null, "", `#${id}`);
  };
  return (
    <nav className="blog-toc" aria-label="On this page">
      <p className="blog-aside-title">On this page</p>
      <ol>
        {headings.map((h) => (
          <li key={h.id}>
            <a href={`#${h.id}`} onClick={(e) => go(e, h.id)} className={active === h.id ? "is-on" : undefined}>
              {h.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function ShareLink() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(location.href.split("#")[0]);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };
  return (
    <button type="button" className="btn btn-line" onClick={copy}>
      {copied ? <Check size={16} aria-hidden="true" /> : <Link2 size={16} aria-hidden="true" />}
      {copied ? "Link copied" : "Copy link"}
    </button>
  );
}

function ArticleSkeleton() {
  return (
    <div className="wrap max-w-3xl py-12" aria-busy="true" aria-label="Loading the article">
      {[100, 92, 96, 70, 0, 95, 88, 60].map((w, i) => (
        <span key={i} className={`block rounded bg-ink/[0.07] ${w ? "mt-3 h-4" : "mt-8 h-7"}`} style={{ width: `${w || 55}%` }} />
      ))}
    </div>
  );
}

export function BlogPost({ slug }) {
  const { post, status } = useBlogPost(slug);
  const { posts } = useBlogList();

  useEffect(() => {
    if (post?.title) document.title = `${post.title} | Peak Lab Peptides`;
  }, [post?.title]);

  if (status === "missing") return <NotFound />;

  const about = post ? productsFor(post) : [];
  const picks = about.length ? about : bestsellers.slice(0, 2);
  const more = posts.filter((p) => p.slug !== slug).slice(0, 3);

  return (
    <>
      <header className="page-head blog-head">
        <Ridges />
        <div className="wrap">
          <nav className="blog-crumbs" aria-label="Breadcrumb">
            <a href="/blog">
              <ArrowLeft size={15} aria-hidden="true" /> Blog
            </a>
            {post && <span aria-hidden="true">/</span>}
            {post && <span>{label(post)}</span>}
          </nav>
          <h1>{post ? post.title : status === "failed" ? "This article could not be loaded" : "\u00a0"}</h1>
          {post && (
            <div className="blog-head-meta">
              <span className="blog-author">
                <span className="blog-author-mark" aria-hidden="true">PL</span>
                {post.author}
              </span>
              <Meta post={post} light />
            </div>
          )}
        </div>
      </header>

      {!post ? (
        status === "failed" ? (
          <div className="wrap py-16 text-center">
            <p className="text-muted">Please try again in a moment.</p>
            <a href="/blog" className="btn btn-ink mt-6">All articles</a>
          </div>
        ) : (
          <ArticleSkeleton />
        )
      ) : (
        <>
          <div className="wrap blog-layout">
            <article className="blog-article">
              <div className="blog-article-cover">
                <Cover post={post} size="hero" />
              </div>
              <div className="blog-prose">
                <Rich nodes={post.nodes} />
              </div>

              <div className="blog-note">
                <FlaskConical size={18} aria-hidden="true" />
                <p>For laboratory research use only. Not for human or veterinary use. This article is for information and is not medical advice.</p>
              </div>

              <footer className="blog-article-foot">
                {post.tags?.length > 0 && (
                  <ul className="blog-tags" aria-label="Tags">
                    {post.tags.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                )}
                <ShareLink />
              </footer>
            </article>

            <aside className="blog-aside">
              {picks.length > 0 && (
                <div className="blog-aside-shop">
                  <p className="blog-aside-title">{about.length ? "In this article" : "Popular with researchers"}</p>
                  <ul className="grid gap-3">
                    {picks.map((product) => (
                      <ProductCard key={product.id} product={product} still />
                    ))}
                  </ul>
                </div>
              )}
              {isCoaPost(post) && (
                <a href="/verify" className="blog-aside-cta">
                  <FileCheck size={20} aria-hidden="true" />
                  <span>
                    <strong>Verify your batch</strong>
                    Look up the COA for the vial in your hands.
                  </span>
                  <ArrowRight size={16} aria-hidden="true" />
                </a>
              )}
              <Contents headings={post.headings || []} />
            </aside>
          </div>

          {more.length > 0 && (
            <section className="bg-ground" aria-labelledby="blog-more">
              <div className="wrap py-14 md:py-20">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <h2 id="blog-more" className="h-section text-[clamp(1.6rem,2.6vw,2.4rem)]">
                    Keep reading
                  </h2>
                  <a href="/blog" className="font-semibold text-blue-deep underline underline-offset-4 hover:text-ink">
                    All articles
                  </a>
                </div>
                <div className="mt-7 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {more.map((p) => (
                    <PostCard key={p.slug} post={p} />
                  ))}
                </div>
              </div>
            </section>
          )}
        </>
      )}
    </>
  );
}

/* An old WordPress post address (/what-is-bpc-157) opened inside the storefront: off to the blog article. */
export function PostOrNotFound({ slug }) {
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch(`/api/blog/${encodeURIComponent(slug)}`)
      .then((r) => {
        if (!alive) return;
        if (r.ok) {
          // replaces the old address in the history, then the router shows the article
          history.replaceState(null, "", `/blog/${slug}`);
          window.dispatchEvent(new Event("peak:navigate"));
        } else setMissing(true);
      })
      .catch(() => alive && setMissing(true));
    return () => {
      alive = false;
    };
  }, [slug]);
  return missing ? <NotFound /> : <div className="min-h-[50vh]" aria-busy="true" />;
}
