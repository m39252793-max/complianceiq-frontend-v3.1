import { useState, useRef } from 'react';
import { MessageSquare, Trash2, Send, AtSign } from 'lucide-react';
import { useWorkflow, type Comment } from '../context/WorkflowContext';

const USERS = ['Admin', 'M. Schmidt', 'K. Müller', 'L. Weber', 'T. Fischer'];

function fmtTs(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })
    + ' ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
}

function highlightMentions(text: string) {
  return text.replace(/@(\w+)/g, '<span class="text-blue-400 font-bold">@$1</span>');
}

interface Props { uid: string; currentUser?: string }

export function CommentThread({ uid, currentUser = 'Admin' }: Props) {
  const { docs, addComment, deleteComment } = useWorkflow();
  const meta = docs[uid];
  const [text, setText] = useState('');
  const [showMentions, setShowMentions] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const comments: Comment[] = meta?.comments ?? [];

  function insertMention(user: string) {
    const words = text.split(' ');
    const last = words[words.length - 1];
    if (last.startsWith('@')) {
      words[words.length - 1] = `@${user.replace(' ', '')} `;
    } else {
      words.push(`@${user.replace(' ', '')} `);
    }
    setText(words.join(' '));
    setShowMentions(false);
    textareaRef.current?.focus();
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    addComment(uid, text.trim(), currentUser);
    setText('');
    setShowMentions(false);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === '@') setShowMentions(true);
    if (e.key === 'Escape') setShowMentions(false);
    if (e.key === 'Enter' && e.metaKey) handleSubmit(e as unknown as React.FormEvent);
  }

  if (!meta) return null;

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-2.5 border-b border-[#1F2937] bg-[#111827] flex-shrink-0">
        <p className="text-[9px] font-mono font-bold text-[#9CA3AF] tracking-[0.18em]">
          KOMMENTARE ({comments.length})
        </p>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-[#1F2937]">
        {comments.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 gap-2">
            <MessageSquare className="w-5 h-5 text-[#374151]" />
            <p className="text-[9px] font-mono text-[#4B5563]">KEINE KOMMENTARE</p>
          </div>
        ) : (
          comments.map(c => (
            <div key={c.id} className="px-4 py-3 group">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 bg-[#1F2937] border border-[#374151] flex items-center justify-center text-[9px] font-mono font-bold text-[#9CA3AF]">
                    {c.author[0]}
                  </span>
                  <span className="text-[9px] font-mono font-bold text-[#D1D5DB]">{c.author}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[8px] font-mono text-[#4B5563]">{fmtTs(c.createdAt)}</span>
                  {c.author === currentUser && (
                    <button onClick={() => deleteComment(uid, c.id)}
                      className="opacity-0 group-hover:opacity-100 text-[#4B5563] hover:text-red-500 transition-all">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
              <p
                className="text-[10px] text-[#9CA3AF] leading-relaxed"
                dangerouslySetInnerHTML={{ __html: highlightMentions(c.text) }}
              />
              {c.mentions.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {c.mentions.map(m => (
                    <span key={m} className="text-[8px] font-mono text-blue-400 bg-[#1F2937] px-1.5 py-0.5 border border-blue-900/40">
                      @{m}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <div className="border-t border-[#1F2937] p-3 flex-shrink-0 relative">
        {showMentions && (
          <div className="absolute bottom-full left-3 right-3 bg-[#1F2937] border border-[#374151] shadow-lg z-10">
            {USERS.map(u => (
              <button key={u} onClick={() => insertMention(u)}
                className="flex items-center gap-2 w-full px-3 py-2 text-left text-[10px] font-mono text-[#D1D5DB] hover:bg-[#374151] transition-colors">
                <AtSign className="w-3 h-3 text-blue-400" />
                {u}
              </button>
            ))}
          </div>
        )}
        <form onSubmit={handleSubmit} className="flex flex-col gap-2">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={e => { setText(e.target.value); if (!e.target.value.includes('@')) setShowMentions(false); }}
            onKeyDown={handleKeyDown}
            placeholder="Kommentar... (@Name für Mention, ⌘+Enter zum Senden)"
            rows={2}
            className="w-full bg-[#0A0F1E] border border-[#374151] text-[10px] font-mono text-[#D1D5DB] placeholder:text-[#4B5563] px-2 py-1.5 focus:outline-none focus:border-[#6B7280] resize-none"
          />
          <div className="flex items-center justify-between">
            <button type="button" onClick={() => setShowMentions(v => !v)}
              className="text-[#4B5563] hover:text-blue-400 transition-colors">
              <AtSign className="w-3.5 h-3.5" />
            </button>
            <button type="submit" disabled={!text.trim()}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#F9FAFB] text-[#0A0F1E] text-[9px] font-mono font-bold tracking-wider hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
              <Send className="w-3 h-3" /> SENDEN
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
