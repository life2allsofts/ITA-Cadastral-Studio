import React, { useState, useEffect, useRef } from 'react';

interface InlineTextProps {
  value: string;
  onChange: (newValue: string) => void;
  className?: string;
  tag?: 'span' | 'div' | 'p' | 'h1' | 'h2' | 'h3';
  placeholder?: string;
  multiline?: boolean;
  isEditingGlobal?: boolean;
  title?: string;
}

export const InlineText: React.FC<InlineTextProps> = ({
  value,
  onChange,
  className = '',
  tag: Tag = 'span',
  placeholder = 'Click to edit',
  multiline = false,
  isEditingGlobal = false,
  title = 'Double-click to edit text',
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [currentValue, setCurrentValue] = useState(value);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);

  useEffect(() => {
    setCurrentValue(value);
  }, [value]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleBlur = () => {
    setIsEditing(false);
    if (currentValue !== value) {
      onChange(currentValue);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !multiline) {
      setIsEditing(false);
      onChange(currentValue);
    } else if (e.key === 'Escape') {
      setIsEditing(false);
      setCurrentValue(value);
    }
  };

  if (isEditing) {
    if (multiline) {
      return (
        <textarea
          ref={inputRef as React.RefObject<HTMLTextAreaElement>}
          value={currentValue}
          onChange={(e) => setCurrentValue(e.target.value)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          className={`bg-amber-50 text-neutral-900 border-2 border-amber-500 rounded px-1.5 py-0.5 shadow-md focus:outline-none resize-none font-serif text-inherit ${className}`}
          rows={3}
        />
      );
    }
    return (
      <input
        ref={inputRef as React.RefObject<HTMLInputElement>}
        type="text"
        value={currentValue}
        onChange={(e) => setCurrentValue(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className={`bg-amber-50 text-neutral-900 border-2 border-amber-500 rounded px-1 py-0.2 shadow-md focus:outline-none font-serif text-inherit ${className}`}
      />
    );
  }

  return (
    <Tag
      onDoubleClick={() => setIsEditing(true)}
      title={title}
      className={`relative group inline-block cursor-pointer transition-all duration-150 rounded px-0.5 ${
        isEditingGlobal
          ? 'hover:bg-amber-100/80 hover:ring-1 hover:ring-amber-400'
          : 'hover:bg-amber-50/50'
      } ${className}`}
    >
      {value || <span className="italic text-neutral-400">{placeholder}</span>}
      {isEditingGlobal && (
        <span className="no-print opacity-0 group-hover:opacity-100 transition-opacity absolute -top-3.5 right-0 bg-amber-600 text-white text-[8px] font-sans px-1 py-0.2 rounded shadow pointer-events-none">
          Double-click to edit
        </span>
      )}
    </Tag>
  );
};
