import { useEffect, useMemo, useRef, useState } from 'react';
import type { PromptCard, ViewMode } from '../../types';

interface VirtualizedCardListProps {
  cards: PromptCard[];
  viewMode: ViewMode;
  renderCard: (card: PromptCard) => React.ReactNode;
}

const VIRTUALIZE_THRESHOLD = 80;
const ESTIMATED_GRID_ROW_HEIGHT = 188;
const ESTIMATED_LIST_ROW_HEIGHT = 104;
const OVERSCAN_ROWS = 3;

function getColumnCount(width: number, viewMode: ViewMode): number {
  if (viewMode === 'list') return 1;
  if (width >= 1280) return 3;
  if (width >= 768) return 2;
  return 1;
}

/**
 * Window-virtualized responsive grid/list keeping 2,000+ cards smooth.
 * Falls back to normal layout for smaller sets (< 80 cards) so heights stay completely natural.
 */
export function VirtualizedCardList({
  cards,
  viewMode,
  renderCard,
}: VirtualizedCardListProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [cols, setCols] = useState(() =>
    typeof window !== 'undefined' ? getColumnCount(window.innerWidth, viewMode) : 1
  );
  const [scrollState, setScrollState] = useState({
    top: 0,
    vh: typeof window !== 'undefined' ? window.innerHeight : 900,
    offsetTop: 0,
  });

  const shouldVirtualize = cards.length >= VIRTUALIZE_THRESHOLD;

  useEffect(() => {
    setCols(getColumnCount(window.innerWidth, viewMode));
  }, [viewMode]);

  useEffect(() => {
    if (!shouldVirtualize) return;

    let raf = 0;
    const measure = () => {
      raf = 0;
      const rectTop = containerRef.current
        ? containerRef.current.getBoundingClientRect().top + window.scrollY
        : 0;
      const width = containerRef.current?.clientWidth || window.innerWidth;
      // Match container responsive breakpoints cleanly
      const effectiveCols =
        viewMode === 'list' ? 1 : width >= 1020 ? 3 : width >= 620 ? 2 : 1;
      setCols(effectiveCols);
      setScrollState({
        top: window.scrollY,
        vh: window.innerHeight,
        offsetTop: rectTop,
      });
    };

    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [shouldVirtualize, viewMode, cards.length]);

  const rows = useMemo(() => {
    const out: PromptCard[][] = [];
    const safeCols = Math.max(1, cols);
    for (let i = 0; i < cards.length; i += safeCols) {
      out.push(cards.slice(i, i + safeCols));
    }
    return out;
  }, [cards, cols]);

  if (!shouldVirtualize) {
    return (
      <div
        data-testid="card-collection-container"
        className={
          viewMode === 'grid'
            ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'
            : 'flex flex-col gap-3'
        }
      >
        {cards.map((card) => (
          <div key={card.id} className="h-full">
            {renderCard(card)}
          </div>
        ))}
      </div>
    );
  }

  const rowHeight =
    viewMode === 'grid' ? ESTIMATED_GRID_ROW_HEIGHT : ESTIMATED_LIST_ROW_HEIGHT;
  const relScrollTop = Math.max(0, scrollState.top - scrollState.offsetTop);
  const startRow = Math.max(0, Math.floor(relScrollTop / rowHeight) - OVERSCAN_ROWS);
  const endRow = Math.min(
    rows.length,
    Math.ceil((relScrollTop + scrollState.vh) / rowHeight) + OVERSCAN_ROWS
  );

  const visibleRows = rows.slice(startRow, endRow);
  const topPad = startRow * rowHeight;
  const bottomPad = Math.max(0, (rows.length - endRow) * rowHeight);

  return (
    <div ref={containerRef} data-testid="card-collection-container" data-virtualized="true">
      {topPad > 0 && <div style={{ height: `${topPad}px` }} aria-hidden="true" />}
      <div className="flex flex-col gap-4">
        {visibleRows.map((rowCards, offsetIdx) => (
          <div
            key={startRow + offsetIdx}
            className={
              viewMode === 'grid'
                ? cols === 3
                  ? 'grid grid-cols-3 gap-4'
                  : cols === 2
                    ? 'grid grid-cols-2 gap-4'
                    : 'grid grid-cols-1 gap-4'
                : 'flex flex-col gap-3'
            }
          >
            {rowCards.map((card) => (
              <div key={card.id} className="h-full">
                {renderCard(card)}
              </div>
            ))}
          </div>
        ))}
      </div>
      {bottomPad > 0 && <div style={{ height: `${bottomPad}px` }} aria-hidden="true" />}
    </div>
  );
}
