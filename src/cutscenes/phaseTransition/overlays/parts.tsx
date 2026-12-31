import React from 'react';

/** Full-frame inversion flash used on the impact frames. */
export function InvertFrame() {
  return <div className="ph-invert-frame" />;
}

/** Opening surge shared by the Barrier, Draft and Lottery openings. */
export function OpeningBurst({
  kanji,
  variant,
}: {
  kanji: string;
  variant: 'seal' | 'draft' | 'lottery';
}) {
  return (
    <div className={`ph-open ph-open-${variant}`} aria-hidden="true">
      <span className="ph-open-ring" />
      <span className="ph-open-ring ph-open-ring-b" />
      <span className="ph-open-crest">{kanji}</span>
      <span className="ph-open-slash" />
    </div>
  );
}
