
import React, { useState, useEffect } from 'react';
import { Note } from '../types';
import { UI_TRANSLATIONS } from '../constants';

interface Props { language: string; }

const Notebook: React.FC<Props> = ({ language }) => {
  const [notes, setNotes] = useState<Note[]>([]);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const t = UI_TRANSLATIONS[language] || UI_TRANSLATIONS['en'];

  useEffect(() => {
    const saved = localStorage.getItem('bible_notes');
    if (saved) setNotes(JSON.parse(saved));
  }, []);

  const saveNotes = (updated: Note[]) => {
    setNotes(updated);
    localStorage.setItem('bible_notes', JSON.stringify(updated));
  };

  const addNote = () => {
    if (!newContent.trim()) return;
    const note: Note = {
      id: Date.now().toString(),
      title: newTitle || "LOG_ENTRY",
      content: newContent,
      type: 'note',
      date: new Date()
    };
    saveNotes([note, ...notes]);
    setNewTitle('');
    setNewContent('');
    setShowAdd(false);
  };

  const deleteNote = (id: string) => {
    saveNotes(notes.filter(n => n.id !== id));
  };

  return (
    <div className="h-full flex flex-col bg-transparent relative overflow-hidden">
      <div className="scanline opacity-10"></div>
      
      <div className="px-6 pt-10 pb-6 flex justify-between items-end border-b border-black/5 dark:border-white/10 z-10">
        <div>
          <h1 className="text-3xl font-black futuristic-font text-black dark:text-white mb-2 uppercase tracking-tight">{t.LOGS}</h1>
          <p className="text-slate-400 dark:text-white/40 text-[10px] font-black uppercase tracking-[0.4em]">Archiving_Sequence</p>
        </div>
        <button onClick={() => setShowAdd(!showAdd)} className={`w-12 h-12 rounded-full flex items-center justify-center shadow-xl active:scale-90 transition-all border ${showAdd ? 'bg-slate-50 dark:bg-white/10 text-black dark:text-white border-white/20' : 'bg-black dark:bg-white text-white dark:text-black border-white/30'}`}>
          <i className={`fas ${showAdd ? 'fa-times' : 'fa-plus'} text-sm`}></i>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-8 pb-32 space-y-8 custom-scroll z-10">
        {showAdd && (
          <div className="glass-pure rounded-[32px] p-10 border border-black/5 dark:border-white/10 shadow-2xl animate-in slide-in-from-top-6 duration-300">
            <input 
              placeholder={t.LOG_TITLE} 
              value={newTitle} 
              onChange={(e) => setNewTitle(e.target.value)} 
              className="w-full bg-transparent border-none outline-none text-2xl font-black text-black dark:text-white mb-6 futuristic-font placeholder:text-slate-300 dark:placeholder:text-white/20 uppercase tracking-tighter" 
            />
            <textarea 
              placeholder={t.LOG_CONTENT} 
              value={newContent} 
              onChange={(e) => setNewContent(e.target.value)} 
              rows={5} 
              className="w-full bg-transparent border-none outline-none text-black dark:text-white resize-none bible-text text-xl leading-relaxed placeholder:text-slate-300 dark:placeholder:text-white/20" 
            />
            <button onClick={addNote} className="mt-8 w-full bg-black dark:bg-white text-white dark:text-black py-5 rounded-2xl font-black uppercase text-[11px] tracking-[0.4em] shadow-xl transition-all hover:scale-[1.02]">
              {t.ADD_LOG}
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6">
          {notes.map(note => (
            <div key={note.id} className="group futuristic-frame glass-pure rounded-[32px] p-10 border border-black/5 dark:border-white/10 hover:shadow-2xl transition-all relative">
              <div className="flex justify-between items-start mb-6">
                 <h3 className="text-xl font-black text-black dark:text-white futuristic-font tracking-tight">{note.title.toUpperCase()}</h3>
                 <button onClick={() => deleteNote(note.id)} className="w-10 h-10 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all hover:bg-red-500/20"><i className="fas fa-trash-can text-xs"></i></button>
              </div>
              <p className="text-black dark:text-white text-lg leading-relaxed bible-text">{note.content}</p>
              <div className="mt-10 flex justify-between items-center text-[10px] font-black uppercase text-slate-400 dark:text-white/40 tracking-[0.2em] futuristic-font">
                <span className="flex items-center gap-2"><i className="far fa-clock"></i> {new Date(note.date).toLocaleDateString()}</span>
                <span className={`px-4 py-1.5 rounded-full border ${note.type === 'verse' ? 'border-amber-500/30 text-amber-600 dark:text-amber-400 bg-amber-500/5' : 'border-slate-100 dark:border-white/10 text-slate-400 dark:text-white/30 uppercase'}`}>{note.type}</span>
              </div>
            </div>
          ))}
          {notes.length === 0 && !showAdd && (
            <div className="flex flex-col items-center justify-center py-24 opacity-20 dark:opacity-40">
              <i className="fas fa-terminal text-6xl mb-6 text-black dark:text-white"></i>
              <p className="text-[10px] font-black uppercase tracking-[0.6em] text-center text-black dark:text-white">{t.DATABASE_EMPTY}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Notebook;
