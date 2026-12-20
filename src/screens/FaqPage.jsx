import React, { useState } from "react";
import { ArrowRight, MessageCircle, Phone, Plus, Search } from "lucide-react";
import { PageHead } from "../components/PageKit";
import { HELP_CENTRE } from "../data/helpCentre";

// [text](/path) in the FAQ wording becomes a link.
export function Rich({ text }) {
  return text.split(/(\[[^\]]+\]\(\/[^)]*\))/).map((part, index) => {
    const link = part.match(/^\[([^\]]+)\]\((.*)\)$/);
    return link ? (
      <a key={index} href={link[2]} className="text-link">
        {link[1]}
      </a>
    ) : (
      part
    );
  });
}

export function Answer({ item }) {
  return (
    <div className="help-answer">
      {item.a.map((text) => (
        <p key={text}>
          <Rich text={text} />
        </p>
      ))}
      {item.list && (
        <ul>
          {item.list.map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
      )}
      {item.link && (
        <a href={item.link[1]} className="help-more">
          {item.link[0]}
          <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
        </a>
      )}
    </div>
  );
}

const plain = (text) => text.toLowerCase().replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");
const matches = (item, query) =>
  plain([item.q, ...item.a, ...(item.list || [])].join(" ")).includes(query);

export default function FaqPage() {
  const [category, setCategory] = useState(HELP_CENTRE[0].id);
  const [query, setQuery] = useState("");
  const wanted = query.trim().toLowerCase();

  // Searching looks through every category; otherwise one category shows.
  const groups = wanted
    ? HELP_CENTRE.map((group) => ({
        ...group,
        items: group.items.filter((item) => matches(item, wanted)),
      })).filter((group) => group.items.length)
    : HELP_CENTRE.filter((group) => group.id === category);
  const found = groups.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <>
      <PageHead title="Questions, answered.">
        <label className="help-search">
          <Search size={19} aria-hidden="true" />
          <span className="sr-only">Search the help centre</span>
          <input
            type="search"
            placeholder="Search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      </PageHead>

      <div className="wrap help-layout py-10 md:py-14">
        <nav className="help-nav" aria-label="FAQ categories">
          {HELP_CENTRE.map((group) => (
            <button
              key={group.id}
              type="button"
              aria-pressed={!wanted && group.id === category}
              onClick={() => {
                setQuery("");
                setCategory(group.id);
              }}
            >
              {group.title}
              <span className="tnum">{group.items.length}</span>
            </button>
          ))}
        </nav>

        <div className="min-w-0">
          {wanted && (
            <p className="mb-5 text-[14px] text-muted" aria-live="polite">
              {found} {found === 1 ? "answer" : "answers"} for “{query.trim()}”
            </p>
          )}
          {groups.map((group) => (
            <section key={group.id} className="help-group" aria-labelledby={`faq-${group.id}`}>
              <h2 id={`faq-${group.id}`} className="help-title">
                {group.title}
              </h2>
              <div className="border-t border-ink/10">
                {group.items.map((item, index) => (
                  <details key={item.q} className="question" open={!wanted && index === 0}>
                    <summary>
                      {item.q}
                      <Plus size={18} aria-hidden="true" />
                    </summary>
                    <Answer item={item} />
                  </details>
                ))}
              </div>
            </section>
          ))}
          {wanted && !found && (
            <p className="py-10 text-center text-muted">
              Nothing matches “{query.trim()}”. Try another word, or contact us below.
            </p>
          )}

          <aside className="help-contact">
            <div>
              <h2>Still have a question?</h2>
              <p>Text or call 605-524-2800, or send us a message.</p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <a href="sms:6055242800" className="btn btn-white">
                <MessageCircle size={16} aria-hidden="true" />
                Text us
              </a>
              <a href="tel:6055242800" className="btn btn-line-light">
                <Phone size={16} aria-hidden="true" />
                Call
              </a>
              <a href="/contact" className="btn btn-line-light">
                Contact us
                <ArrowRight size={16} aria-hidden="true" />
              </a>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
