import { createPortal } from 'react-dom';
import './blackFlashScene.css';

export const STRIKE_DURATION = 2900;

// The front arm is drawn in local shoulder coordinates so the elbow opens into the hit.
export function BlackFlashScene({
  names,
  stat,
  onSkip,
}: {
  names: string[];
  stat: string;
  onSkip: () => void;
}) {
  return createPortal(
    <div className="strike-scene" role="region" aria-label="Black Flash cutscene">
      <svg aria-hidden="true" className="strike-stage" viewBox="0 0 800 460">
        <defs>
          <radialGradient id="strike-sky">
            <stop stopColor="#841837" />
            <stop offset="1" stopColor="#140d20" />
          </radialGradient>
        </defs>
        <rect x="-800" y="-900" width="2400" height="2260" fill="url(#strike-sky)" />
        <g className="strike-lines" stroke="#f78e98" opacity=".5">
          {Array.from({ length: 38 }, (_, i) => (
            <path
              key={i}
              transform={`rotate(${i * 9.47} 548 205)`}
              d={`M ${655 + (i % 5) * 18} 205 l 530 -5 -40 7 Z`}
            />
          ))}
        </g>
        <g
          className="strike-fighter"
          fill="#151321"
          stroke="#e6a5a6"
          strokeWidth="3"
          strokeLinejoin="round"
        >
          {/* Rear sleeve, bent legs, and the cropped jacket blowing back from the strike. */}
          <path d="m325 246-65 29-58-25-18 13 72 43 88-26z" />
          <path d="m316 316-44 39-88 34-47 44 44-4 112-42 61-38 50 34 69 47 36-4-77-86-68-50z" />
          <path fill="#272439" d="m346 198-53 32-28 69-50 53 82-20-18 24 101-18 28-48-26-71z" />
          <path fill="#ead2c4" d="m338 146 45-8 24 24-3 15 10 8-10 5-4 14-20 2-10 20-35-18 8-26z" />
          <path
            fill="#251724"
            d="m330 185-17-15 9-5-16-18 22 3-10-24 26 12 1-25 19 18 13-23 6 22 26-12-7 24 19 2-25 18-10-7-8 19-7-12-15 16-7-10z"
          />
          <path fill="#18121d" stroke="none" d="m383 173 19-5-4 7-12 2z" />
          <path fill="#a82144" d="m329 192 43 14 32-13-9 32-22 13-52-22-51 4 36-19z" />
          <path stroke="#87819b" fill="none" d="m307 245 30 12-43 30m16 33 44-30m-1 45 18-38" />
          <g transform="translate(367 232)">
            <g className="strike-upper">
              <path fill="#373347" d="m-12-19 27-8 63 14 8 24-18 14-77-4z" />
              <g transform="translate(70 4)">
                <g className="strike-lower">
                  <path fill="#302a41" d="m-8-16 68-3 10 25-70 12z" />
                  <path fill="#e8b8aa" d="m56-16 14-9 23 2 12 11-2 16-14 7-30-7z" />
                  <path fill="none" stroke="#793547" d="m70-21 5 9m4-10 6 10m2-9 6 9" />
                </g>
              </g>
            </g>
          </g>
        </g>
        <g className="strike-contact" transform="translate(545 204)">
          <g className="strike-wave" fill="none" stroke="#fb385c" strokeWidth="5">
            <circle r="35" />
            <circle r="45" strokeWidth="1" />
          </g>
          <g fill="#080710" stroke="#ff395b" strokeWidth="3">
            {[0, 62, 127, 186, 246, 305].map((a) => (
              <path
                key={a}
                transform={`rotate(${a})`}
                d="m0 0 45-29-7 15 46-33-8 17 90-35-105 59 7-19-50 30 8-13z"
              />
            ))}
          </g>
        </g>
        {/* An eye close-up masks the wide shot during anticipation, then cuts on the elbow release. */}
        <g className="strike-eye">
          <path d="M-50 135 850 60v145L-50 280z" fill="#17121d" stroke="#da546f" strokeWidth="3" />
          <path d="m154 210 119-83 145 17 118 30-101 32-122 18z" fill="#eec6bc" />
          <path d="M322 153q24 71 79 39l13-40z" fill="#8e1938" />
          <path d="m357 153 23 2-10 44z" fill="#18121d" />
          <path d="m141 211 114-96 138 11 145 45-169-22-95-7z" fill="#070711" />
          <path d="m265 223 154-12 95-31-87 40z" fill="#bc5665" />
        </g>
      </svg>
      <div className="strike-caption" role="status">
        <span>
          {stat} · {names.join(' & ')}
        </span>
        <strong>Black Flash</strong>
        <b>×2.5</b>
      </div>
      <button className="strike-skip" onClick={onSkip}>
        Skip cutscene
      </button>
    </div>,
    document.body
  );
}
