
import React, { useState, useEffect } from 'react';
import { Character } from '../types';
import { fetchCharacterList } from '../services/geminiService';
import { UI_TRANSLATIONS } from '../constants';

interface Props { language: string; }

const CharacterGallery: React.FC<Props> = ({ language }) => {
  const [characters, setCharacters] = useState<Character[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedChar, setSelectedChar] = useState<Character | null>(null);

  const t = UI_TRANSLATIONS[language] || UI_TRANSLATIONS['en'];

  const loadCharacters = async (q: string = "Personnages bibliques célèbres") => {
    setLoading(true);
    try {
      const data = await fetchCharacterList(q, language);
      setCharacters(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadCharacters(); }, [language]);

  return (
    <div className="h-full flex flex-col bg-transparent relative overflow-hidden">
      <div className="px-6 pt-10 pb-6 z-10">
        <h1 className="text-3xl font-black futuristic-font tracking-tighter text-black dark:text-white mb-6 uppercase">
          {t.PERSOS} <span className="opacity-30 dark:opacity-50">PRO</span>
        </h1>
        <div className="relative glass-pure rounded-3xl overflow-hidden border-white/10 shadow-inner">
          <input 
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadCharacters(search)}
            placeholder={t.SEARCH}
            className="w-full bg-transparent border-none px-6 py-5 pl-14 focus:ring-0 outline-none text-black dark:text-white futuristic-font text-[10px] tracking-widest placeholder:text-slate-400 dark:placeholder:text-white/30 uppercase"
          />
          <i className="fas fa-search absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 dark:text-white/40"></i>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-6 pb-28 z-10 custom-scroll">
        {loading ? (
          <div className="flex h-full flex-col items-center justify-center gap-4">
             <div className="w-12 h-12 border-[3px] border-black/5 dark:border-white/10 border-t-black dark:border-t-white rounded-full animate-spin"></div>
             <p className="text-[9px] font-black futuristic-font tracking-widest opacity-40 uppercase">{t.LOADING}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {characters.map((char, idx) => (
              <div 
                key={idx} 
                onClick={() => setSelectedChar(char)}
                className="glass-pure rounded-[32px] p-5 cursor-pointer hover:scale-[1.02] transition-all duration-500 group border-white/10 flex gap-5 items-center relative overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
                
                <div className="relative w-18 h-18 shrink-0 rounded-2xl overflow-hidden bg-white/5 border border-white/10 shadow-lg">
                    {/* Image mise à jour : Thème Chrétien, Paysage Biblique, Vieux Livres */}
                    <img 
                      src={`https://images.unsplash.com/photo-1543165796-5426273eaab3?auto=format&fit=crop&w=200&h=200&q=80&sig=${idx}`} 
                      alt={char.name}
                      className="w-full h-full object-cover grayscale opacity-80 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-700"
                    />
                </div>
                <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-black futuristic-font tracking-tight truncate text-black dark:text-white">
                      {char.name.toUpperCase()}
                    </h3>
                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-500 dark:text-white/50 truncate">
                      {char.role}
                    </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedChar && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/40 backdrop-blur-3xl animate-in fade-in duration-500">
          <div className="w-full max-w-lg glass-pure border-white/20 rounded-[50px] overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
            <div className="relative h-64 shrink-0 overflow-hidden">
                <img 
                  src={`https://images.unsplash.com/photo-1505664194779-8beaceb93744?auto=format&fit=crop&w=800&q=80`} 
                  className="w-full h-full object-cover brightness-90 dark:brightness-75"
                  alt={selectedChar.name}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-white dark:from-[#08080a] via-transparent to-transparent"></div>
                <button onClick={() => setSelectedChar(null)} className="absolute top-6 right-6 w-12 h-12 rounded-full bg-black/40 text-white backdrop-blur-xl flex items-center justify-center border border-white/20 hover:bg-black transition-all">
                    <i className="fas fa-times text-lg"></i>
                </button>
                <div className="absolute bottom-10 left-10">
                    <h2 className="text-4xl font-black futuristic-font tracking-tighter text-black dark:text-white">{selectedChar.name.toUpperCase()}</h2>
                    <p className="text-slate-500 dark:text-white/50 font-black uppercase text-[10px] tracking-[0.4em] mt-1">{selectedChar.category}</p>
                </div>
            </div>
            
            <div className="p-10 space-y-8 overflow-y-auto custom-scroll">
              <section>
                <h4 className="text-[10px] font-black uppercase text-slate-400 dark:text-white/30 mb-4 tracking-widest futuristic-font">{t.DOSSIER}</h4>
                <p className="text-xl leading-relaxed bible-text text-black dark:text-white">{selectedChar.description}</p>
              </section>
              <section className="bg-black/5 dark:bg-white/5 p-8 rounded-[35px] border border-white/5">
                <h4 className="text-[10px] font-black uppercase text-slate-400 dark:text-white/30 mb-4 tracking-widest futuristic-font">{t.SOURCES}</h4>
                <p className="text-base italic bible-text text-slate-700 dark:text-white/80">{selectedChar.references}</p>
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CharacterGallery;
