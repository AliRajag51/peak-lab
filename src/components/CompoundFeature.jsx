import React from "react";

export default function CompoundFeature(props) {
  return (
<section className="compound-feature" aria-labelledby="feature-heading">
        <div className="wrap">
          <div className="feature-copy">
            <p className="eyebrow">Compound focus</p>
            <h2 id="feature-heading">The lineup,<br /><em>up close.</em></h2>
            <p>
              Explore BPC-157, GHK-Cu and MOTS-c on the Peak Lab compound shelf.
            </p>
            <a href="#shop" className="btn btn-ink">Shop the lineup <span aria-hidden="true">&#8599;</span></a>
          </div>
        </div>
      </section>
  );
}
