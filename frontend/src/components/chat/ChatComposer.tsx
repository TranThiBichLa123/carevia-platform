"use client";

import { KeyboardEvent, RefObject, useEffect } from "react";
import { Loader2, Send } from "lucide-react";

/**
 * Ô soạn tin dùng chung cho khách và nhân viên.
 * Enter để gửi, Shift+Enter để xuống dòng; tự giãn chiều cao theo nội dung.
 */
export default function ChatComposer({
  value,
  onChange,
  onSubmit,
  sending,
  placeholder,
  textareaRef,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  sending: boolean;
  placeholder: string;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
}) {
  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, 128)}px`;
  }, [value, textareaRef]);

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      onSubmit();
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
      className="flex items-end gap-2"
    >
      <textarea
        ref={textareaRef}
        rows={1}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        maxLength={2000}
        placeholder={placeholder}
        className="max-h-32 min-h-10 flex-1 resize-none rounded-xl bg-gray-100/80 px-3 py-2.5 text-xs leading-5 text-gray-800 outline-none focus:bg-white focus:ring-2 focus:ring-primary/20"
      />
      <button
        type="submit"
        disabled={!value.trim() || sending}
        aria-label="Gửi tin nhắn"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white disabled:cursor-not-allowed disabled:opacity-40"
      >
        {sending ? <Loader2 size={17} className="animate-spin" /> : <Send size={17} />}
      </button>
    </form>
  );
}
