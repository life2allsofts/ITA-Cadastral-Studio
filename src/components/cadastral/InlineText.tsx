import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, Check, Type, Bold, Italic } from 'lucide-react';

export interface FontTypeOption {
  label: string;
  value: string;
  category: string;
}

export const SITE_PLAN_FONT_TYPES: FontTypeOption[] = [
  { label: 'Times New Roman', value: "'Times New Roman', Times, serif", category: 'Serif (Statutory)' },
  { label: 'Arial', value: 'Arial, Helvetica, sans-serif', category: 'Sans-Serif (CAD)' },
  { label: 'Courier New', value: "'Courier New', Courier, monospace", category: 'Monospace' },
  { label: 'Georgia', value: 'Georgia, serif', category: 'Serif' },
  { label: 'Century Gothic', value: "'Century Gothic', 'Apple Gothic', sans-serif", category: 'Geometric Sans' },
  { label: 'Trebuchet MS', value: "'Trebuchet MS', Helvetica, sans-serif", category: 'Sans-Serif' },
  { label: 'Verdana', value: 'Verdana, Geneva, sans-serif', category: 'Sans-Serif' },
  { label: 'Tahoma', value: 'Tahoma, Geneva, sans-serif', category: 'Sans-Serif' },
];

interface InlineTextProps {
  value: string;
  onChange: (newValue: string) => void;
  className?: string;
  tag?: 'span' | 'div' | 'p' | 'h1' | 'h2' | 'h3';
  placeholder?: string;
  multiline?: boolean;
  isEditingGlobal?: boolean;
  title?: string;
  fontFamily?: string;
  onFontChange?: (newFont: string) => void;
}

export const InlineText: React.FC<InlineTextProps> = ({
  value,
  onChange,
  className = '',
  tag: Tag = 'span',
  placeholder = 'Click to edit',
  multiline = false,
  isEditingGlobal = false,
  title = 'Double-click or long-press on mobile to edit',
  fontFamily,
  onFontChange,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [currentValue, setCurrentValue] = useState(value);
  const [selectedFont, setSelectedFont] = useState<string>(fontFamily || '');
  const [tempFont, setTempFont] = useState<string>(fontFamily || SITE_PLAN_FONT_TYPES[0].value);
  const [isBoldOverride, setIsBoldOverride] = useState<boolean | null>(null);
  const [isItalicOverride, setIsItalicOverride] = useState<boolean | null>(null);
  const [tempBold, setTempBold] = useState<boolean>(false);
  const [tempItalic, setTempItalic] = useState<boolean>(false);
  const [isLongPressing, setIsLongPressing] = useState(false);

  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const touchStartPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    setCurrentValue(value);
  }, [value]);

  useEffect(() => {
    if (fontFamily !== undefined) {
      setSelectedFont(fontFamily);
    }
  }, [fontFamily]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const openEditorPopup = () => {
    setCurrentValue(value);
    const activeFont =
      selectedFont ||
      (className.includes('font-mono')
        ? SITE_PLAN_FONT_TYPES[2].value
        : className.includes('font-sans')
        ? SITE_PLAN_FONT_TYPES[1].value
        : SITE_PLAN_FONT_TYPES[0].value);
    setTempFont(activeFont);
    setTempBold(
      isBoldOverride !== null
        ? isBoldOverride
        : className.includes('font-bold') || className.includes('font-black') || className.includes('font-extrabold')
    );
    setTempItalic(isItalicOverride !== null ? isItalicOverride : className.includes('italic'));
    setIsEditing(true);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      touchStartPosRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      setIsLongPressing(true);
      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = window.setTimeout(() => {
        setIsLongPressing(false);
        openEditorPopup();
        if (navigator.vibrate) {
          try {
            navigator.vibrate(50);
          } catch {
            // Ignore vibration permission error
          }
        }
      }, 450);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const dx = Math.abs(e.touches[0].clientX - touchStartPosRef.current.x);
      const dy = Math.abs(e.touches[0].clientY - touchStartPosRef.current.y);
      if (dx > 10 || dy > 10) {
        if (longPressTimerRef.current) {
          clearTimeout(longPressTimerRef.current);
          longPressTimerRef.current = null;
        }
        setIsLongPressing(false);
      }
    }
  };

  const handleTouchEnd = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    setIsLongPressing(false);
  };

  const handleApply = () => {
    setIsEditing(false);
    if (currentValue !== value) {
      onChange(currentValue);
    }
    setSelectedFont(tempFont);
    onFontChange?.(tempFont);
    setIsBoldOverride(tempBold);
    setIsItalicOverride(tempItalic);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setCurrentValue(value);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (!multiline || e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleApply();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      handleCancel();
    }
  };

  const toTitleCase = (str: string) =>
    str.replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.slice(1).toLowerCase());

  const appliedStyle: React.CSSProperties = {
    ...(selectedFont ? { fontFamily: selectedFont } : {}),
    ...(isBoldOverride !== null ? { fontWeight: isBoldOverride ? 700 : 400 } : {}),
    ...(isItalicOverride !== null ? { fontStyle: isItalicOverride ? 'italic' : 'normal' } : {}),
  };

  const popupModal =
    isEditing && typeof document !== 'undefined'
      ? createPortal(
          <div
            data-testid="inline-text-popup-backdrop"
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 no-print"
            onClick={handleCancel}
          >
            <div
              data-testid="inline-text-popup-card"
              className="bg-slate-900 border border-slate-700 rounded-2xl p-5 shadow-2xl max-w-md w-full space-y-4 text-slate-100 select-none"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <div className="flex items-center gap-2">
                  <Type className="w-4 h-4 text-amber-400" />
                  <h4 className="text-sm font-bold text-amber-400">Edit Site Plan Text</h4>
                </div>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Text Input */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-slate-300">
                  Text Content
                </label>
                {multiline ? (
                  <textarea
                    ref={inputRef as React.RefObject<HTMLTextAreaElement>}
                    value={currentValue}
                    onChange={(e) => setCurrentValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    rows={3}
                    style={{ fontFamily: tempFont }}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500 resize-y"
                  />
                ) : (
                  <input
                    ref={inputRef as React.RefObject<HTMLInputElement>}
                    type="text"
                    value={currentValue}
                    onChange={(e) => setCurrentValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    style={{ fontFamily: tempFont }}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                )}
              </div>

              {/* Font Type Selection */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-300">Font Type</label>
                  <span className="text-[10px] text-amber-300 font-medium">
                    {SITE_PLAN_FONT_TYPES.find((f) => f.value === tempFont)?.label || 'Custom'}
                  </span>
                </div>
                <select
                  value={tempFont}
                  onChange={(e) => setTempFont(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-500 cursor-pointer"
                >
                  {SITE_PLAN_FONT_TYPES.map((font) => (
                    <option key={font.label} value={font.value}>
                      {font.label} ({font.category})
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-1.5 max-h-32 overflow-y-auto pr-0.5">
                  {SITE_PLAN_FONT_TYPES.map((font) => {
                    const isSelected = tempFont === font.value;
                    return (
                      <button
                        key={font.label}
                        type="button"
                        onClick={() => setTempFont(font.value)}
                        style={{ fontFamily: font.value }}
                        className={`px-2.5 py-1.5 text-xs rounded-lg border text-left transition-all cursor-pointer truncate ${
                          isSelected
                            ? 'bg-amber-500 text-slate-950 font-bold border-amber-400 shadow-sm'
                            : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600 hover:text-white'
                        }`}
                      >
                        {font.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Style & Case Controls */}
              <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTempBold((prev) => !prev)}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                      tempBold
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600'
                    }`}
                    title="Toggle Bold"
                  >
                    <Bold className="w-3.5 h-3.5" /> Bold
                  </button>
                  <button
                    type="button"
                    onClick={() => setTempItalic((prev) => !prev)}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs italic flex items-center gap-1 cursor-pointer transition-colors ${
                      tempItalic
                        ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                        : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600'
                    }`}
                    title="Toggle Italic"
                  >
                    <Italic className="w-3.5 h-3.5" /> Italic
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setCurrentValue((prev) => prev.toUpperCase())}
                    className="px-2 py-1 text-[10px] font-semibold rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
                    title="Convert to UPPERCASE"
                  >
                    ABC
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentValue((prev) => toTitleCase(prev))}
                    className="px-2 py-1 text-[10px] font-semibold rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
                    title="Convert to Title Case"
                  >
                    Abc
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentValue((prev) => prev.toLowerCase())}
                    className="px-2 py-1 text-[10px] font-semibold rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
                    title="Convert to lowercase"
                  >
                    abc
                  </button>
                </div>
              </div>

              {/* Live Preview */}
              <div className="bg-white text-neutral-950 rounded-xl p-2.5 border border-slate-700 text-center min-h-[42px] flex items-center justify-center">
                <span
                  style={{
                    fontFamily: tempFont,
                    fontWeight: tempBold ? 700 : 400,
                    fontStyle: tempItalic ? 'italic' : 'normal',
                  }}
                  className="text-sm break-words whitespace-pre-wrap"
                >
                  {currentValue || placeholder}
                </span>
              </div>

              {/* Footer Buttons */}
              <div className="flex items-center gap-2 pt-1 border-t border-slate-800">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleApply}
                  className="flex-1 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer shadow-md shadow-amber-500/20 flex items-center justify-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" /> Apply Changes
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <Tag
        onDoubleClick={(e) => {
          e.stopPropagation();
          openEditorPopup();
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        title={title}
        style={appliedStyle}
        className={`relative group inline-block max-w-full whitespace-normal break-words cursor-pointer transition-all duration-150 rounded px-0.5 select-none ${
          isLongPressing ? 'scale-105 bg-amber-200/90 ring-2 ring-amber-500' : ''
        } ${
          isEditingGlobal
            ? 'hover:bg-amber-100/80 hover:ring-1 hover:ring-amber-400'
            : 'hover:bg-amber-50/50'
        } ${className}`}
      >
        {value || <span className="italic text-neutral-400">{placeholder}</span>}
        {isEditingGlobal && (
          <span className="no-print opacity-0 group-hover:opacity-100 transition-opacity absolute -top-3.5 right-0 bg-amber-600 text-white text-[8px] font-sans px-1 py-0.2 rounded shadow pointer-events-none">
            Double-click / Long-tap to edit
          </span>
        )}
      </Tag>
      {popupModal}
    </>
  );
};
