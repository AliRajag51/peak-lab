import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";

/*
 * The page asked for, as the server knows it (src/app/[[...slug]]/page.jsx): its path and
 * query, the time, and the WordPress text it shows. The server and the browser's first
 * render both read it from here, so they always draw the same page.
 */
export const Place = createContext({ path: "/", search: "", now: 0, content: null });

const never = () => () => {};

/** False on the server and while the server's page is being taken over, true from then on. */
export const useHydrated = () => useSyncExternalStore(never, () => true, () => false);

/** The address's query (?category=…), on the server too. */
export function useSearch() {
  const place = useContext(Place);
  const hydrated = useHydrated();
  return new URLSearchParams(hydrated ? location.search : place.search);
}

const CHANGE = "peak:navigate";
const SERVER_PATHS = /^\/(checkout|api|shipping-claims)(\/|\?|#|$)/;

const toHash = (hash, behavior) => {
  const target = hash && document.getElementById(hash.slice(1));
  if (target) target.scrollIntoView({ behavior });
  return Boolean(target);
};

export function navigate(to) {
  const url = new URL(to, location.origin);
  const samePage = url.pathname === location.pathname;
  history.pushState(null, "", url);
  if (samePage && url.hash) {
    toHash(url.hash, "smooth");
    return;
  }
  window.dispatchEvent(new Event(CHANGE));
}

// A click shows at once (the pressed link, a closing panel, the loading bar), and
// the new page is built in the next frame: building it takes long enough on a
// slower computer that the click felt dead.
let leaving = 0;
export function follow(to) {
  const turn = ++leaving;
  document.documentElement.classList.add("is-leaving");
  requestAnimationFrame(() =>
    setTimeout(() => {
      if (turn !== leaving) return; // another link was pressed meanwhile
      try {
        navigate(to);
      } finally {
        requestAnimationFrame(() => document.documentElement.classList.remove("is-leaving"));
      }
    }),
  );
}

// Current path. Also turns clicks on ordinary <a href="/..."> links into
// in-app navigation, so components can keep using plain anchors.
export function usePath() {
  const asked = useContext(Place);
  const hydrated = useHydrated();
  const [{ path, moves }, setPlace] = useState(() => ({ path: hydrated ? location.pathname : asked.path, moves: 0 }));

  // Once the new page has rendered: the section asked for, else the top.
  useEffect(() => {
    if (toHash(location.hash, "instant") || !moves) return;
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [moves]);

  useEffect(() => {
    const update = () =>
      setPlace((place) => ({ ...place, path: location.pathname }));
    const moved = () =>
      setPlace((place) => ({ path: location.pathname, moves: place.moves + 1 }));
    const click = (event) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest?.("a[href^='/']");
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      // Handled by the server, never by this router: /checkout hands off to the
      // native WooCommerce checkout, /api/* are server routes, /shipping-claims opens the claims site.
      if (SERVER_PATHS.test(link.getAttribute("href"))) return;
      event.preventDefault();
      follow(link.getAttribute("href"));
    };
    window.addEventListener("popstate", update);
    window.addEventListener(CHANGE, moved);
    document.addEventListener("click", click);
    return () => {
      window.removeEventListener("popstate", update);
      window.removeEventListener(CHANGE, moved);
      document.removeEventListener("click", click);
    };
  }, []);

  return path;
}
