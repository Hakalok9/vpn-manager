
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, Search, Eye, EyeOff, Trash2, ShieldCheck, Monitor, 
  Smartphone, User, X, LogOut, Check, PlusCircle, 
  MinusCircle, Download, Copy, ChevronDown, Globe, 
  AlertCircle, RefreshCcw 
} from 'lucide-react';

const MASTER_PIN = '6851';
const LOCAL_STORAGE_KEY = 'chpokersi_vault_data';

const crypt = (text, key) => {
  const charData = text.split('').map((c, i) => 
    String.fromCharCode(c.charCodeAt(0) ^ key.charCodeAt(i % key.length))
  ).join('');
  return btoa(unescape(encodeURIComponent(charData)));
};

const decrypt = (encoded, key) => {
  try {
    const text = decodeURIComponent(escape(atob(encoded)));
    return text.split('').map((c, i) => 
      String.fromCharCode(c.charCodeAt(0) ^ key.charCodeAt(i % key.length))
    ).join('');
  } catch (e) { return "Decrypt Error"; }
};

const App = () => {
  const [entries, setEntries] = useState([]);
  const [initialDataHash, setInitialDataHash] = useState('');
  const [rawRemoteData, setRawRemoteData] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [visibleKeyIds, setVisibleKeyIds] = useState(new Set());
  const [expandedIds, setExpandedIds] = useState(new Set());
  const [copiedId, setCopiedId] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [newName, setNewName] = useState('');
  const [formAccesses, setFormAccesses] = useState([{ device: '', deviceType: 'phone', vpnKey: '', status: 'working' }]);

  useEffect(() => {
    const loadData = async () => {
      const savedLocal = localStorage.getItem(LOCAL_STORAGE_KEY);
      try {
        const response = await fetch('./data.json?t=' + Date.now());
        if (response.ok) {
          const remoteData = await response.json();
          setRawRemoteData(remoteData);
          setInitialDataHash(JSON.stringify(remoteData));
          if (savedLocal) setEntries(JSON.parse(savedLocal));
        }
      } catch (e) {
        if (savedLocal) setEntries(JSON.parse(savedLocal));
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    if (isAuthenticated) localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(entries));
  }, [entries, isAuthenticated]);

  const hasUnsavedChanges = useMemo(() => {
    if (!isAuthenticated || !initialDataHash) return false;
    const currentEncrypted = JSON.stringify(entries.map(e => ({
      ...e,
      accesses: e.accesses.map(a => ({...a, vpnKey: crypt(a.vpnKey, MASTER_PIN)}))
    })));
    return currentEncrypted !== initialDataHash;
  }, [entries, initialDataHash, isAuthenticated]);

  const handleLogin = (e) => {
    e.preventDefault();
    if (pinInput === MASTER_PIN) {
      if (entries.length === 0 && rawRemoteData) {
        const decoded = rawRemoteData.map(entry => ({
          ...entry,
          accesses: entry.accesses.map(access => ({
            ...access,
            vpnKey: access.vpnKey.length > 15 ? decrypt(access.vpnKey, MASTER_PIN) : access.vpnKey
          }))
        }));
        setEntries(decoded);
      }
      setIsAuthenticated(true);
      setPinError(false);
    } else {
      setPinError(true);
      setPinInput('');
    }
  };

  const deleteUser = (id) => {
    if (window.confirm("Удалить резидента навсегда в этом браузере?")) {
      setEntries(prev => prev.filter(item => item.id !== id));
    }
  };

  const handleExport = () => {
    const encrypted = entries.map(entry => ({
      ...entry,
      accesses: entry.accesses.map(access => ({
        ...access,
        vpnKey: crypt(access.vpnKey, MASTER_PIN)
      }))
    }));
    const blob = new Blob([JSON.stringify(encrypted, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'data.json';
    a.click();
    setInitialDataHash(JSON.stringify(encrypted));
  };

  const handleCopy = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredEntries = entries.filter(e => 
    e.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.accesses.some(a => a.device.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-sm glass-card p-10 rounded-[3rem] text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-indigo-600/20 text-indigo-400 mb-8 border border-indigo-500/30">
            <Globe className="w-10 h-10 animate-pulse" />
          </div>
          <h1 className="text-4xl font-black text-white mb-2 tracking-tighter uppercase">CHPOKERSI</h1>
          <form onSubmit={handleLogin} className="space-y-4">
            <input autoFocus type="password" placeholder="PIN" maxLength={4} className={`w-full bg-zinc-900 border ${pinError ? 'border-rose-500 animate-shake' : 'border-zinc-800'} rounded-2xl px-4 py-4 text-center text-3xl text-white outline-none font-mono transition-all`} value={pinInput} onChange={(e) => setPinInput(e.target.value)} />
            <button className="w-full bg-indigo-600 text-white font-black py-4 rounded-2xl hover:bg-indigo-500 transition-all uppercase text-xs">Unlock</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-6 lg:p-12 min-h-screen">
      <header className="flex items-center justify-between mb-12">
        <div className="flex items-center gap-4">
          <ShieldCheck className="text-indigo-500 w-8 h-8" />
          <div>
            <h1 className="text-2xl font-black text-white tracking-tighter uppercase">CHPOKERSI</h1>
            <p className="text-zinc-500 text-[9px] font-bold uppercase tracking-widest">Storage: {entries.length} units</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={handleExport} className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all border ${hasUnsavedChanges ? 'bg-indigo-600 text-white border-indigo-500 shadow-xl' : 'bg-white/5 border-white/10 text-zinc-400'}`}>
            <Download className="w-4 h-4" /> Export Sync
          </button>
          <button onClick={() => setIsAuthenticated(false)} className="p-2.5 text-zinc-600 hover:text-rose-500 transition-colors"><LogOut className="w-5 h-5" /></button>
        </div>
      </header>

      <div className="flex gap-4 mb-8">
        <div className="relative flex-1">
          <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-zinc-600 w-5 h-5" />
          <input type="text" placeholder="Поиск по базе..." className="w-full bg-zinc-900/50 border border-zinc-800 rounded-2xl pl-16 pr-6 py-4 text-zinc-200 outline-none focus:border-indigo-500 transition-all font-medium" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
        <button onClick={() => setIsModalOpen(true)} className="bg-indigo-600 hover:bg-indigo-500 text-white px-8 rounded-2xl flex items-center gap-2 font-black uppercase text-xs tracking-widest transition-all">
          <Plus className="w-5 h-5" /> Добавить
        </button>
      </div>

      <div className="space-y-4">
        {filteredEntries.map((entry) => (
          <div key={entry.id} className="glass-card rounded-[2rem] overflow-hidden">
            <div onClick={() => setExpandedIds(prev => { const n = new Set(prev); n.has(entry.id) ? n.delete(entry.id) : n.add(entry.id); return n; })} className="px-8 py-6 flex items-center justify-between cursor-pointer">
              <div className="flex items-center gap-5">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-zinc-800 text-zinc-500"><User className="w-6 h-6" /></div>
                <div><h4 className="text-lg font-black text-white tracking-tight leading-none">{entry.name}</h4><span className="text-[10px] text-zinc-500 uppercase tracking-widest">{entry.accesses.length} Devices</span></div>
              </div>
              <div className="flex items-center gap-4">
                <button onClick={(e) => { e.stopPropagation(); deleteUser(entry.id); }} className="p-3 text-zinc-700 hover:text-rose-500 transition-all"><Trash2 className="w-5 h-5" /></button>
                <ChevronDown className={`w-6 h-6 text-zinc-600 transition-transform ${expandedIds.has(entry.id) ? 'rotate-180' : ''}`} />
              </div>
            </div>
            {expandedIds.has(entry.id) && (
              <div className="px-8 pb-8 pt-2 space-y-3">
                {entry.accesses.map((access) => (
                  <div key={access.id} className="flex items-center gap-4 bg-black/40 border border-white/5 rounded-2xl p-4">
                    {access.deviceType === 'phone' ? <Smartphone className="text-indigo-400 w-5 h-5" /> : <Monitor className="text-indigo-400 w-5 h-5" />}
                    <div className="flex-1"><p className="text-xs font-bold text-zinc-300 truncate">{access.device || 'Device'}</p><code className="text-[10px] text-zinc-500 truncate block">{visibleKeyIds.has(access.id) ? access.vpnKey : '••••••••••••••••'}</code></div>
                    <div className="flex gap-1">
                      <button onClick={() => { const v = new Set(visibleKeyIds); v.has(access.id) ? v.delete(access.id) : v.add(access.id); setVisibleKeyIds(v); }} className="p-2 text-zinc-500 hover:text-white">{visibleKeyIds.has(access.id) ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
                      <button onClick={() => handleCopy(access.vpnKey, access.id)} className={`p-2 rounded-lg ${copiedId === access.id ? 'text-emerald-400' : 'text-zinc-500'}`}>{copiedId === access.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md">
          <div className="glass-card w-full max-w-lg rounded-[2.5rem] p-8">
            <div className="flex justify-between items-center mb-6"><h3 className="text-xl font-black text-white uppercase">Новый Резидент</h3><button onClick={() => setIsModalOpen(false)}><X className="w-6 h-6 text-zinc-500" /></button></div>
            <form onSubmit={(e) => {
              e.preventDefault();
              const newEntry = { id: Date.now().toString(), name: newName, accesses: formAccesses.map(a => ({...a, id: Math.random().toString()})) };
              setEntries([newEntry, ...entries]); setIsModalOpen(false); setNewName('');
            }} className="space-y-6">
              <input required type="text" placeholder="Имя" className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-5 py-4 text-white" value={newName} onChange={e => setNewName(e.target.value)} />
              {formAccesses.map((a, i) => (
                <div key={i} className="p-4 bg-white/5 rounded-2xl space-y-4">
                  <div className="flex gap-2">
                    <button type="button" onClick={() => { const u = [...formAccesses]; u[i].deviceType = 'phone'; setFormAccesses(u); }} className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase ${a.deviceType === 'phone' ? 'bg-indigo-600' : 'bg-black/40 text-zinc-500'}`}>Phone</button>
                    <button type="button" onClick={() => { const u = [...formAccesses]; u[i].deviceType = 'pc'; setFormAccesses(u); }} className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase ${a.deviceType === 'pc' ? 'bg-indigo-600' : 'bg-black/40 text-zinc-500'}`}>PC</button>
                  </div>
                  <input placeholder="Устройство" className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white" value={a.device} onChange={e => { const u = [...formAccesses]; u[i].device = e.target.value; setFormAccesses(u); }} />
                  <textarea required placeholder="VPN Ключ" className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-400 font-mono" value={a.vpnKey} onChange={e => { const u = [...formAccesses]; u[i].vpnKey = e.target.value; setFormAccesses(u); }} />
                </div>
              ))}
              <button type="submit" className="w-full bg-indigo-600 py-4 rounded-xl font-black uppercase text-xs">Сохранить</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
