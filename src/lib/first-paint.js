/*
 * Printed in <head> (src/app/layout.jsx) and run before the page is painted. The server
 * now sends each page complete, so the visitor sees it before React has started:
 *
 *  - "js": the scroll-in styles apply (src/styles.css, .js .reveal)
 *  - "age-ok": this visitor already passed the age gate, so it never flashes up
 *  - window.plEarly: buttons pressed before React has started are kept and pressed again
 *    once it has (replayEarlyClicks), and no form is sent by the browser itself
 */
export const FIRST_PAINT = [
  "(function(d,w){var r=d.documentElement;r.classList.add('js');",
  "try{if(localStorage.getItem('peak-age-ok')||sessionStorage.getItem('peak-age-ok')||/[?&]preview/.test(location.search))r.classList.add('age-ok')}catch(e){}",
  "var p=w.plEarly={ready:false,clicks:[]};",
  "d.addEventListener('click',function(e){if(p.ready)return;var b=e.target.closest&&e.target.closest('button');if(!b)return;e.preventDefault();if(p.clicks.length<10)p.clicks.push(b)},true);",
  "d.addEventListener('submit',function(e){if(!p.ready)e.preventDefault()},true);",
  "})(document,window);",
].join("");

/** The page works now: press what was pressed while it was starting, in the same order. */
export function replayEarlyClicks() {
  const early = window.plEarly;
  if (!early || early.ready) return;
  early.ready = true;
  early.clicks.splice(0).forEach((button, index) => {
    setTimeout(() => {
      if (button.isConnected && !button.disabled) button.click();
    }, index * 30);
  });
}
