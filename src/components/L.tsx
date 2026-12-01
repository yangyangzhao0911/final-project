import type { Bi } from "../i18n";

/**
 * The one place that decides how bilingual text looks: English first, Chinese in
 * parentheses (HANDOFF C3). Change the order here to switch the whole app.
 *
 * - inline (default): `Spirit Stone Mine (灵石矿)` with the Chinese a little smaller and lighter
 * - block: the English sentence, then the Chinese sentence on a lighter second line
 */
export function L({ t, block, className = "", zhClassName = "" }: { t: Bi; block?: boolean; className?: string; zhClassName?: string }) {
  if (block)
    return (
      <span className={`block ${className}`}>
        <span className="block">{t.en}</span>
        {t.zh && (
          <span lang="zh" className={`block text-[0.88em] opacity-70 ${zhClassName}`}>
            {t.zh}
          </span>
        )}
      </span>
    );
  return (
    <span className={className}>
      {t.en}
      {t.zh && (
        <>
          {" "}
          <span lang="zh" className={`whitespace-nowrap text-[0.85em] font-normal opacity-70 ${zhClassName}`}>
            ({t.zh})
          </span>
        </>
      )}
    </span>
  );
}
