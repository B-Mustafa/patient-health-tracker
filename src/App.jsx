import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInAnonymously, 
  signInWithCustomToken, 
  onAuthStateChanged 
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  onSnapshot, 
  query, 
  doc, 
  deleteDoc 
} from 'firebase/firestore';
import { 
  Plus, User, Activity, Heart, Ruler, 
  ClipboardList, Trash2, Calendar, Hash, 
  Share2, Printer, Send, Phone, Save, Cloud, Loader2, Search, X
} from 'lucide-react';

// --- Firebase Initialization ---
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = 'health-tracker-pro-001'; // Static ID for your Vercel app


const App = () => {
  const [user, setUser] = useState(null);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    sex: 'Male',
    weight: '',
    height: '',
    itsNo: '',
    mobile: '',
    bpSystolic: '',
    bpDiastolic: '',
    bloodSugar: '',
    date: new Date().toLocaleDateString('en-IN'),
  });

  const [bmi, setBmi] = useState(null);
  const [bmiStatus, setBmiStatus] = useState('');

// 1. Auth Setup
  useEffect(() => {
    const initAuth = async () => {
      try {
        await signInAnonymously(auth);
      } catch (err) {
        console.error("Auth Error:", err);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });
    return () => unsubscribe();
  }, []);

  // 2. Fetch Records
  useEffect(() => {
    if (!user) return;

    const q = query(collection(db, 'artifacts', appId, 'public', 'data', 'health_records'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      data.sort((a, b) => (b.indexNo || 0) - (a.indexNo || 0));
      setRecords(data);
      setLoading(false);
    }, (error) => {
      console.error("Firestore Error:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  // BMI Calculation
  useEffect(() => {
    if (formData.weight && formData.height) {
      const weight = parseFloat(formData.weight);
      const height = parseFloat(formData.height) / 100;
      if (height > 0) {
        const bmiValue = (weight / (height * height)).toFixed(1);
        setBmi(bmiValue);
        if (bmiValue < 18.5) setBmiStatus('Underweight');
        else if (bmiValue < 24.9) setBmiStatus('Normal');
        else if (bmiValue < 29.9) setBmiStatus('Overweight');
        else setBmiStatus('Obese');
      }
    } else {
      setBmi(null);
      setBmiStatus('');
    }
  }, [formData.weight, formData.height]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const saveRecord = async (e) => {
    e.preventDefault();
    if (!user) return;
    setIsSaving(true);

    try {
      const nextIdx = records.length > 0 ? Math.max(...records.map(r => r.indexNo || 0)) + 1 : 1;
      const newRecord = {
        indexNo: nextIdx,
        ...formData,
        bmi,
        bmiStatus,
        createdAt: new Date().toISOString()
      };
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'health_records'), newRecord);
      setFormData({
        name: '', age: '', sex: 'Male', weight: '', height: '', itsNo: '', mobile: '',
        bpSystolic: '', bpDiastolic: '', bloodSugar: '', date: new Date().toLocaleDateString('en-IN'),
      });
      setBmi(null);
    } catch (err) {
      console.error("Error saving record:", err);
    } finally {
      setIsSaving(false);
    }
  };

  const deleteRecord = async (id) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'health_records', id));
    } catch (err) {
      console.error("Error deleting record:", err);
    }
  };

  const shareToWhatsApp = (record) => {
    if (!record.mobile) return;
    let cleanPhone = record.mobile.replace(/\D/g, '');
    if (cleanPhone.length === 10) cleanPhone = '91' + cleanPhone;
    const text = `*Health Report - IDX: ${record.indexNo}*%0A*Name:* ${record.name.toUpperCase()}%0A*Age/Sex:* ${record.age}/${record.sex}%0A*ITS:* ${record.itsNo || 'N/A'}%0A*Date:* ${record.date}%0A%0A*Vitals:*%0A• BMI: ${record.bmi} (${record.bmiStatus})%0A• BP: ${record.bpSystolic}/${record.bpDiastolic} mmHg%0A• Sugar: ${record.bloodSugar || '--'} mg/dL%0A----------------------------%0AGenerated via Health Tracker Pro`;
    window.open(`https://wa.me/${cleanPhone}?text=${text}`, '_blank');
  };

  // Filter Logic for Search
  const filteredRecords = records.filter(record => {
    const searchStr = searchTerm.toLowerCase();
    return (
      record.name.toLowerCase().includes(searchStr) ||
      (record.mobile && record.mobile.includes(searchStr)) ||
      (record.itsNo && record.itsNo.toLowerCase().includes(searchStr)) ||
      (record.indexNo && record.indexNo.toString().includes(searchStr))
    );
  });

  return (
    <div className="min-h-screen bg-slate-50 p-4 font-sans text-slate-800 pb-20 print:bg-white print:p-0">
      {/* Header */}
      <header className="mb-6 print:hidden">
        <div className="bg-indigo-600 rounded-3xl p-6 shadow-[8px_8px_0px_0px_rgba(49,46,129,1)] border-4 border-indigo-950 text-white relative overflow-hidden">
          <div className="relative z-10 flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-black italic tracking-tighter">HEALTH TRACKER PRO</h1>
              <div className="flex items-center gap-2 mt-1">
                <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></div>
                <p className="opacity-90 font-bold uppercase text-[10px] tracking-widest flex items-center gap-1">
                  <Cloud size={12} /> Live Database
                </p>
              </div>
            </div>
            <button onClick={() => window.print()} className="bg-white/20 p-2 rounded-xl border border-white/30 hover:bg-white/30">
              <Printer size={22} />
            </button>
          </div>
        </div>
      </header>

      {/* Entry Form */}
      <section className="mb-10 print:hidden">
        <form onSubmit={saveRecord} className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border-4 border-slate-900 shadow-[6px_6px_0px_0px_rgba(15,23,42,1)]">
            <div className="flex items-center justify-between mb-6 border-b-4 border-slate-50 pb-4">
              <div className="flex items-center gap-3">
                <div className="bg-blue-600 p-2 rounded-xl text-white">
                   <User size={24} />
                </div>
                <h2 className="font-black text-2xl uppercase tracking-tighter">New Patient</h2>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Patient Full Name</label>
                <input required name="name" value={formData.name} onChange={handleInputChange} placeholder="Ex: John Doe" className="w-full p-4 bg-slate-50 border-4 border-slate-100 rounded-2xl outline-none font-bold focus:border-blue-500 transition-all" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Age</label>
                  <input required type="number" name="age" value={formData.age} onChange={handleInputChange} placeholder="Yrs" className="w-full p-4 bg-slate-50 border-4 border-slate-100 rounded-2xl outline-none font-bold" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Sex</label>
                  <select name="sex" value={formData.sex} onChange={handleInputChange} className="w-full p-4 bg-slate-50 border-4 border-slate-100 rounded-2xl outline-none font-bold appearance-none">
                    <option>Male</option>
                    <option>Female</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">ITS No.</label>
                  <input name="itsNo" value={formData.itsNo} onChange={handleInputChange} placeholder="ID No" className="w-full p-4 bg-blue-50 border-4 border-blue-100 rounded-2xl outline-none font-bold" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Mobile No.</label>
                  <input required type="tel" name="mobile" value={formData.mobile} onChange={handleInputChange} placeholder="WhatsApp No" className="w-full p-4 bg-emerald-50 border-4 border-emerald-100 rounded-2xl outline-none font-bold focus:border-emerald-500" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
              <div className="bg-amber-50 p-4 rounded-3xl border-4 border-amber-100">
                <p className="font-black text-amber-900 text-xs mb-3 uppercase flex items-center gap-2">
                  <Ruler size={14} /> BMI Calculator
                </p>
                <div className="grid grid-cols-2 gap-3 mb-3">
                  <input type="number" name="weight" value={formData.weight} onChange={handleInputChange} placeholder="Weight (kg)" className="w-full p-3 bg-white border-2 border-amber-200 rounded-xl outline-none font-bold" />
                  <input type="number" name="height" value={formData.height} onChange={handleInputChange} placeholder="Height (cm)" className="w-full p-3 bg-white border-2 border-amber-200 rounded-xl outline-none font-bold" />
                </div>
                {bmi && <div className="text-center p-2 bg-amber-500 text-white rounded-xl font-black text-sm uppercase italic">BMI: {bmi} • {bmiStatus}</div>}
              </div>

              <div className="space-y-3">
                 <div className="bg-rose-50 p-4 rounded-3xl border-4 border-rose-100">
                  <p className="font-black text-rose-900 text-xs mb-2 uppercase flex items-center gap-2"><Heart size={14} /> BP (Systolic / Diastolic)</p>
                  <div className="flex gap-2">
                    <input type="number" name="bpSystolic" value={formData.bpSystolic} onChange={handleInputChange} placeholder="Sys" className="w-1/2 p-3 bg-white border-2 border-rose-200 rounded-xl outline-none font-bold text-center" />
                    <input type="number" name="bpDiastolic" value={formData.bpDiastolic} onChange={handleInputChange} placeholder="Dia" className="w-1/2 p-3 bg-white border-2 border-rose-200 rounded-xl outline-none font-bold text-center" />
                  </div>
                </div>
                <div className="bg-cyan-50 p-4 rounded-3xl border-4 border-cyan-100">
                  <p className="font-black text-cyan-900 text-xs mb-2 uppercase flex items-center gap-2">Random Blood Sugar</p>
                  <input type="number" name="bloodSugar" value={formData.bloodSugar} onChange={handleInputChange} placeholder="mg/dL" className="w-full p-3 bg-white border-2 border-cyan-200 rounded-xl outline-none font-bold text-center" />
                </div>
              </div>
            </div>

            <button type="submit" disabled={!user || isSaving} className="w-full mt-6 bg-indigo-600 hover:bg-indigo-700 text-white font-black py-4 rounded-2xl border-b-8 border-indigo-900 active:border-b-0 active:mt-1 transition-all flex items-center justify-center gap-3 text-xl shadow-xl disabled:opacity-50">
              {isSaving ? <Loader2 className="animate-spin" /> : <Save />}
              {isSaving ? 'SAVING DATA...' : 'SAVE RECORD'}
            </button>
          </div>
        </form>
      </section>

      {/* Database & Search */}
      <section className="print:block">
        <div className="bg-slate-900 rounded-3xl p-6 mb-8 border-4 border-indigo-500 shadow-[6px_6px_0px_0px_rgba(79,70,229,1)] print:hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <ClipboardList className="text-white" size={28} />
              <h2 className="font-black text-2xl uppercase italic text-white tracking-tighter">Database</h2>
            </div>
            
            {/* SEARCH BOX */}
            <div className="relative flex-1 md:max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search Name, Mobile, or ITS No..."
                className="w-full p-4 pl-12 bg-slate-800 border-2 border-slate-700 rounded-2xl text-white font-bold outline-none focus:border-indigo-500 transition-all placeholder:text-slate-500"
              />
              {searchTerm && (
                <button onClick={() => setSearchTerm('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                  <X size={18} />
                </button>
              )}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center p-20 text-slate-400">
             <Loader2 size={40} className="animate-spin mb-4" />
             <p className="font-black uppercase tracking-widest text-xs">Accessing Cloud Vault...</p>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="bg-slate-200 border-4 border-dashed border-slate-300 rounded-3xl p-16 text-center text-slate-400 font-black uppercase italic">
            {searchTerm ? `No matches found for "${searchTerm}"` : "No records in database"}
          </div>
        ) : (
          <div className="space-y-6">
            {filteredRecords.map((record) => (
              <div key={record.id} className="bg-white border-4 border-slate-900 rounded-3xl overflow-hidden shadow-[6px_6px_0px_0px_rgba(15,23,42,1)] break-inside-avoid">
                <div className="bg-slate-900 p-4 flex justify-between items-center text-white">
                  <div className="flex gap-4 text-[10px] font-black uppercase tracking-widest overflow-x-auto whitespace-nowrap scrollbar-hide">
                    <span className="text-amber-400">#IDX-${record.indexNo}</span>
                    <span>{record.date}</span>
                    <span className="text-emerald-400">ITS: {record.itsNo || 'N/A'}</span>
                  </div>
                  <button onClick={() => deleteRecord(record.id)} className="p-2 bg-rose-500/20 text-rose-400 rounded-xl hover:bg-rose-500 hover:text-white transition-all print:hidden">
                    <Trash2 size={16} />
                  </button>
                </div>
                
                <div className="p-5 grid grid-cols-2 md:grid-cols-4 gap-6">
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Patient Details</p>
                    <p className="font-black text-xl leading-none uppercase truncate mb-1">{record.name}</p>
                    <p className="text-xs text-slate-500 font-bold uppercase">{record.age}Y • {record.sex}</p>
                    <p className="text-xs text-emerald-600 font-black mt-1 flex items-center gap-1"><Phone size={10} /> {record.mobile}</p>
                  </div>
                  <div className="bg-amber-50 p-3 rounded-2xl border-2 border-amber-100">
                    <p className="text-[10px] font-black text-amber-600 uppercase mb-1">BMI Stats</p>
                    <p className="font-black text-2xl text-amber-900 leading-none">{record.bmi}</p>
                    <p className="text-[10px] font-black text-amber-500 uppercase mt-1 italic">{record.bmiStatus}</p>
                  </div>
                  <div className="bg-rose-50 p-3 rounded-2xl border-2 border-rose-100">
                    <p className="text-[10px] font-black text-rose-600 uppercase mb-1">BP (mmHg)</p>
                    <p className="font-black text-2xl text-rose-800 leading-none">{record.bpSystolic}/{record.bpDiastolic}</p>
                  </div>
                  <div className="bg-cyan-50 p-3 rounded-2xl border-2 border-cyan-100">
                    <p className="text-[10px] font-black text-cyan-600 uppercase mb-1">Sugar (RBS)</p>
                    <p className="font-black text-2xl text-cyan-800 leading-none">{record.bloodSugar || '--'}</p>
                    <p className="text-[10px] font-black text-cyan-400 uppercase mt-1 tracking-widest">mg/dL</p>
                  </div>
                </div>
                
                <div className="px-5 pb-5 flex gap-3 print:hidden">
                   <button 
                    onClick={() => shareToWhatsApp(record)}
                    className="flex-1 bg-emerald-500 text-white text-md font-black py-4 rounded-2xl border-b-4 border-emerald-800 hover:bg-emerald-600 active:border-b-0 active:mt-1 transition-all flex items-center justify-center gap-2 shadow-lg"
                   >
                     <Send size={20}/> WHATSAPP REPORT
                   </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <footer className="mt-16 text-center opacity-30 text-[9px] font-black uppercase tracking-[0.5em] print:hidden">
        Health Tracker Pro • Advanced Medical Data Management
      </footer>
    </div>
  );
};

export default App;