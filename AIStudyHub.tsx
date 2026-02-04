
import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage } from '../types';
import { performBibleStudy, generateBibleAudio, playPcmAudio } from '../services/geminiService';
import { UI_TRANSLATIONS } from '../constants';

interface Props { language: string; }

const WELCOME_MESSAGES: Record<string, string> = {
  fr: "Quelle étude biblique souhaitez-vous approfondir aujourd'hui ?",
  en: "Which Bible study topic would you like to explore today?",
  ln: "Olingi toyekola nini na Biblia lelo?",
  es: "¿Qué estudio bíblico te gustaría profundizar hoy?",
  sw: "Je, ungependa kujifunza nini kwenye Biblia leo?"
};

const AIStudyHub: React.FC<Props> = ({ language }) => {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem('chat_history');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);

  const t = UI_TRANSLATIONS[language] || UI_TRANSLATIONS['en'];

  useEffect(() => {
    if (messages.length === 0 || (messages.length === 1 && messages[0].role === 'model')) {
      setMessages([{
        role: 'model',
        content: WELCOME_MESSAGES[language] || WELCOME_MESSAGES['en'],
        timestamp: new Date()
      }]);
    }
  }, [language]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    localStorage.setItem('chat_history', JSON.stringify(messages));
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    const userMsg: ChatMessage = { role: 'user', content: input, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const response = await performBibleStudy(input, language);
      setMessages(prev => [...prev, { role: 'model', content: response, timestamp: new Date() }]);
    } catch (e) {
      setMessages(prev => [...prev, { role: 'model', content: "AI Connection Error.", timestamp: new Date() }]);
    } finally {
      setLoading(false);
    }
  };

  const playAudio = async (text: string, idx: number) => {
    if (speakingIdx === idx) { audioSourceRef.current?.stop(); setSpeakingIdx(null); return; }
    try {
      setSpeakingIdx(idx);
      const audioData = await generateBibleAudio(text);
      if (audioData) {
        audioSourceRef.current = await playPcmAudio(audioData);
        audioSourceRef.current.onended = () => setSpeakingIdx(null);
      } else {
        setSpeakingIdx(null);
      }
    } catch (e) { setSpeakingIdx(null); }
  };

  return (
    <div className="h-full flex flex-col bg-transparent relative">
      <div className="scanline opacity-5"></div>
      
      <div className="px-8 pt-12 pb-6 border-b border-black/10 dark:border-white/10 z-10">
        <h1 className="text-4xl font-black futuristic-font text-black dark:text-white uppercase tracking-tighter">{t.STUDY}</h1>
        <p className="text-slate-400 dark:text-white/40 text-[10px] font-black uppercase tracking-[0.5em] mt-2 flex items-center gap-3">
           <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
           {t.ACTIVE_SYSTEM}: {language.toUpperCase()}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-10 space-y-10 custom-scroll z-10" ref={scrollRef}>
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2 duration-300`}>
            <div className={`max-w-[92%] ${msg.role === 'user' ? 'bg-black dark:bg-white text-white dark:text-black rounded-[32px] rounded-tr-sm px-6 py-5 shadow-xl' : ''}`}>
              {msg.role === 'model' && (
                <div className="flex flex-col gap-4">
                  <div className="glass-pure rounded-[32px] rounded-tl-sm px-7 py-6 border border-black/10 dark:border-white/10 shadow-lg">
                    <p className="bible-text text-xl leading-relaxed text-black dark:text-white">
                      {msg.content}
                    </p>
                  </div>
                  <button onClick={() => playAudio(msg.content, idx)} className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${speakingIdx === idx ? 'bg-black dark:bg-white text-white dark:text-black scale-110 shadow-xl' : 'bg-slate-100 dark:bg-white/10 text-slate-500 dark:text-white'}`}>
                    <i className={`fas ${speakingIdx === idx ? 'fa-pause' : 'fa-play'} text-xs`}></i>
                  </button>
                </div>
              )}
              {msg.role === 'user' && <p className="text-lg font-bold leading-tight text-white dark:text-black">{msg.content}</p>}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="glass-pure rounded-[24px] px-6 py-4 flex items-center gap-4 border border-black/5 dark:border-white/10 shadow-md">
              <span className="w-2 h-2 bg-black dark:bg-white rounded-full animate-bounce"></span>
              <span className="w-2 h-2 bg-black dark:bg-white rounded-full animate-bounce [animation-delay:0.2s]"></span>
              <span className="w-2 h-2 bg-black dark:bg-white rounded-full animate-bounce [animation-delay:0.4s]"></span>
            </div>
          </div>
        )}
      </div>

      <div className="p-6 z-10">
        <div className="glass-pure rounded-[40px] p-2 flex gap-4 border border-black/10 dark:border-white/20 shadow-2xl">
          <input 
            type="text" 
            value={input} 
            onChange={(e) => setInput(e.target.value)} 
            onKeyDown={(e) => e.key === 'Enter' && handleSend()} 
            placeholder={t.ASK_WISDOM} 
            className="flex-1 bg-transparent border-none outline-none px-6 py-5 text-black dark:text-white text-lg font-medium placeholder:text-slate-400 dark:placeholder:text-white/20 uppercase" 
          />
          <button 
            onClick={handleSend} 
            disabled={!input.trim() || loading} 
            className="w-14 h-14 bg-black dark:bg-white text-white dark:text-black rounded-full flex items-center justify-center transition-all active:scale-90 disabled:opacity-20"
          >
            <i className="fas fa-arrow-up text-lg"></i>
          </button>
        </div>
      </div>
    </div>
  );
};

export default AIStudyHub;
