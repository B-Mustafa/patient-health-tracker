import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  addDoc,
  updateDoc,
  onSnapshot,
  query,
  doc,
  deleteDoc
} from 'firebase/firestore';
import {
  User, Heart, Ruler,
  ClipboardList, Trash2, Edit2,
  Printer, Send, Phone, Save, Cloud, Loader2, Search, X,
  Lock, Mail, LogOut, ShieldCheck, AlertCircle, ChevronLeft, ChevronRight, AlertTriangle,
  MessageSquare
} from 'lucide-react';

// --- Firebase Initialization ---
const firebaseConfig = {
  apiKey: "AIzaSyA3-9yGxOahLZ7LSmCeIRMLPk_ut5YdVyI",
  authDomain: "health-tracker-pro-d68ee.firebaseapp.com",
  projectId: "health-tracker-pro-d68ee",
  storageBucket: "health-tracker-pro-d68ee.firebasestorage.app",
  messagingSenderId: "161556186032",
  appId: "1:161556186032:web:50c4e9dc6150ffe504cc75"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = 'health-tracker-pro-001'; // Static ID for the artifact scope

const App = () => {
  // --- Auth State ---
  const [user, setUser] = useState(null);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [isAuthProcessing, setIsAuthProcessing] = useState(false);

  // --- App State ---
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Edit State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [isEditingSaving, setIsEditingSaving] = useState(false);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const recordsPerPage = 10;

  const initialFormState = {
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
  };

  const [formData, setFormData] = useState(initialFormState);
  const [bmi, setBmi] = useState(null);
  const [bmiStatus, setBmiStatus] = useState('');

  const [editFormData, setEditFormData] = useState(initialFormState);
  const [editBmi, setEditBmi] = useState(null);
  const [editBmiStatus, setEditBmiStatus] = useState('');

  // 1. Auth Listener Setup
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsAuthChecking(false);
    });
    return () => unsubscribe();
  }, []);

  // 2. Fetch Records (Only if logged in)
  useEffect(() => {
    if (!user) return;
    setLoading(true);

    const q = query(collection(db, 'artifacts', appId, 'public', 'data', 'health_records'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      // Sort by indexNo descending
      data.sort((a, b) => (b.indexNo || 0) - (a.indexNo || 0));
      setRecords(data);
      setLoading(false);
    }, (error) => {
      console.error("Firestore Error:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  // BMI Calculation Logic (Main Form)
  useEffect(() => {
    if (formData.weight && formData.height) {
      const weight = parseFloat(formData.weight);
      const height = parseFloat(formData.height) / 100; // cm to m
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

  // BMI Calculation Logic (Edit Form)
  useEffect(() => {
    if (editFormData.weight && editFormData.height) {
      const weight = parseFloat(editFormData.weight);
      const height = parseFloat(editFormData.height) / 100;
      if (height > 0) {
        const bmiValue = (weight / (height * height)).toFixed(1);
        setEditBmi(bmiValue);
        if (bmiValue < 18.5) setEditBmiStatus('Underweight');
        else if (bmiValue < 24.9) setEditBmiStatus('Normal');
        else if (bmiValue < 29.9) setEditBmiStatus('Overweight');
        else setEditBmiStatus('Obese');
      }
    } else {
      setEditBmi(null);
      setEditBmiStatus('');
    }
  }, [editFormData.weight, editFormData.height]);

  // Reset page to 1 when search term changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  // --- Handlers ---
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');

    // Safety check for user email
    if (authEmail.toLowerCase().trim() !== 'bhikhapurwalasujauddin@gmail.com') {
      setAuthError('Unauthorized user. Access restricted to Dr. Shujauddin.');
      return;
    }

    setIsAuthProcessing(true);
    try {
      await signInWithEmailAndPassword(auth, authEmail, authPassword);
      setAuthEmail('');
      setAuthPassword('');
    } catch (err) {
      console.error(err);
      let errorMsg = "An error occurred. Please try again.";
      if (err.code === 'auth/invalid-credential') errorMsg = "Invalid email or password.";
      setAuthError(errorMsg);
    } finally {
      setIsAuthProcessing(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error("Logout error", err);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleEditInputChange = (e) => {
    const { name, value } = e.target;
    setEditFormData(prev => ({ ...prev, [name]: value }));
  };

  const openEditModal = (record) => {
    setEditingId(record.id);
    setEditFormData({
      name: record.name || '',
      age: record.age || '',
      sex: record.sex || 'Male',
      weight: record.weight || '',
      height: record.height || '',
      itsNo: record.itsNo || '',
      mobile: record.mobile || '',
      bpSystolic: record.bpSystolic || '',
      bpDiastolic: record.bpDiastolic || '',
      bloodSugar: record.bloodSugar || '',
      date: record.date || new Date().toLocaleDateString('en-IN'),
    });
    setIsEditModalOpen(true);
  };

  const closeEditModal = () => {
    setIsEditModalOpen(false);
    // Slight delay to prevent flickering
    setTimeout(() => {
      setEditingId(null);
      setEditFormData(initialFormState);
      setEditBmi(null);
      setEditBmiStatus('');
    }, 200);
  };

  const saveNewRecord = async (e) => {
    e.preventDefault();
    if (!user) return;

    // --- ITS VALIDATION ---
    if (formData.itsNo) {
      const isDuplicate = records.some(r => r.itsNo === formData.itsNo);
      if (isDuplicate) {
        window.confirm(`ERROR: A record with ITS No. ${formData.itsNo} already exists! Please use a different number.`);
        return;
      }
    }

    setIsSaving(true);
    try {
      // Find highest indexNo
      const nextIdx = records.length > 0 ? Math.max(...records.map(r => r.indexNo || 0)) + 1 : 1;

      const newRecord = {
        indexNo: nextIdx,
        ...formData,
        bmi,
        bmiStatus,
        createdAt: new Date().toISOString(),
        createdBy: user.email
      };

      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'health_records'), newRecord);
      setFormData(initialFormState);
      setBmi(null);
    } catch (err) {
      console.error("Error saving record:", err);
    } finally {
      setIsSaving(false);
    }
  };

  const updateExistingRecord = async (e) => {
    e.preventDefault();
    if (!user || !editingId) return;

    // --- ITS VALIDATION (Check excluding current record) ---
    if (editFormData.itsNo) {
      const isDuplicate = records.some(r => r.itsNo === editFormData.itsNo && r.id !== editingId);
      if (isDuplicate) {
        window.confirm(`ERROR: ITS No. ${editFormData.itsNo} is already assigned to another patient!`);
        return;
      }
    }

    setIsEditingSaving(true);
    try {
      const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'health_records', editingId);
      await updateDoc(docRef, {
        ...editFormData,
        bmi: editBmi,
        bmiStatus: editBmiStatus,
        updatedAt: new Date().toISOString()
      });
      closeEditModal();
    } catch (err) {
      console.error("Error updating record:", err);
    } finally {
      setIsEditingSaving(false);
    }
  };

  const deleteRecord = async (id) => {
    if (!user) return;
    if (window.confirm("Are you sure you want to permanently delete this record?")) {
      try {
        await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'health_records', id));
      } catch (err) {
        console.error("Error deleting record:", err);
      }
    }
  };

   const shareOnWhatsApp = (record) => {
    const message = `*HEALTH REPORT - DR. SHUJAUDDIN*%0A---------------------------%0A*Patient:* ${record.name}%0A*ITS No:* ${record.itsNo || 'N/A'}%0A*Date:* ${record.date}%0A---------------------------%0A*BP:* ${record.bpSystolic}/${record.bpDiastolic} mmHg%0A*Sugar:* ${record.bloodSugar || 'N/A'} mg/dL%0A*BMI:* ${record.bmi || 'N/A'} (${record.bmiStatus || 'N/A'})%0A---------------------------%0A*Stay Healthy!*`;
    window.open(`https://wa.me/${record.mobile.replace(/\D/g, '')}?text=${message}`, '_blank');
  };

  // --- Filtering Logic ---
  const filteredRecords = records.filter(record => {
    const searchStr = searchTerm.toLowerCase();
    return (
      record.name?.toLowerCase().includes(searchStr) ||
      (record.mobile && record.mobile.includes(searchStr)) ||
      (record.itsNo && record.itsNo.toLowerCase().includes(searchStr)) ||
      (record.indexNo && record.indexNo.toString().includes(searchStr))
    );
  });

  // --- Pagination Logic ---
  const indexOfLastRecord = currentPage * recordsPerPage;
  const indexOfFirstRecord = indexOfLastRecord - recordsPerPage;
  const currentRecords = filteredRecords.slice(indexOfFirstRecord, indexOfLastRecord);
  const totalPages = Math.ceil(filteredRecords.length / recordsPerPage);

  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  // --- RENDER ---
  if (isAuthChecking) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white">
        <Loader2 size={48} className="animate-spin text-indigo-500 mb-4" />
        <h1 className="text-xl font-black italic tracking-widest uppercase">Initializing Secure Vault...</h1>
      </div>
    );
  }

  // Login View
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-[3rem] p-10 border-4 border-slate-900 shadow-[10px_10px_0px_0px_rgba(15,23,42,1)]">
          <div className="flex flex-col items-center text-center mb-10">
            <div className="bg-indigo-600 p-5 rounded-[2rem] text-white mb-6 shadow-xl border-4 border-indigo-900">
              <ShieldCheck size={48} />
            </div>
            <h1 className="text-4xl font-black italic tracking-tighter text-slate-900">HEALTH TRACKER PRO</h1>
            <p className="text-slate-500 font-bold uppercase text-xs tracking-[0.3em] mt-3">Authorized Medical Access</p>
          </div>

          {authError && (
            <div className="bg-rose-50 border-4 border-rose-100 text-rose-700 p-4 rounded-2xl mb-8 flex items-center gap-3 text-sm font-bold animate-pulse">
              <AlertCircle size={20} /> {authError}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Secure Email</label>
              <div className="relative">
                <Mail className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                <input
                  type="email"
                  required
                  placeholder="name@clinic.com"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  className="w-full p-5 pl-14 bg-slate-50 border-4 border-slate-100 rounded-3xl outline-none font-bold focus:border-indigo-500 transition-all placeholder:text-slate-300"
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Private Key</label>
              <div className="relative">
                <Lock className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="w-full p-5 pl-14 bg-slate-50 border-4 border-slate-100 rounded-3xl outline-none font-bold focus:border-indigo-500 transition-all placeholder:text-slate-300"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={isAuthProcessing}
              className="w-full mt-4 bg-indigo-600 hover:bg-indigo-700 text-white font-black py-5 rounded-3xl border-b-8 border-indigo-900 active:border-b-0 active:translate-y-2 transition-all flex items-center justify-center gap-3 text-xl disabled:opacity-50"
            >
              {isAuthProcessing ? <Loader2 className="animate-spin" /> : <Lock size={24} />}
              {isAuthProcessing ? 'AUTHENTICATING...' : 'ACCESS VAULT'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // App View
  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8 font-sans text-slate-800 pb-20 print:bg-white print:p-0">

      {/* Header */}
      <header className="mb-10 print:hidden">
        <div className="bg-indigo-600 rounded-[2.5rem] p-8 shadow-[8px_8px_0px_0px_rgba(49,46,129,1)] border-4 border-indigo-950 text-white flex flex-col md:flex-row md:justify-between md:items-center gap-6">
          <div className="flex items-center gap-5">
            <div className="bg-white/20 p-4 rounded-3xl border-2 border-white/30">
              <Heart className="text-white fill-white/20" size={40} />
            </div>
            <div>
              <h1 className="text-4xl font-black italic tracking-tighter">HEALTH TRACKER PRO</h1>
              <div className="flex items-center gap-3 mt-1">
                <p className="bg-emerald-400/20 text-emerald-200 px-3 py-1 rounded-full font-black text-[10px] uppercase tracking-widest flex items-center gap-1 border border-emerald-400/30">
                  <ShieldCheck size={12} /> Live Security Active
                </p>
                <p className="text-white/60 font-bold uppercase text-[10px] tracking-widest">• Dr. Shujauddin</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => window.print()}
              className="bg-white/10 p-4 rounded-2xl border-2 border-white/20 hover:bg-white/20 transition-all"
            >
              <Printer size={24} />
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 bg-rose-500 p-4 px-6 rounded-2xl border-2 border-rose-700 hover:bg-rose-600 transition-all font-black text-sm uppercase tracking-widest shadow-lg"
            >
              <LogOut size={20} /> Logout
            </button>
          </div>
        </div>
      </header>

      {/* Main Form Section */}
      <section className="mb-12 print:hidden">
        <form onSubmit={saveNewRecord} className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* Patient Details */}
          <div className="lg:col-span-8 bg-white rounded-[3rem] p-8 border-4 border-slate-900 shadow-[8px_8px_0px_0px_rgba(15,23,42,1)] relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 text-slate-50 opacity-10 -mr-4 -mt-4">
              <User size={120} />
            </div>

            <h2 className="font-black text-2xl uppercase tracking-tighter mb-8 flex items-center gap-4 text-slate-900 relative">
              <span className="bg-indigo-600 text-white p-2 rounded-xl"><User size={24} /></span>
              New Patient Admission
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Patient Full Name</label>
                <input required name="name" value={formData.name} onChange={handleInputChange} className="w-full p-5 bg-slate-50 border-4 border-slate-100 rounded-[2rem] outline-none font-bold focus:border-indigo-500 transition-all text-lg" placeholder="e.g. Murtaza Ali" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Age</label>
                  <input required type="number" name="age" value={formData.age} onChange={handleInputChange} className="w-full p-5 bg-slate-50 border-4 border-slate-100 rounded-[2rem] outline-none font-bold text-lg" placeholder="Years" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Gender</label>
                  <select name="sex" value={formData.sex} onChange={handleInputChange} className="w-full p-5 bg-slate-50 border-4 border-slate-100 rounded-[2rem] outline-none font-bold text-lg appearance-none">
                    <option>Male</option>
                    <option>Female</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">ITS No.</label>
                  <input name="itsNo" value={formData.itsNo} onChange={handleInputChange} className="w-full p-5 bg-blue-50 border-4 border-blue-100 rounded-[2rem] outline-none font-bold text-lg text-blue-900 focus:border-blue-500" placeholder="Unique ID" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Mobile No.</label>
                  <input required type="tel" name="mobile" value={formData.mobile} onChange={handleInputChange} className="w-full p-5 bg-emerald-50 border-4 border-emerald-100 rounded-[2rem] outline-none font-bold text-lg text-emerald-900 focus:border-emerald-500" placeholder="+91 ..." />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Examination Date</label>
                <input required type="text" name="date" value={formData.date} onChange={handleInputChange} className="w-full p-5 bg-slate-50 border-4 border-slate-100 rounded-[2rem] outline-none font-bold text-lg" />
              </div>
            </div>
          </div>

          {/* Vitals Sidebar */}
          <div className="lg:col-span-4 space-y-8">
            {/* BMI Box */}
            <div className="bg-amber-50 rounded-[2.5rem] p-6 border-4 border-amber-950 shadow-[6px_6px_0px_0px_rgba(69,26,3,1)]">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-black text-amber-900 text-sm uppercase flex items-center gap-2"><Ruler size={18} /> BMI Analytics</h3>
                {bmi && <span className={`px-3 py-1 rounded-full font-black text-[10px] uppercase tracking-widest border-2 ${bmiStatus === 'Normal' ? 'bg-emerald-400 border-emerald-600 text-white' : 'bg-rose-400 border-rose-600 text-white'}`}>{bmiStatus}</span>}
              </div>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="space-y-1">
                  <span className="text-[9px] font-black text-amber-700/50 uppercase ml-2 tracking-widest">Weight (kg)</span>
                  <input type="number" name="weight" value={formData.weight} onChange={handleInputChange} className="w-full p-4 bg-white border-2 border-amber-200 rounded-2xl outline-none font-bold text-center focus:border-amber-500" placeholder="00.0" />
                </div>
                <div className="space-y-1">
                  <span className="text-[9px] font-black text-amber-700/50 uppercase ml-2 tracking-widest">Height (cm)</span>
                  <input type="number" name="height" value={formData.height} onChange={handleInputChange} className="w-full p-4 bg-white border-2 border-amber-200 rounded-2xl outline-none font-bold text-center focus:border-amber-500" placeholder="000" />
                </div>
              </div>
              <div className="bg-amber-100/50 rounded-2xl p-4 text-center border-2 border-dashed border-amber-300">
                <p className="text-amber-800 font-black text-3xl italic">{bmi || '--'}</p>
                <p className="text-[9px] font-black text-amber-600 uppercase tracking-widest mt-1">Calculated BMI Index</p>
              </div>
            </div>

            {/* BP & Sugar Box */}
            <div className="bg-rose-50 rounded-[2.5rem] p-6 border-4 border-rose-950 shadow-[6px_6px_0px_0px_rgba(69,10,10,1)]">
              <h3 className="font-black text-rose-900 text-sm uppercase mb-4 flex items-center gap-2"><Heart size={18} /> Vitals Monitor</h3>
              <div className="space-y-4">
                <div className="flex gap-3">
                  <div className="flex-1">
                    <span className="text-[9px] font-black text-rose-700/50 uppercase ml-2 tracking-widest">Systolic</span>
                    <input type="number" name="bpSystolic" value={formData.bpSystolic} onChange={handleInputChange} className="w-full p-4 bg-white border-2 border-rose-200 rounded-2xl outline-none font-bold text-center focus:border-rose-500" placeholder="120" />
                  </div>
                  <div className="flex-1">
                    <span className="text-[9px] font-black text-rose-700/50 uppercase ml-2 tracking-widest">Diastolic</span>
                    <input type="number" name="bpDiastolic" value={formData.bpDiastolic} onChange={handleInputChange} className="w-full p-4 bg-white border-2 border-rose-200 rounded-2xl outline-none font-bold text-center focus:border-rose-500" placeholder="80" />
                  </div>
                </div>
                <div className="space-y-1">
                  <span className="text-[9px] font-black text-cyan-700/50 uppercase ml-2 tracking-widest">Blood Sugar (mg/dL)</span>
                  <input type="number" name="bloodSugar" value={formData.bloodSugar} onChange={handleInputChange} className="w-full p-4 bg-cyan-50 border-2 border-cyan-100 rounded-2xl outline-none font-bold text-center text-cyan-900 focus:border-cyan-400" placeholder="100" />
                </div>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="lg:col-span-12">
            <button
              type="submit"
              disabled={isSaving}
              className="w-full bg-slate-900 text-white font-black py-6 rounded-[2rem] border-b-[12px] border-indigo-600 active:border-b-0 active:translate-y-2 transition-all flex items-center justify-center gap-4 text-2xl tracking-tighter shadow-2xl disabled:opacity-50"
            >
              {isSaving ? <Loader2 className="animate-spin" /> : <Save size={32} />}
              {isSaving ? 'ARCHIVING RECORD...' : 'AUTHORIZE & SAVE PATIENT RECORD'}
            </button>
          </div>
        </form>
      </section>

      {/* Database Listing Section */}
      <section className="print:block">
        <div className="bg-slate-900 rounded-[2.5rem] p-8 mb-10 border-4 border-indigo-500 shadow-[8px_8px_0px_0px_rgba(79,70,229,1)] print:hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="bg-indigo-500 p-3 rounded-2xl"><ClipboardList className="text-white" size={28} /></div>
              <h2 className="font-black text-3xl uppercase italic text-white tracking-tighter">Medical Vault</h2>
            </div>
            <div className="relative flex-1 md:max-w-xl">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400" size={24} />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by Name, ITS No, Mobile or Index..."
                className="w-full p-5 pl-16 bg-slate-800 text-white border-4 border-slate-700 rounded-3xl outline-none font-bold focus:border-indigo-500 transition-all placeholder:text-slate-600"
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center p-20 text-slate-400">
            <Loader2 size={48} className="animate-spin mb-4" />
            <p className="font-black uppercase tracking-widest text-xs">Decrypting Records...</p>
          </div>
        ) : (
          <div className="space-y-6">
            {currentRecords.map((record) => (
              <div
                key={record.id}
                className="bg-white p-6 md:p-8 rounded-[3rem] border-4 border-slate-900 shadow-[6px_6px_0px_0px_rgba(15,23,42,1)] relative overflow-hidden group hover:translate-x-2 transition-transform print:border-2 print:shadow-none print:rounded-2xl print:p-4"
              >
                {/* Visual Flair for Group */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-slate-50 -mr-16 -mt-16 rounded-full group-hover:bg-indigo-50 transition-colors print:hidden"></div>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 relative">
                  <div className="flex flex-col md:flex-row gap-6 items-start md:items-center">
                    <div className="bg-slate-900 text-white min-w-[70px] h-[70px] flex flex-col items-center justify-center rounded-[1.8rem] font-black shadow-lg border-2 border-indigo-500">
                      <span className="text-[10px] opacity-50 leading-none">ID</span>
                      <span className="text-2xl leading-none">#{record.indexNo}</span>
                    </div>
                    <div>
                      <h3 className="font-black text-3xl uppercase tracking-tighter text-slate-900 group-hover:text-indigo-600 transition-colors">{record.name}</h3>
                      <div className="flex flex-wrap items-center gap-y-2 gap-x-4 mt-2">
                        <p className="bg-slate-100 px-3 py-1 rounded-full text-slate-600 font-bold text-xs uppercase tracking-widest flex items-center gap-1">
                          <User size={12} /> {record.age}Y • {record.sex}
                        </p>
                        <p className="bg-blue-50 text-blue-600 px-3 py-1 rounded-full font-bold text-xs uppercase tracking-widest flex items-center gap-1">
                          <ShieldCheck size={12} /> ITS: {record.itsNo || '---'}
                        </p>
                        <p className="bg-emerald-50 text-emerald-600 px-3 py-1 rounded-full font-bold text-xs uppercase tracking-widest flex items-center gap-1">
                          <Phone size={12} /> {record.mobile}
                        </p>
                        <p className="text-slate-400 font-bold text-xs uppercase tracking-[0.2em] ml-2 flex items-center gap-1">
                          <ClipboardList size={12} /> {record.date}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    {/* Vitals Summary Chips */}
                    <div className="flex gap-2">
                      <div className="bg-rose-50 border-2 border-rose-100 p-3 px-5 rounded-2xl text-center">
                        <p className="text-[10px] font-black text-rose-400 uppercase tracking-widest">BP Monitor</p>
                        <p className="font-black text-xl text-rose-900">{record.bpSystolic}/{record.bpDiastolic}</p>
                      </div>
                      <div className={`p-3 px-5 rounded-2xl text-center border-2 ${record.bmiStatus === 'Normal' ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 'bg-amber-50 border-amber-100 text-amber-700'}`}>
                        <p className="text-[10px] font-black opacity-60 uppercase tracking-widest">BMI Index</p>
                        <p className="font-black text-xl">{record.bmi || '--'}</p>
                      </div>
                      <div className="bg-cyan-50 border-2 border-cyan-100 p-3 px-5 rounded-2xl text-center">
                        <p className="text-[10px] font-black text-cyan-400 uppercase tracking-widest">Sugar</p>
                        <p className="font-black text-xl text-cyan-900">{record.bloodSugar || '--'}</p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 ml-4 print:hidden">
                      <button
                        onClick={() => openEditModal(record)}
                        className="p-4 bg-amber-100 text-amber-600 rounded-2xl hover:bg-amber-500 hover:text-white transition-all border-2 border-amber-200"
                      >
                        <Edit2 size={24} />
                      </button>
                      <button
                        onClick={() => deleteRecord(record.id)}
                        className="p-4 bg-rose-100 text-rose-500 rounded-2xl hover:bg-rose-500 hover:text-white transition-all border-2 border-rose-200"
                      >
                        <Trash2 size={24} />
                      </button>
                      <button onClick={() => shareOnWhatsApp(record)} title="Share on WhatsApp" className="p-4 bg-emerald-500 text-white rounded-2xl shadow-md hover:bg-emerald-600 transition-colors">
                        <MessageSquare size={24} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {filteredRecords.length === 0 && (
              <div className="bg-white rounded-[3rem] p-20 text-center border-4 border-slate-900 border-dashed">
                <AlertTriangle className="mx-auto text-slate-200 mb-6" size={80} />
                <h3 className="font-black text-2xl text-slate-300 uppercase italic tracking-tighter">No Confidential Records Found</h3>
              </div>
            )}
          </div>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="mt-12 flex justify-center items-center gap-3 print:hidden">
            <button
              onClick={() => paginate(currentPage - 1)}
              disabled={currentPage === 1}
              className="p-4 bg-white border-4 border-slate-900 rounded-2xl hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-white transition-all"
            >
              <ChevronLeft size={24} />
            </button>

            <div className="flex gap-2">
              {[...Array(totalPages)].map((_, i) => (
                <button
                  key={i + 1}
                  onClick={() => paginate(i + 1)}
                  className={`w-14 h-14 rounded-2xl font-black text-lg transition-all border-4 ${currentPage === i + 1
                    ? 'bg-indigo-600 text-white border-indigo-950 scale-110 shadow-lg'
                    : 'bg-white text-slate-900 border-slate-900 hover:bg-slate-100'
                    }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>

            <button
              onClick={() => paginate(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="p-4 bg-white border-4 border-slate-900 rounded-2xl hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-white transition-all"
            >
              <ChevronRight size={24} />
            </button>
          </div>
        )}
      </section>

      {/* Edit Modal (The "Everything" Reverted Section) */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-4xl rounded-[3.5rem] border-8 border-slate-900 shadow-[20px_20px_0px_0px_rgba(15,23,42,0.3)] overflow-hidden animate-in zoom-in-95 duration-300">

            {/* Modal Header */}
            <div className="bg-amber-400 p-8 flex justify-between items-center border-b-8 border-slate-900">
              <div className="flex items-center gap-4 text-slate-900">
                <div className="bg-white/30 p-3 rounded-2xl border-2 border-white/40">
                  <Edit2 size={32} />
                </div>
                <div>
                  <h2 className="text-3xl font-black uppercase italic tracking-tighter">Modify Record</h2>
                  <p className="font-bold text-xs uppercase tracking-[0.2em] opacity-70">Updating #ID {records.find(r => r.id === editingId)?.indexNo}</p>
                </div>
              </div>
              <button
                onClick={closeEditModal}
                className="bg-slate-900 text-white p-4 rounded-2xl hover:bg-rose-500 transition-colors"
              >
                <X size={28} />
              </button>
            </div>

            <form onSubmit={updateExistingRecord} className="p-8 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Basic Details */}
                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Patient Name</label>
                    <input required name="name" value={editFormData.name} onChange={handleEditInputChange} className="w-full p-5 bg-slate-50 border-4 border-slate-100 rounded-[2rem] outline-none font-bold text-lg focus:border-amber-400" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">ITS No.</label>
                      <input name="itsNo" value={editFormData.itsNo} onChange={handleEditInputChange} className="w-full p-5 bg-blue-50 border-4 border-blue-100 rounded-[2rem] outline-none font-bold text-lg focus:border-blue-400" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Mobile No.</label>
                      <input required type="tel" name="mobile" value={editFormData.mobile} onChange={handleEditInputChange} className="w-full p-5 bg-emerald-50 border-4 border-emerald-100 rounded-[2rem] outline-none font-bold text-lg focus:border-emerald-400" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Weight (kg)</label>
                      <input type="number" name="weight" value={editFormData.weight} onChange={handleEditInputChange} className="w-full p-5 bg-slate-50 border-4 border-slate-100 rounded-[2rem] outline-none font-bold text-lg focus:border-amber-400 text-center" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Height (cm)</label>
                      <input type="number" name="height" value={editFormData.height} onChange={handleEditInputChange} className="w-full p-5 bg-slate-50 border-4 border-slate-100 rounded-[2rem] outline-none font-bold text-lg focus:border-amber-400 text-center" />
                    </div>
                  </div>
                </div>

                {/* Vitals Section */}
                <div className="space-y-6">
                  <div className="bg-rose-50 p-6 rounded-[2.5rem] border-4 border-rose-100 space-y-6">
                    <p className="font-black text-rose-900 text-xs uppercase flex items-center gap-2"><Heart size={16} /> Vitals Override</p>
                    <div className="flex gap-4">
                      <div className="flex-1 space-y-1">
                        <span className="text-[9px] font-black text-rose-300 uppercase ml-2 tracking-widest">Sys</span>
                        <input type="number" name="bpSystolic" value={editFormData.bpSystolic} onChange={handleEditInputChange} className="w-full p-4 bg-white border-2 border-rose-200 rounded-xl outline-none font-bold text-center focus:border-amber-400" />
                      </div>
                      <div className="flex-1 space-y-1">
                        <span className="text-[9px] font-black text-rose-300 uppercase ml-2 tracking-widest">Dia</span>
                        <input type="number" name="bpDiastolic" value={editFormData.bpDiastolic} onChange={handleEditInputChange} className="w-full p-4 bg-white border-2 border-rose-200 rounded-xl outline-none font-bold text-center focus:border-amber-400" />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[9px] font-black text-cyan-300 uppercase ml-2 tracking-widest">Sugar (mg/dL)</span>
                      <input type="number" name="bloodSugar" value={editFormData.bloodSugar} onChange={handleEditInputChange} className="w-full p-4 bg-white border-2 border-cyan-200 rounded-xl outline-none font-bold text-center focus:border-amber-400" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex flex-col sm:flex-row gap-4 pt-4 border-t-4 border-slate-50">
                <button
                  type="button"
                  onClick={closeEditModal}
                  className="flex-1 bg-slate-200 hover:bg-slate-300 text-slate-700 font-black py-4 rounded-2xl transition-all text-lg"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  disabled={isEditingSaving}
                  className="flex-[2] bg-amber-500 hover:bg-amber-600 text-white font-black py-4 rounded-2xl transition-all flex items-center justify-center gap-3 text-lg shadow-lg border-b-4 border-amber-700 active:border-b-0 active:translate-y-1 disabled:opacity-50"
                >
                  {isEditingSaving ? <Loader2 className="animate-spin" /> : <Save />}
                  {isEditingSaving ? 'UPDATING...' : 'UPDATE RECORD'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      <footer className="mt-16 text-center opacity-30 text-[9px] font-black uppercase tracking-[0.5em] print:hidden">
        Health Tracker Pro • Advanced Medical Data Management System
      </footer>

    </div>
  );
};

export default App;