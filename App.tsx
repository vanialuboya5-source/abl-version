
import React, { useState, useEffect } from 'react';
import { AppTab, Language } from './types';
import { SUPPORTED_LANGUAGES, UI_TRANSLATIONS } from './constants';
import BibleReader from './components/BibleReader';
import CharacterGallery from './components/CharacterGallery';
import AIStudyHub from './components/AIStudyHub';
import Notebook from './components/Notebook';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTab>(AppTab.READER);
  const [islandExpanded, setIslandExpanded] = useState(false);
  const [darkMode, setDarkMode] = useState(true);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(() => {
    return localStorage.getItem('app_notif') === 'true';
  });
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('app_lang');
    return saved ? JSON.parse(saved) : SUPPORTED_LANGUAGES[0];
  });
  const [showSettings, setShowSettings] = useState(false);

  const t = UI_TRANSLATIONS[lang.code] || UI_TRANSLATIONS['en'];

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, [darkMode]);

  const toggleNotifications = async () => {
    try {
      if (!notificationsEnabled) {
        if (!("Notification" in window)) return;
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
          setNotificationsEnabled(true);
          localStorage.setItem('app_notif', 'true');
          new Notification("ABL VERSION", {
            body: t.DAILY_VERSE || "Connecté à la Parole.",
            icon: "https://cdn-icons-png.flaticon.com/512/3004/3004406.png"
          });
        }
      } else {
        setNotificationsEnabled(false);
        localStorage.setItem('app_notif', 'false');
      }
    } catch (e) {}
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') setDeferredPrompt(null);
  };

  const shareApp = async () => {
    const shareData = {
      title: 'ABL VERSION | Bible AI',
      text: 'Explorez la Bible avec l\'IA sur ABL VERSION !',
      url: window.location.href
    };
    try {
      if (navigator.share) await navigator.share(shareData);
      else {
        await navigator.clipboard.writeText(window.location.href);
        alert("Lien copié !");
      }
    } catch (err) {}
  };

  const changeLang = (l: Language) => {
    setLang(l);
    localStorage.setItem('app_lang', JSON.stringify(l));
  };

  const getTabLabel = (tab: AppTab) => {
    switch(tab) {
      case AppTab.READER: return t.BIBLE;
      case AppTab.CHARACTERS: return t.PERSOS;
      case AppTab.AI_STUDY: return t.STUDY;
      case AppTab.NOTEBOOK: return t.LOGS;
      default: return (tab as string).toUpperCase();
    }
  };

  return (
    <div className={`relative h-screen w-full flex flex-col overflow-hidden transition-all duration-700 ${darkMode ? 'bg-black' : 'bg-[#f4f4f7]'}`}>
      
      {darkMode && (
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="decor-blob top-[-10%] left-[-10%] w-[60%] h-[60%] bg-blue-600/20 rounded-full"></div>
          <div className="decor-blob bottom-[-15%] right-[-10%] w-[70%] h-[70%] bg-indigo-600/15 rounded-full [animation-delay:4s]"></div>
        </div>
      )}

      {/* LOGO PUBLICATION */}
      <div className="absolute top-12 left-12 z-50 pointer-events-none">
        <div className="flex flex-col">
          <span className="text-[48px] font-black tracking-[-0.05em] futuristic-font text-black dark:text-white leading-[0.85] drop-shadow-2xl">BIBLE</span>
          <span className="text-[14px] font-black tracking-[0.5em] uppercase opacity-40 futuristic-font text-black dark:text-white mt-3">ABL VERSION</span>
        </div>
      </div>

      <div className="fixed top-2 left-0 right-0 z-50 flex justify-center pointer-events-none">
        <div 
          onClick={() => setIslandExpanded(!islandExpanded)}
          className={`dynamic-island pointer-events-auto flex items-center px-7 py-2 mt-3 shadow-2xl cursor-pointer transition-all duration-500 rounded-[35px] ${islandExpanded ? 'min-w-[390px] py-7' : 'min-w-[220px]'}`}
        >
          <div className="flex items-center gap-5 w-full justify-between">
            <div className="flex items-center gap-4">
              <span className="text-2xl drop-shadow-md">{lang.flag}</span>
              <span className="text-[11px] font-black tracking-[0.35em] uppercase futuristic-font text-white">
                {islandExpanded ? `${lang.name} • ${getTabLabel(activeTab)}` : getTabLabel(activeTab)}
              </span>
              {!isOnline && <i className="fas fa-wifi-slash text-[11px] text-red-500 ml-2 animate-pulse"></i>}
            </div>
            
            <div className="flex items-center gap-3">
              <button onClick={(e) => { e.stopPropagation(); shareApp(); }} className="w-11 h-11 rounded-full flex items-center justify-center bg-white/20 hover:bg-white/40 transition-all active:scale-90">
                <i className="fas fa-share-nodes text-[13px] text-white"></i>
              </button>
              <button onClick={(e) => { e.stopPropagation(); toggleNotifications(); }} className={`w-11 h-11 rounded-full flex items-center justify-center transition-all active:scale-90 ${notificationsEnabled ? 'bg-amber-500 shadow-[0_0_25px_rgba(245,158,11,0.6)]' : 'bg-white/15'}`}>
                <i className={`fas ${notificationsEnabled ? 'fa-bell' : 'fa-bell-slash'} text-[13px] text-white`}></i>
              </button>
              <button onClick={(e) => { e.stopPropagation(); setShowSettings(!showSettings); }} className="w-11 h-11 rounded-full flex items-center justify-center bg-white/15 hover:bg-white/40 transition-all active:scale-90">
                <i className="fas fa-gear text-[13px] text-white"></i>
              </button>
              <button onClick={(e) => { e.stopPropagation(); setDarkMode(!darkMode); }} className="w-11 h-11 rounded-full flex items-center justify-center bg-white/15 hover:bg-white/40 transition-all active:scale-90">
                <i className={`fas ${darkMode ? 'fa-sun' : 'fa-moon'} text-[13px] text-white`}></i>
              </button>
            </div>
          </div>
        </div>
      </div>

      {showSettings && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-6 bg-black/65 backdrop-blur-3xl animate-in fade-in duration-700">
          <div className="w-full max-w-lg rounded-[60px] p-12 max-h-[90vh] overflow-y-auto glass-pure shadow-2xl border border-white/20">
            <div className="flex justify-between items-center mb-12">
              <h2 className="text-4xl font-black tracking-tighter futuristic-font text-black dark:text-white uppercase">{t.SELECTION}</h2>
              <button onClick={() => setShowSettings(false)} className="w-16 h-16 rounded-full bg-black/5 dark:bg-white/10 flex items-center justify-center hover:bg-white/20 transition-all active:scale-90"><i className="fas fa-times text-2xl"></i></button>
            </div>
            
            <div className="space-y-12">
              {deferredPrompt && (
                <button 
                  onClick={handleInstall}
                  className="w-full bg-blue-600 dark:bg-blue-500 text-white p-8 rounded-[40px] flex items-center justify-center gap-5 font-black uppercase text-[12px] tracking-[0.3em] futuristic-font shadow-2xl active:scale-95 transition-all"
                >
                  <i className="fas fa-download text-xl"></i> {t.INSTALL}
                </button>
              )}

              <div className="grid grid-cols-1 gap-5">
                {SUPPORTED_LANGUAGES.map(l => (
                  <button 
                    key={l.code}
                    onClick={() => changeLang(l)}
                    className={`flex items-center gap-7 p-7 rounded-[40px] transition-all border ${lang.code === l.code ? 'bg-black dark:bg-white text-white dark:text-black border-white/60 shadow-2xl scale-[1.03]' : 'bg-white/5 dark:bg-white/5 border-white/10 hover:bg-white/20'}`}
                  >
                    <span className="text-5xl">{l.flag}</span>
                    <p className="font-bold text-[11px] uppercase tracking-[0.3em] futuristic-font">{l.name}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 overflow-hidden pt-40 pb-36 px-4 relative z-10">
        <div className="h-full w-full rounded-[70px] overflow-hidden transition-all duration-1000 glass-pure shadow-2xl border border-white/20">
           {activeTab === AppTab.READER && <BibleReader language={lang.code} />}
           {activeTab === AppTab.CHARACTERS && <CharacterGallery language={lang.code} />}
           {activeTab === AppTab.AI_STUDY && <AIStudyHub language={lang.code} />}
           {activeTab === AppTab.NOTEBOOK && <Notebook language={lang.code} />}
        </div>
      </main>

      <div className="fixed bottom-10 left-0 right-0 z-50 flex justify-center px-12">
        <nav className="glass-pure w-full max-w-2xl rounded-[55px] px-5 py-5 flex justify-between items-center shadow-2xl border border-white/30">
          <button onClick={() => setActiveTab(AppTab.READER)} className={`flex-1 flex flex-col items-center py-7 transition-all duration-500 rounded-[45px] ${activeTab === AppTab.READER ? 'nav-active-glow' : 'opacity-25 hover:opacity-100'}`}>
            <i className="fas fa-book-bible text-3xl mb-2"></i>
            <span className="text-[11px] font-black uppercase futuristic-font tracking-[0.2em]">{t.BIBLE}</span>
          </button>
          <button onClick={() => setActiveTab(AppTab.CHARACTERS)} className={`flex-1 flex flex-col items-center py-7 transition-all duration-500 rounded-[45px] ${activeTab === AppTab.CHARACTERS ? 'nav-active-glow' : 'opacity-25 hover:opacity-100'}`}>
            <i className="fas fa-users-viewfinder text-3xl mb-2"></i>
            <span className="text-[11px] font-black uppercase futuristic-font tracking-[0.2em]">{t.PERSOS}</span>
          </button>
          <button onClick={() => setActiveTab(AppTab.AI_STUDY)} className={`flex-1 flex flex-col items-center py-7 transition-all duration-500 rounded-[45px] ${activeTab === AppTab.AI_STUDY ? 'nav-active-glow' : 'opacity-25 hover:opacity-100'}`}>
            <i className="fas fa-wand-magic-sparkles text-3xl mb-2"></i>
            <span className="text-[11px] font-black uppercase futuristic-font tracking-[0.2em]">{t.STUDY}</span>
          </button>
          <button onClick={() => setActiveTab(AppTab.NOTEBOOK)} className={`flex-1 flex flex-col items-center py-7 transition-all duration-500 rounded-[45px] ${activeTab === AppTab.NOTEBOOK ? 'nav-active-glow' : 'opacity-25 hover:opacity-100'}`}>
            <i className="fas fa-feather-pointed text-3xl mb-2"></i>
            <span className="text-[11px] font-black uppercase futuristic-font tracking-[0.2em]">{t.LOGS}</span>
          </button>
        </nav>
      </div>
    </div>
  );
};

export default App;
