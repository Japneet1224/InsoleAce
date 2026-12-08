import type { ProductAnatomyLayer } from '../../types/insoleace';

export interface AnatomyLayersProps {
  title: string;
  intro: string;
  layers: ProductAnatomyLayer[];
  accent?: 'copper' | 'teal';
}

export function AnatomyLayers({
  title,
  intro,
  layers,
  accent = 'copper',
}: AnatomyLayersProps) {
  return (
    <div className="rounded-3xl border border-white/10 bg-[#0D0E12] p-5 sm:p-7">
      <div className="max-w-3xl">
        <span
          className={`font-mono text-xs uppercase tracking-[0.2em] ${
            accent === 'copper' ? 'text-copper' : 'text-teal'
          }`}
        >
          {layers.length}-Layer Internal Anatomy
        </span>
        <h3 className="mt-2 font-display text-2xl font-semibold text-bone sm:text-3xl">
          {title}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-silver-muted">{intro}</p>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {layers.map((item, idx) => (
          <div
            key={item.layer}
            data-testid={`anatomy-layer-${idx + 1}`}
            className="rounded-2xl border border-white/10 bg-[#15171E] p-4"
          >
            <div className="flex items-center justify-between">
              <span
                className={`font-mono text-xs font-semibold ${
                  accent === 'copper' ? 'text-copper' : 'text-teal'
                }`}
              >
                0{idx + 1}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-silver-muted">
                Layer
              </span>
            </div>
            <h4 className="mt-2 font-display text-lg font-semibold text-bone">
              {item.layer}
            </h4>
            <p className="mt-1.5 text-sm leading-relaxed text-silver-muted">
              {item.description}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
