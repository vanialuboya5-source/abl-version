
import React, { useState, useEffect, useRef } from 'react';
import { BIBLE_BOOKS, UI_TRANSLATIONS, BIBLE_BOOKS_TRANSLATIONS } from '../constants';
import { fetchBibleChapter, generateBibleAudio, playPcmAudio } from '../services/geminiService';
import { Note } from '../types';

interface Props { language: string; }

const BibleReader: React.FC<Props> = ({ language }) => {
  const [selectedBook, setSelectedBook] = useState(BIBLE_BOOKS[0].name);
  const [selectedChapter, setSelectedChapter] = useState(1);
  const [content, setContent] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);

  const t = UI_TRANSLATIONS[language] || UI_TRANSLATIONS['en'];
  const bookNames = BIBLE_BOOKS_TRANSLATIONS[language] || BIBLE_BOOKS_TRANSLATIONS['en'];

  const loadChapter = async () => {
    setLoading(true);
    try {
      const text = await fetchBibleChapter(selectedBook, selectedChapter, language);
      // Faster processing of verses
      const verses = text.split(/\n(?=\d+\.)/).filter(v => v.trim() !== "");
      setContent(verses.length > 0 ? verses : [text]);
    } catch (e: any) {
      setContent(["Impossible de charger le texte. Réessayez plus tard."]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadChapter();
    // Reset audio state on navigation
    if (audioSourceRef.current) { audioSourceRef.current.stop(); setIsSpeaking(false); }
    window.speechSynthesis.cancel();
  }, [selectedBook, selectedChapter, language]);

  const handleListen = async () => {
    if (isSpeaking) { 
      if (audioSourceRef.current) audioSourceRef.current.stop();
      window.speechSynthesis.cancel();
      setIsSpeaking(false); 
      return; 
    }
    
    setIsSpeaking(true);
    const fullText = content.join(" ");

    // 1. Try AI Audio if Online
    if (navigator.onLine) {
      try {
        const audioData = await generateBibleAudio(fullText);
        if (audioData) {
          audioSourceRef.current = await playPcmAudio(audioData);
          audioSourceRef.current.onended = () => setIsSpeaking(false);
          return;
        }
      } catch (e) {
        console.warn("AI Audio failed, falling back to local speech engine.");
      }
    }

    // 2. Offline Fallback: Web Speech API
    const utterance = new SpeechSynthesisUtterance(fullText);
    utterance.lang = language;
    utterance.rate = 0.95;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const archiveVerse = (verse: string) => {
    const saved = localStorage.getItem('bible_notes');
    const notes: Note[] = saved ? JSON.parse(saved) : [];
    const newNote: Note = {
      id: Date.now().toString(),
      title: `${bookNames[selectedBook] || selectedBook} ${selectedChapter}`,
      content: verse,
      type: 'verse',
      date: new Date()
    };
    localStorage.setItem('bible_notes', JSON.stringify([newNote, ...notes]));
    alert(t.ARCHIVED);
  };

  const shareVerse = async (verse: string) => {
    const shareText = `"${verse}" — ${bookNames[selectedBook] || selectedBook} ${selectedChapter} (ABL VERSION)`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Bible Verset',
          text: shareText,
          url: window.location.href,
        });
      } catch (e) { console.error(e); }
    } else {
      navigator.clipboard.writeText(shareText);
      alert(t.COPY);
    }
  };

  return (
    <div className="flex flex-col h-full bg-transparent relative">
      <div className="px-8 py-10 flex items-center justify-between border-b border-white/10 glass-pure sticky top-0 z-20 mx-4 mt-4 rounded-[45px] shadow-2xl">
        <div className="flex gap-8 items-center">
            <select 
              value={selectedBook} 
              onChange={(e) => { setSelectedBook(e.target.value); setSelectedChapter(1); }} 
              className="bg-transparent text-xl font-black outline-none futuristic-font tracking-tight cursor-pointer appearance-none text-black dark:text-white"
            >
              {BIBLE_BOOKS.map(book => (
                <option key={book.name} value={book.name} className="bg-white dark:bg-[#0a0a0c]">
                  {(bookNames[book.name] || book.name).toUpperCase()}
                </option>
              ))}
            </select>
            <div className="w-[1px] h-8 bg-black/10 dark:bg-white/20"></div>
            <select 
              value={selectedChapter} 
              onChange={(e) => setSelectedChapter(Number(e.target.value))} 
              className="bg-transparent text-xl font-black opacity-40 outline-none futuristic-font cursor-pointer appearance-none text-black dark:text-white"
            >
              {Array.from({ length: BIBLE_BOOKS.find(b => b.name === selectedBook)?.chapters || 1 }, (_, i) => i + 1).map(num => <option key={num} value={num} className="bg-white dark:bg-[#0a0a0c]">{t.CH} {num}</option>)}
            </select>
        </div>
        <button 
          onClick={handleListen} 
          disabled={loading} 
          className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-500 shadow-2xl ${isSpeaking ? 'bg-black dark:bg-white text-white dark:text-black scale-110' : 'bg-black/5 dark:bg-white/10'}`}
        >
          <i className={`fas ${isSpeaking ? 'fa-stop' : 'fa-play'} text-sm`}></i>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-10 py-20 md:px-40 scroll-smooth custom-scroll relative z-10">
        {!navigator.onLine && (
          <div className="mb-12 p-6 rounded-[35px] bg-amber-500/10 border border-amber-500/20 text-center">
             <p className="text-[11px] font-black futuristic-font tracking-[0.2em] text-amber-600 dark:text-amber-400 uppercase">
               <i className="fas fa-signal-messenger mr-3"></i> {t.OFFLINE} — AUDIO LOCAL DISPONIBLE
             </p>
          </div>
        )}

        {loading ? (
          <div className="h-full flex flex-col items-center justify-center gap-10">
            <div className="w-2 h-24 bg-gradient-to-b from-blue-500 via-purple-500 to-transparent animate-pulse rounded-full shadow-[0_0_40px_rgba(59,130,246,0.6)]"></div>
            <p className="text-[12px] font-black futuristic-font tracking-[1em] opacity-40 uppercase">{t.LOADING}</p>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-24 pb-64">
            {content.map((verse, idx) => (
              <div key={idx} className="group relative animate-in fade-in slide-in-from-bottom-5 duration-700" style={{ animationDelay: `${idx * 50}ms` }}>
                <p className="bible-text text-3xl md:text-5xl leading-[1.6] text-black/90 dark:text-white/90 transition-all duration-700 hover:text-black dark:hover:text-white">
                  {verse}
                </p>
                <div className="flex gap-10 mt-12 opacity-0 group-hover:opacity-100 transition-all duration-500 translate-y-3 group-hover:translate-y-0">
                   <button onClick={() => archiveVerse(verse)} className="text-[11px] font-black uppercase text-amber-600 futuristic-font tracking-[0.2em] flex items-center gap-4 bg-amber-500/5 px-6 py-3 rounded-full border border-amber-500/15">
                     <i className="fas fa-bookmark"></i> {t.ARCHIVE}
                   </button>
                   <button onClick={() => shareVerse(verse)} className="text-[11px] font-black uppercase text-blue-600 futuristic-font tracking-[0.2em] flex items-center gap-4 bg-blue-500/5 px-6 py-3 rounded-full border border-blue-500/15">
                     <i className="fas fa-share-nodes"></i> {t.SHARE}
                   </button>
                   <button onClick={() => { navigator.clipboard.writeText(verse); alert(t.COPY); }} className="text-[11px] font-black uppercase text-slate-400 dark:text-white/20 futuristic-font tracking-[0.2em] flex items-center gap-4">
                     <i className="fas fa-copy"></i> {t.COPY}
                   </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default BibleReader;
