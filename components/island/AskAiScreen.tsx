import React, { useEffect, useRef, useState } from 'react';
import { ChatMessage } from '../../types';
import { getChatResponse } from '../../services/geminiService';
import { uiSounds } from '../../services/soundService';

const RING = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-300';

const isWebUrl = (uri: string) => {
  try {
    return ['http:', 'https:'].includes(new URL(uri).protocol);
  } catch {
    return false;
  }
};

export const useAskAi = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [thinking, setThinking] = useState(false);
  const messagesRef = useRef<ChatMessage[]>([]);
  const busyRef = useRef(false);
  const thinkingRef = useRef(false);
  messagesRef.current = messages;
  thinkingRef.current = thinking;

  const send = async (override?: string) => {
    const text = override || input;
    if (!text.trim() || busyRef.current) return;
    busyRef.current = true;
    uiSounds.click();
    const history = messagesRef.current.map(m => ({ role: m.role, text: m.text }));
    setMessages(prev => [...prev, { id: `${Date.now()}u`, role: 'user', text, timestamp: Date.now() }]);
    setInput('');
    setLoading(true);
    try {
      const response = await getChatResponse(
        text,
        history,
        'Você é o assistente da Ilha Dinâmica. Responda de forma extremamente concisa, direta e útil. Se estiver no modo de pesquisa, priorize fontes recentes.',
        thinkingRef.current ? 'think' : 'search'
      );
      setMessages(prev => [...prev, { id: `${Date.now()}m`, role: 'model', text: response.text, timestamp: Date.now(), sources: response.sources }]);
      uiSounds.success();
    } catch {
      setMessages(prev => [...prev, { id: `${Date.now()}e`, role: 'model', text: 'Erro ao conectar.', timestamp: Date.now() }]);
      uiSounds.error();
    } finally {
      busyRef.current = false;
      setLoading(false);
    }
  };

  return { messages, input, setInput, loading, thinking, setThinking, send };
};

export const AskAiScreen: React.FC<{ chat: ReturnType<typeof useAskAi> }> = ({ chat }) => {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [chat.messages]);

  return (
    <div className="w-full h-full flex flex-col bg-black">
      <div className="h-14 flex justify-end items-center pr-14 pl-14">
        <button
          onClick={() => { uiSounds.click(); chat.setThinking(!chat.thinking); }}
          aria-pressed={chat.thinking}
          className={`h-8 flex items-center gap-1.5 px-3 rounded-full border text-white ${RING} ${chat.thinking ? 'bg-purple-600 border-purple-400' : 'bg-white/10 border-white/20'}`}
        >
          <span className="material-symbols-outlined !text-[14px]" aria-hidden="true">{chat.thinking ? 'psychology' : 'search'}</span>
          <span className="text-[11px] font-bold uppercase tracking-wider">{chat.thinking ? 'Pensando' : 'Pesquisa'}</span>
        </button>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto px-4 space-y-3 glass-scroll" aria-live="polite">
        {chat.messages.length === 0 && (
          <div className="h-full flex items-center justify-center text-white/70 text-center text-xs">
            <p>Pergunte qualquer coisa à IA.<br />Respostas rápidas e concisas.</p>
          </div>
        )}
        {chat.messages.map(msg => (
          <div key={msg.id} className={`flex flex-col gap-1 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div className={`max-w-[85%] p-2.5 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap break-words ${msg.role === 'user' ? 'bg-blue-600 text-white rounded-br-none' : 'bg-white/10 text-white rounded-bl-none'}`}>{msg.text}</div>
            {msg.sources && msg.sources.length > 0 && (
              <div className="flex flex-wrap gap-1.5 max-w-[85%]">
                {msg.sources.filter(src => isWebUrl(src.uri)).map((src, idx) => (
                  <a key={idx} href={src.uri} target="_blank" rel="noopener noreferrer" className={`flex items-center gap-1 bg-white/5 hover:bg-white/10 border border-white/10 px-2 py-1 rounded-full text-[11px] text-white/80 ${RING}`}>
                    <span className="material-symbols-outlined !text-[11px]" aria-hidden="true">public</span>
                    <span className="truncate max-w-[120px]">{src.title}</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        ))}
        {chat.loading && <p className="text-[11px] text-white/70">{chat.thinking ? 'Raciocinando...' : 'Respondendo...'}</p>}
        <div ref={endRef} />
      </div>
      <form onSubmit={e => { e.preventDefault(); chat.send(); }} className="p-3 border-t border-white/10 flex items-center gap-2">
        <input
          type="text"
          autoFocus
          aria-label="Pergunta para a IA"
          value={chat.input}
          onChange={e => chat.setInput(e.target.value)}
          placeholder={chat.thinking ? 'Pergunta complexa...' : 'Pesquisar ou perguntar...'}
          className={`flex-1 min-w-0 h-9 bg-white/5 rounded-full px-4 text-xs text-white placeholder-white/70 ${RING}`}
        />
        <button type="submit" aria-label="Enviar" disabled={!chat.input.trim() || chat.loading} className={`w-9 h-9 rounded-full bg-blue-600 text-white disabled:opacity-40 flex items-center justify-center ${RING}`}>
          <span className="material-symbols-outlined !text-[16px]" aria-hidden="true">send</span>
        </button>
      </form>
    </div>
  );
};
