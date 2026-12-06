import React, { useLayoutEffect, useRef } from 'react';
import { formatThousands } from '../utils';

function countDigits(text) {
  let count = 0;
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] >= '0' && text[i] <= '9') count += 1;
  }
  return count;
}

function caretIndexForDigitCount(formatted, targetDigits, keepNegPrefix) {
  if (targetDigits === 0) return keepNegPrefix && formatted.startsWith('-') ? 1 : 0;
  let seen = 0;
  for (let i = 0; i < formatted.length; i += 1) {
    if (formatted[i] >= '0' && formatted[i] <= '9') {
      seen += 1;
      if (seen === targetDigits) return i + 1;
    }
  }
  return formatted.length;
}

export function CurrencyInput({
  value,
  onChange,
  allowNegative = false,
  placeholder = '0',
  required = false,
  autoFocus = false,
  name,
  id,
  ariaLabel,
  disabled = false,
}) {
  const inputRef = useRef(null);
  const pendingCaretRef = useRef(null);

  useLayoutEffect(() => {
    if (pendingCaretRef.current === null || !inputRef.current) return;
    const { digitsBefore, keepNegPrefix } = pendingCaretRef.current;
    pendingCaretRef.current = null;
    const current = inputRef.current.value;
    const nextPos = caretIndexForDigitCount(current, digitsBefore, keepNegPrefix);
    inputRef.current.setSelectionRange(nextPos, nextPos);
  }, [value]);

  function applyRaw(rawText, digitsBefore, keepNegPrefix) {
    const formatted = formatThousands(rawText, { allowNegative });
    pendingCaretRef.current = { digitsBefore, keepNegPrefix };
    onChange(formatted);
  }

  function handleChange(event) {
    const raw = event.target.value;
    const selStart = event.target.selectionStart ?? raw.length;
    const sliceBefore = raw.slice(0, selStart);
    const digitsBefore = countDigits(sliceBefore);
    const keepNegPrefix = allowNegative && sliceBefore.startsWith('-');
    applyRaw(raw, digitsBefore, keepNegPrefix);
  }

  function handleKeyDown(event) {
    const el = inputRef.current;
    if (!el || el.selectionStart !== el.selectionEnd) return;
    const pos = el.selectionStart ?? 0;
    const val = el.value;

    // Step across thousand separators naturally instead of deleting '.' and re-inserting it.
    if (event.key === 'Backspace' && pos >= 2 && val[pos - 1] === '.') {
      event.preventDefault();
      const before = val.slice(0, pos - 2);
      const next = before + val.slice(pos - 1);
      applyRaw(next, countDigits(before), allowNegative && before.startsWith('-'));
      return;
    }

    if (event.key === 'Delete' && pos + 1 < val.length && val[pos] === '.') {
      event.preventDefault();
      const before = val.slice(0, pos);
      const next = before + val.slice(pos + 2);
      applyRaw(next, countDigits(before), allowNegative && before.startsWith('-'));
    }
  }

  return (
    <div className="currency-input-wrap">
      <span className="currency-prefix" aria-hidden="true">Rp</span>
      <input
        ref={inputRef}
        id={id}
        name={name}
        type="text"
        inputMode={allowNegative ? 'text' : 'numeric'}
        autoComplete="off"
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        required={required}
        autoFocus={autoFocus}
        aria-label={ariaLabel}
        disabled={disabled}
      />
    </div>
  );
}
