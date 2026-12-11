import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle, Send } from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import type { ChatMessage } from '../types/workout';

interface ChatSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  currentUid: string;
  messages: ChatMessage[];
  onSend: (text: string) => Promise<void>;
}

export const ChatSheet: React.FC<ChatSheetProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  currentUid,
  messages,
  onSend,
}) => {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      window.setTimeout(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  }, [isOpen, messages.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    try {
      await onSend(trimmed);
      setText('');
    } finally {
      setSending(false);
    }
  };

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title={title} subtitle={subtitle}>
      <div className="flex flex-col h-[58dvh] pb-2">
        {/* Mesaj Listesi */}
        <div className="flex-1 overflow-y-auto no-scrollbar space-y-2.5 pr-1 py-2">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-4">
              <div className="w-12 h-12 rounded-2xl bg-[#7C5CFF]/15 border border-[#7C5CFF]/30 flex items-center justify-center text-[#A78BFA] mb-3">
                <MessageCircle className="w-6 h-6" />
              </div>
              <p className="text-[14px] font-semibold text-white">Henüz mesaj yok</p>
              <p className="text-[12px] text-[#8E8E93] mt-1">
                İlk mesajı göndererek sohbeti başlatabilirsin.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.senderUid === currentUid;
              const timeStr = new Date(msg.createdAt).toLocaleTimeString('tr-TR', {
                hour: '2-digit',
                minute: '2-digit',
              });
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-[14px] leading-snug break-words ${
                      isMine
                        ? 'bg-gradient-to-br from-[#7C5CFF] to-[#5B3DF5] text-white rounded-br-md shadow-[0_4px_16px_rgba(124,92,255,0.3)]'
                        : 'bg-[#1A1B26] border border-white/[0.08] text-white/95 rounded-bl-md'
                    }`}
                  >
                    {!isMine && (
                      <div className="text-[10px] font-semibold text-[#00E599] mb-0.5">
                        {msg.senderName}
                      </div>
                    )}
                    <div>{msg.text}</div>
                  </div>
                  <span className="text-[10px] text-[#8E8E93] mt-1 px-1 tabular-nums">
                    {timeStr}
                  </span>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Mesaj Gönderme Kutusu */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 pt-3 border-t border-white/[0.07] shrink-0"
        >
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Mesaj yaz..."
            className="flex-1 min-w-0 px-4 py-3 rounded-2xl bg-[#171823] border border-white/[0.08] text-white placeholder-[#8E8E93]/60 outline-none focus:ring-1 focus:ring-[#7C5CFF]/70"
          />
          <button
            type="submit"
            disabled={!text.trim() || sending}
            aria-label="Mesaj Gönder"
            className="w-11 h-11 rounded-2xl bg-gradient-to-r from-[#7C5CFF] to-[#5B3DF5] text-white flex items-center justify-center disabled:opacity-40 active:scale-[0.94] transition-all shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </BottomSheet>
  );
};
