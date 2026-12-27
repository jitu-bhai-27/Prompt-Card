import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Copy,
  Eye,
  FileDown,
  FolderInput,
  MoreHorizontal,
  Trash2,
} from 'lucide-react';
import type { CardType } from '../../types';
import { formatCardType } from './cardLogic';
import { COPY } from '../../shared/copy';

interface SelectionBarProps {
  selectedCount: number;
  visibleCount: number;
  inCollectionView?: boolean;
  onSelectAllVisible: () => void;
  onClearSelection: () => void;
  onOpenPreview: () => void;
  onCopyCombined: () => void;
  onExportMd: () => void;
  onOpenMoveSelected?: () => void;
  onAddSelectedToCollection?: () => void;
  onChangeTypeSelected?: (type: CardType) => void;
  onDeleteSelected?: () => void;
}

export function SelectionBar({
  selectedCount,
  visibleCount,
  inCollectionView = false,
  onSelectAllVisible,
  onClearSelection,
  onOpenPreview,
  onCopyCombined,
  onExportMd,
  onOpenMoveSelected,
  onAddSelectedToCollection,
  onChangeTypeSelected,
  onDeleteSelected,
}: SelectionBarProps) {
  const [typeMenuOpen, setTypeMenuOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  const typeRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (typeRef.current && !typeRef.current.contains(target)) setTypeMenuOpen(false);
      if (moreRef.current && !moreRef.current.contains(target)) setMobileMoreOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  if (selectedCount === 0) return null;

  return (
    <div
      role="region"
      aria-label="Selection actions"
      className="fixed bottom-0 inset-x-0 z-40 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-t border-light-outline-variant dark:border-dark-outline-variant shadow-lg px-3 sm:px-4 lg:px-6 pt-2 pb-[calc(8px+env(safe-area-inset-bottom,0px))]"
    >
      <div className="flex items-center justify-between gap-2 md:gap-4">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-light-primary dark:bg-dark-primary sm:bg-light-primary-container sm:dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary sm:text-light-on-primary-container sm:dark:text-dark-on-primary-container font-mono text-[12px] font-medium tabular-nums">
            <span className="sm:hidden">{selectedCount}</span>
            <span className="hidden sm:inline">{selectedCount} selected</span>
          </span>

          <button
            type="button"
            onClick={onSelectAllVisible}
            className="hidden sm:inline-flex items-center min-h-[44px] px-2.5 rounded text-light-primary dark:text-dark-primary hover:bg-light-primary-container/40 text-[14px] font-semibold whitespace-nowrap"
          >
            Select all ({visibleCount})
          </button>

          <button
            type="button"
            onClick={onClearSelection}
            className="inline-flex items-center min-h-[44px] px-2.5 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high text-[13px] sm:text-[14px] font-semibold"
          >
            Clear
          </button>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenPreview}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3 sm:px-4 rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container text-[13px] sm:text-[14px] font-semibold hover:opacity-90"
          >
            <Eye className="w-[18px] h-[18px]" aria-hidden="true" />
            <span>Preview</span>
          </button>

          <button
            type="button"
            onClick={onCopyCombined}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3 sm:px-4 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] sm:text-[14px] font-semibold hover:opacity-90"
          >
            <Copy className="w-[18px] h-[18px]" aria-hidden="true" />
            <span>Copy</span>
          </button>

          {!inCollectionView && onAddSelectedToCollection && (
            <button
              type="button"
              onClick={onAddSelectedToCollection}
              className="hidden xl:inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[14px] font-semibold hover:bg-light-surface-container-low"
            >
              <Bookmark className="w-4 h-4" aria-hidden="true" />
              {COPY.addToCollection}
            </button>
          )}

          <button
            type="button"
            onClick={onExportMd}
            className="hidden lg:inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[14px] font-semibold hover:bg-light-surface-container-low"
          >
            <FileDown className="w-[18px] h-[18px]" aria-hidden="true" />
            Export .md
          </button>

          {!inCollectionView && onOpenMoveSelected && (
            <button
              type="button"
              onClick={onOpenMoveSelected}
              className="hidden md:inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[14px] font-semibold hover:bg-light-surface-container-low"
            >
              Move
            </button>
          )}

          {!inCollectionView && onChangeTypeSelected && (
            <div className="relative hidden md:block" ref={typeRef}>
              <button
                type="button"
                onClick={() => setTypeMenuOpen((v) => !v)}
                aria-expanded={typeMenuOpen}
                className="inline-flex items-center gap-1 min-h-[44px] px-3 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[14px] font-semibold"
              >
                Change type
              </button>
              {typeMenuOpen && (
                <div className="absolute bottom-full right-0 mb-2 w-40 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant shadow-lg py-1 z-50">
                  {(['default', 'on-demand', 'optional'] as CardType[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setTypeMenuOpen(false);
                        onChangeTypeSelected(t);
                      }}
                      className="w-full px-3 min-h-[44px] text-left text-[14px] hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-highest"
                    >
                      {formatCardType(t)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {!inCollectionView && onDeleteSelected && (
            <button
              type="button"
              onClick={onDeleteSelected}
              className="hidden md:inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container text-[14px] font-semibold hover:opacity-90"
            >
              <Trash2 className="w-[18px] h-[18px]" aria-hidden="true" />
              Delete
            </button>
          )}

          <div className="relative xl:hidden" ref={moreRef}>
            <button
              type="button"
              onClick={() => setMobileMoreOpen((v) => !v)}
              aria-label="More selection actions"
              aria-expanded={mobileMoreOpen}
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded border border-light-outline-variant dark:border-dark-outline-variant"
            >
              <MoreHorizontal className="w-5 h-5" aria-hidden="true" />
            </button>
            {mobileMoreOpen && (
              <div className="absolute bottom-full right-0 mb-2 w-56 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant shadow-lg py-1 z-50">
                {!inCollectionView && onAddSelectedToCollection && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMoreOpen(false);
                      onAddSelectedToCollection();
                    }}
                    className="w-full flex items-center gap-2 px-3 min-h-[44px] text-left text-[14px] hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-highest"
                  >
                    <Bookmark className="w-4 h-4" aria-hidden="true" />
                    {COPY.addToCollection}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMoreOpen(false);
                    onExportMd();
                  }}
                  className="lg:hidden w-full flex items-center gap-2 px-3 min-h-[44px] text-left text-[14px] hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-highest"
                >
                  <FileDown className="w-4 h-4" aria-hidden="true" />
                  Export .md
                </button>
                {!inCollectionView && onOpenMoveSelected && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMoreOpen(false);
                      onOpenMoveSelected();
                    }}
                    className="w-full md:hidden flex items-center gap-2 px-3 min-h-[44px] text-left text-[14px] hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-highest"
                  >
                    <FolderInput className="w-4 h-4" aria-hidden="true" />
                    Move selected
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMoreOpen(false);
                    onSelectAllVisible();
                  }}
                  className="w-full sm:hidden flex items-center gap-2 px-3 min-h-[44px] text-left text-[14px] hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-highest"
                >
                  Select all ({visibleCount})
                </button>
                {!inCollectionView && onChangeTypeSelected && (
                  <>
                    <div className="md:hidden border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 my-1 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-light-on-surface-variant">
                      Change type
                    </div>
                    {(['default', 'on-demand', 'optional'] as CardType[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => {
                          setMobileMoreOpen(false);
                          onChangeTypeSelected(t);
                        }}
                        className="md:hidden w-full px-3 min-h-[44px] text-left text-[14px] hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-highest"
                      >
                        {formatCardType(t)}
                      </button>
                    ))}
                  </>
                )}
                {!inCollectionView && onDeleteSelected && (
                  <>
                    <div className="md:hidden border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 my-1" />
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMoreOpen(false);
                        onDeleteSelected();
                      }}
                      className="w-full md:hidden flex items-center gap-2 px-3 min-h-[44px] text-left text-[14px] text-light-error dark:text-dark-error hover:bg-light-error-container/40"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                      Delete selected
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
