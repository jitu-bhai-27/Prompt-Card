import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  FileText,
  GripVertical,
  RotateCcw,
  X,
} from 'lucide-react';
import type { PromptCard } from '../../types';
import { useModalBehavior } from '../../shared/hooks/useModalBehavior';

interface CombinedPromptPanelProps {
  selectedCards: PromptCard[];
  combinedText: string;
  isEdited: boolean;
  onChangeText: (text: string) => void;
  onResetText: () => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
  onCopy: (text: string) => void;
  onDownloadMd: (text: string) => void;
  onClose: () => void;
}

export function CombinedPromptPanel({
  selectedCards,
  combinedText,
  isEdited,
  onChangeText,
  onResetText,
  onReorder,
  onCopy,
  onDownloadMd,
  onClose,
}: CombinedPromptPanelProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [isMobileOverlay, setIsMobileOverlay] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false
  );
  const mobileDialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)');
    const sync = () => setIsMobileOverlay(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Lock background scroll, trap focus, handle Esc & Android back ONLY on mobile/tablet overlay
  useModalBehavior({
    active: isMobileOverlay,
    onClose,
    containerRef: mobileDialogRef,
  });

  const panelBody = (
    <div className="flex flex-col gap-4 h-full min-h-0">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-headline text-[16px] leading-6 font-bold text-light-on-surface dark:text-dark-on-surface">
            Combined prompt
          </h2>
          <p className="text-[13px] leading-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Prompts only, comma-joined in display order
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close preview panel"
          className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -m-2 rounded bg-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="combined-prompt-output"
            className="text-[12px] font-semibold tracking-[0.02em]"
          >
            Editable output
          </label>
          <div className="flex items-center gap-2">
            {isEdited && (
              <button
                type="button"
                onClick={onResetText}
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-light-primary dark:text-dark-primary hover:underline"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                Reset
              </button>
            )}
            <span className="font-mono text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {combinedText.length} chars
            </span>
          </div>
        </div>
        <textarea
          id="combined-prompt-output"
          rows={6}
          value={combinedText}
          onChange={(e) => onChangeText(e.target.value)}
          placeholder="Select cards to combine their prompt text..."
          className="w-full p-3 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-[14px] leading-5 focus:border-light-primary dark:focus:border-dark-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
        />
      </div>

      <div className="flex flex-col gap-2 min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <h3 className="text-[12px] font-semibold tracking-[0.02em] text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Order of selected ({selectedCards.length})
        </h3>
        {selectedCards.length === 0 ? (
          <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            No cards selected yet.
          </p>
        ) : (
          <div className="flex flex-col gap-1.5">
            {selectedCards.map((card, index) => (
              <div
                key={card.id}
                draggable
                onDragStart={(e) => {
                  setDragIndex(index);
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', String(index));
                }}
                onDragEnd={() => {
                  setDragIndex(null);
                  setOverIndex(null);
                }}
                onDragOver={(e) => {
                  if (dragIndex !== null && dragIndex !== index) {
                    e.preventDefault();
                    setOverIndex(index);
                  }
                }}
                onDragLeave={() => {
                  if (overIndex === index) setOverIndex(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIndex !== null && dragIndex !== index) {
                    onReorder(dragIndex, index);
                  }
                  setDragIndex(null);
                  setOverIndex(null);
                }}
                className={`flex items-center justify-between gap-2 p-2 rounded border ${
                  overIndex === index
                    ? 'border-light-primary dark:border-dark-primary bg-light-primary-container/40'
                    : 'bg-light-surface-container-low dark:bg-dark-surface-container border-light-outline-variant/60 dark:border-dark-outline-variant/60'
                } ${dragIndex === index ? 'opacity-50' : ''}`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <GripVertical
                    className="w-4 h-4 shrink-0 text-light-on-surface-variant dark:text-dark-on-surface-variant cursor-grab"
                    aria-hidden="true"
                  />
                  <span className="text-[13px] leading-[18px] truncate" title={card.prompt}>
                    {card.prompt || card.label}
                  </span>
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => onReorder(index, index - 1)}
                    aria-label={`Move "${card.label}" up`}
                    className="w-9 h-9 inline-flex items-center justify-center rounded hover:bg-light-surface-container-high disabled:opacity-30"
                  >
                    <ArrowUp className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={index === selectedCards.length - 1}
                    onClick={() => onReorder(index, index + 1)}
                    aria-label={`Move "${card.label}" down`}
                    className="w-9 h-9 inline-flex items-center justify-center rounded hover:bg-light-surface-container-high disabled:opacity-30"
                  >
                    <ArrowDown className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant safe-bottom">
        <button
          type="button"
          onClick={() => onCopy(combinedText)}
          disabled={!combinedText.trim()}
          className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[14px] font-semibold hover:opacity-90 disabled:opacity-50"
        >
          <Copy className="w-[18px] h-[18px]" aria-hidden="true" />
          Copy
        </button>
        <button
          type="button"
          onClick={() => onDownloadMd(combinedText)}
          disabled={!combinedText.trim()}
          className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[14px] font-semibold hover:bg-light-surface-container-low disabled:opacity-50"
        >
          <FileText className="w-[18px] h-[18px]" aria-hidden="true" />
          Download .md
        </button>
      </div>
    </div>
  );

  if (!isMobileOverlay) {
    return (
      <aside
        aria-label="Combined prompt preview"
        className="hidden lg:flex w-96 shrink-0 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-l border-light-outline-variant dark:border-dark-outline-variant p-6 pb-24 flex-col sticky top-[121px] h-[calc(100vh-121px)]"
      >
        {panelBody}
      </aside>
    );
  }

  return (
    <div className="fixed inset-0 z-50 lg:hidden flex justify-end overscroll-contain">
      <button
        type="button"
        aria-label="Close preview overlay"
        onClick={onClose}
        className="fixed inset-0 bg-light-scrim/50 dark:bg-dark-scrim/60 cursor-default touch-none"
      />
      <aside
        ref={mobileDialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Combined prompt preview"
        className="relative z-10 w-full max-w-md h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-6 shadow-xl border-l border-light-outline-variant dark:border-dark-outline-variant safe-top flex flex-col"
      >
        {panelBody}
      </aside>
    </div>
  );
}
