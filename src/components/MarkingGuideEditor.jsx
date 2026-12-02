const inputClass =
  "rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

// ---- helpers used by the add and edit question forms ----

export const blankGuide = () => ({ keyPoints: [], forbidden: "", negation: false });

/** Turns a question from the API into the editor's form state. */
export const guideFromQuestion = (q) => {
  const g = q?.marking_guide;
  if (!g) return blankGuide();
  return {
    keyPoints: (g.key_points || []).map((k) => ({ label: k.label, variants: (k.variants || []).join(", "), weight: k.weight })),
    forbidden: (g.forbidden || []).join("\n"),
    negation: !!g.expects_negation,
  };
};

/** Turns the editor's form state into the API body, or null if nothing was filled in. */
export const guideToBody = (g) => {
  const key_points = g.keyPoints
    .map((k) => {
      const variants = k.variants.split(",").map((x) => x.trim()).filter(Boolean);
      return { label: k.label.trim() || variants[0] || "", variants, weight: Number(k.weight) > 0 ? Number(k.weight) : 1 };
    })
    .filter((k) => k.label || k.variants.length);
  const forbidden = g.forbidden.split("\n").map((x) => x.trim()).filter(Boolean);
  if (!key_points.length && !forbidden.length && !g.negation) return null;
  return { key_points, forbidden, expects_negation: g.negation };
};

/**
 * Optional extra information for the AI grader. Collapsed by default.
 * Props: value (see blankGuide), onChange(newValue)
 */
export default function MarkingGuideEditor({ value, onChange }) {
  const setPoint = (i, patch) =>
    onChange({ ...value, keyPoints: value.keyPoints.map((k, j) => (j === i ? { ...k, ...patch } : k)) });
  const addPoint = () => onChange({ ...value, keyPoints: [...value.keyPoints, { label: "", variants: "", weight: 1 }] });
  const removePoint = (i) => onChange({ ...value, keyPoints: value.keyPoints.filter((_, j) => j !== i) });

  const filled = value.keyPoints.length > 0 || value.forbidden.trim() || value.negation;

  return (
    <details className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2" open={!!filled}>
      <summary className="cursor-pointer text-xs font-semibold text-slate-700">
        AI marking guide <span className="font-normal text-slate-400">(optional — helps the AI grader suggest marks)</span>
      </summary>

      <div className="mt-3 space-y-4 text-sm">
        <div>
          <div className="mb-1 text-xs font-medium text-slate-600">Key points</div>
          <p className="mb-2 text-xs text-slate-400">
            Ideas the answer should contain. Separate the words or phrases that count with commas. A bigger weight is worth more of the marks.
          </p>
          <div className="space-y-2">
            {value.keyPoints.map((k, i) => (
              <div key={i} className="grid gap-2 md:grid-cols-[1fr_1.4fr_70px_auto] md:items-center">
                <input placeholder="Name, e.g. boiling point" value={k.label} onChange={(e) => setPoint(i, { label: e.target.value })} className={inputClass} />
                <input placeholder="Accepted words: 100, one hundred" value={k.variants} onChange={(e) => setPoint(i, { variants: e.target.value })} className={inputClass} />
                <input type="number" min={0.1} step={0.1} title="Weight" value={k.weight} onChange={(e) => setPoint(i, { weight: e.target.value })} className={inputClass} />
                <button type="button" onClick={() => removePoint(i)} className="px-1 text-lg text-slate-400 hover:text-red-600" aria-label="Remove key point">×</button>
              </div>
            ))}
          </div>
          <button type="button" onClick={addPoint} className="mt-2 text-xs font-semibold text-brand-600 hover:underline">+ Add key point</button>
        </div>

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-600">Wrong terms (one per line)</span>
          <textarea rows={2} value={value.forbidden} onChange={(e) => onChange({ ...value, forbidden: e.target.value })} className={`${inputClass} w-full`} />
          <span className="mt-1 block text-xs text-slate-400">
            If the answer contains one of these, the grader suggests 0. Careful: a good answer that mentions the term to contrast it
            (“unlike mitosis…”) would be caught too, so always read the reasons before accepting.
          </span>
        </label>

        <label className="flex items-start gap-2 text-xs text-slate-600">
          <input type="checkbox" className="mt-0.5" checked={value.negation} onChange={(e) => onChange({ ...value, negation: e.target.checked })} />
          <span>The correct answer is itself negative (for example “X does <b>not</b> …”). Otherwise an answer containing “not” is sent to you for review.</span>
        </label>
      </div>
    </details>
  );
}
