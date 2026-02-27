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
  Lock, Mail, LogOut, ShieldCheck, AlertCircle, ChevronLeft, ChevronRight, AlertTriangle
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
const appId = 'health-tracker-pro-001'; // Static ID

const App = () => {
  // --- Auth State ---
  const [user, setUser] = useState(null);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [isAuthProcessing, setIsAuthProcessing] = useState(false);

  // --- App State (Main Form) ---
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  // --- Edit Modal State ---
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [isEditingSaving, setIsEditingSaving] = useState(false);
  
  // --- Delete Modal State ---
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [recordToDelete, setRecordToDelete] = useState(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  // --- Pagination State ---
  const [currentPage, setCurrentPage] = useState(1);
  const recordsPerPage = 10;
  
  const initialFormState = {
    name: '', age: '', sex: 'Male', weight: '', height: '', 
    itsNo: '', mobile: '', bpSystolic: '', bpDiastolic: '', 
    bloodSugar: '', date: new Date().toLocaleDateString('en-IN'),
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
      data.sort((a, b) => (b.indexNo || 0) - (a.indexNo || 0));
      setRecords(data);
      setLoading(false);
    }, (error) => {
      console.error("Firestore Error:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  // BMI Calculation (Main Form)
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

  // BMI Calculation (Edit Modal)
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
    setTimeout(() => {
      setEditingId(null);
      setEditFormData(initialFormState);
      setEditBmi(null);
      setEditBmiStatus('');
    }, 200); // slight delay for animation smoothness
  };

  const saveNewRecord = async (e) => {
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
        createdAt: new Date().toISOString(),
        createdBy: user.email // Keep track of who made the record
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

  const openDeleteModal = (record) => {
    setRecordToDelete(record);
    setDeleteConfirmText('');
    setIsDeleteModalOpen(true);
  };

  const executeDelete = async () => {
    if (!user || !recordToDelete) return;
    
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'health_records', recordToDelete.id));
      setIsDeleteModalOpen(false);
      setRecordToDelete(null);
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

  // --- Filtering and Pagination Logic ---
  const filteredRecords = records.filter(record => {
    const searchStr = searchTerm.toLowerCase();
    return (
      record.name?.toLowerCase().includes(searchStr) ||
      (record.mobile && record.mobile.includes(searchStr)) ||
      (record.itsNo && record.itsNo.toLowerCase().includes(searchStr)) ||
      (record.indexNo && record.indexNo.toString().includes(searchStr))
    );
  });

  const indexOfLastRecord = currentPage * recordsPerPage;
  const indexOfFirstRecord = indexOfLastRecord - recordsPerPage;
  const currentRecords = filteredRecords.slice(indexOfFirstRecord, indexOfLastRecord);
  const totalPages = Math.ceil(filteredRecords.length / recordsPerPage);

  // --- RENDER: Initial Loading Screen ---
  if (isAuthChecking) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white">
        <Loader2 size={48} className="animate-spin text-indigo-500 mb-4" />
        <h1 className="text-xl font-black italic tracking-widest">INITIALIZING SECURE VAULT...</h1>
      </div>
    );
  }

  // --- RENDER: Auth Screen (Login Only) ---
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl p-8 border-4 border-slate-900 shadow-[8px_8px_0px_0px_rgba(15,23,42,1)]">
          
          <div className="flex flex-col items-center text-center mb-8">
            <div className="bg-indigo-600 p-4 rounded-2xl text-white mb-4 shadow-lg border-2 border-indigo-900">
              <ShieldCheck size={40} />
            </div>
            <h1 className="text-3xl font-black italic tracking-tighter text-slate-900">
              HEALTH TRACKER PRO
            </h1>
            <p className="text-slate-500 font-bold uppercase text-xs tracking-widest mt-2">
              Authorized Personnel Only
            </p>
          </div>

          {authError && (
            <div className="bg-rose-50 border-2 border-rose-200 text-rose-700 p-3 rounded-xl mb-6 flex items-center gap-2 text-sm font-bold">
              <AlertCircle size={18} /> {authError}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                <input 
                  type="email" 
                  required 
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="drshujauddin@..." 
                  className="w-full p-4 pl-12 bg-slate-50 border-4 border-slate-100 rounded-2xl outline-none font-bold focus:border-indigo-500 transition-all" 
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                <input 
                  type="password" 
                  required 
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••" 
                  className="w-full p-4 pl-12 bg-slate-50 border-4 border-slate-100 rounded-2xl outline-none font-bold focus:border-indigo-500 transition-all" 
                />
              </div>
            </div>

            <button 
              type="submit" 
              disabled={isAuthProcessing}
              className="w-full mt-4 bg-indigo-600 hover:bg-indigo-700 text-white font-black py-4 rounded-2xl border-b-8 border-indigo-900 active:border-b-0 active:translate-y-2 transition-all flex items-center justify-center gap-3 text-lg shadow-xl disabled:opacity-50"
            >
              {isAuthProcessing ? <Loader2 className="animate-spin" /> : <Lock size={20} />}
              {isAuthProcessing ? 'AUTHENTICATING...' : 'SECURE LOGIN'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // --- RENDER: Main Dashboard ---
  return (
    <div className="min-h-screen bg-slate-50 p-4 font-sans text-slate-800 pb-20 print:bg-white print:p-0">
      
      {/* Header */}
      <header className="mb-6 print:hidden">
        <div className="bg-indigo-600 rounded-3xl p-6 shadow-[8px_8px_0px_0px_rgba(49,46,129,1)] border-4 border-indigo-950 text-white relative overflow-hidden">
          <div className="relative z-10 flex flex-col md:flex-row md:justify-between md:items-center gap-4">
            <div>
              <h1 className="text-3xl font-black italic tracking-tighter">HEALTH TRACKER PRO</h1>
              <div className="flex items-center gap-2 mt-1">
                <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></div>
                <p className="opacity-90 font-bold uppercase text-[10px] tracking-widest flex items-center gap-1">
                  <Cloud size={12} /> Vault Secured • Dr. Shujauddin
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button onClick={() => window.print()} className="bg-white/20 p-3 rounded-xl border border-white/30 hover:bg-white/30 transition-colors" title="Print Database">
                <Printer size={20} />
              </button>
              <button onClick={handleLogout} className="flex items-center gap-2 bg-rose-500 p-3 rounded-xl border border-rose-700 hover:bg-rose-600 transition-colors font-bold text-sm" title="Log Out">
                <LogOut size={20} />
                <span className="hidden sm:inline">LOGOUT</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Entry Form */}
      <section className="mb-10 print:hidden">
        <form onSubmit={saveNewRecord} className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border-4 border-slate-900 shadow-[6px_6px_0px_0px_rgba(15,23,42,1)] transition-colors">
            <div className="flex items-center justify-between mb-6 border-b-4 border-slate-50 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl text-white bg-blue-600">
                   <User size={24} />
                </div>
                <h2 className="font-black text-2xl uppercase tracking-tighter">
                  New Patient
                </h2>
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

            <div className="flex flex-col sm:flex-row gap-4 mt-6">
              <button 
                type="submit" 
                disabled={isSaving} 
                className="w-full text-white font-black py-4 rounded-2xl active:border-b-0 active:mt-1 transition-all flex items-center justify-center gap-3 text-xl shadow-xl disabled:opacity-50 border-b-8 bg-indigo-600 hover:bg-indigo-700 border-indigo-900"
              >
                {isSaving ? <Loader2 className="animate-spin" /> : <Save />}
                {isSaving ? 'SAVING...' : 'SAVE NEW RECORD'}
              </button>
            </div>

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
            {/* Displaying Current Page Records */}
            {currentRecords.map((record) => (
              <div key={record.id} className="bg-white border-4 border-slate-900 rounded-3xl overflow-hidden shadow-[6px_6px_0px_0px_rgba(15,23,42,1)] break-inside-avoid">
                <div className="bg-slate-900 p-4 flex justify-between items-center text-white">
                  <div className="flex gap-4 text-[10px] font-black uppercase tracking-widest overflow-x-auto whitespace-nowrap scrollbar-hide">
                    <span className="text-amber-400">#IDX-${record.indexNo}</span>
                    <span>{record.date}</span>
                    <span className="text-emerald-400">ITS: {record.itsNo || 'N/A'}</span>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => openEditModal(record)} 
                      className="p-2 bg-blue-500/20 text-black font-bold rounded-xl hover:bg-blue-500 hover:text-white transition-all print:hidden"
                      title="Edit Record"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button 
                      onClick={() => openDeleteModal(record)} 
                      className="p-2 bg-rose-500/20 text-rose-400 rounded-xl hover:bg-rose-500 hover:text-white transition-all print:hidden"
                      title="Delete Record"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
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
                    <p className="font-black text-2xl text-amber-900 leading-none">{record.bmi || '--'}</p>
                    <p className="text-[10px] font-black text-amber-500 uppercase mt-1 italic">{record.bmiStatus}</p>
                  </div>
                  <div className="bg-rose-50 p-3 rounded-2xl border-2 border-rose-100">
                    <p className="text-[10px] font-black text-rose-600 uppercase mb-1">BP (mmHg)</p>
                    <p className="font-black text-2xl text-rose-800 leading-none">{record.bpSystolic || '--'}/{record.bpDiastolic || '--'}</p>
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

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between bg-white p-4 rounded-3xl border-4 border-slate-900 shadow-[6px_6px_0px_0px_rgba(15,23,42,1)] mt-8 print:hidden">
                <button 
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-3 bg-slate-100 rounded-xl hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed font-black text-slate-700 uppercase tracking-wider flex items-center gap-2 transition-all active:scale-95"
                >
                  <ChevronLeft size={20} /> <span className="hidden sm:inline">Prev</span>
                </button>
                
                <div className="font-black text-slate-500 uppercase tracking-widest text-sm bg-slate-50 px-4 py-2 rounded-lg border-2 border-slate-200">
                  Page <span className="text-indigo-600">{currentPage}</span> of {totalPages}
                </div>
                
                <button 
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="px-4 py-3 bg-slate-100 rounded-xl hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed font-black text-slate-700 uppercase tracking-wider flex items-center gap-2 transition-all active:scale-95"
                >
                  <span className="hidden sm:inline">Next</span> <ChevronRight size={20} />
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* --- MODALS --- */}

      {/* Vercel-style Delete Confirmation Modal */}
      {isDeleteModalOpen && recordToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm print:hidden">
          <div className="bg-white rounded-3xl w-full max-w-lg p-6 md:p-8 border-4 border-rose-500 shadow-[12px_12px_0px_0px_rgba(225,29,72,1)] animate-in fade-in zoom-in duration-200">
            <div className="flex items-start gap-4 mb-6">
              <div className="bg-rose-100 p-3 rounded-2xl text-rose-600 shrink-0">
                <AlertTriangle size={32} />
              </div>
              <div>
                <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">Delete Record</h3>
                <p className="text-sm font-bold text-slate-500 mt-1">This action cannot be undone. This will permanently delete the patient record.</p>
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border-2 border-slate-200 mb-6">
              <p className="text-sm font-bold text-slate-600 mb-2">
                Please type <span className="text-slate-900 font-black px-1 bg-slate-200 rounded select-all">{recordToDelete.name}</span> to confirm.
              </p>
              <input 
                type="text" 
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="Type name here..."
                className="w-full p-4 bg-white border-2 border-slate-300 rounded-xl outline-none font-bold text-slate-900 focus:border-rose-500 transition-colors"
              />
            </div>

            <div className="flex gap-3">
              <button 
                onClick={() => setIsDeleteModalOpen(false)} 
                className="flex-1 bg-slate-200 text-slate-700 font-black py-4 rounded-xl hover:bg-slate-300 transition-colors"
              >
                CANCEL
              </button>
              <button 
                disabled={deleteConfirmText !== recordToDelete.name}
                onClick={executeDelete} 
                className="flex-1 bg-rose-600 text-white font-black py-4 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-rose-400 hover:bg-rose-700 transition-colors"
              >
                DELETE RECORD
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Edit Dialog Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm print:hidden">
          <div className="bg-white rounded-3xl w-full max-w-3xl max-h-[90vh] overflow-y-auto border-4 border-amber-400 shadow-[12px_12px_0px_0px_rgba(251,191,36,1)] animate-in fade-in zoom-in duration-200 relative">
            
            {/* Modal Header */}
            <div className="sticky top-0 bg-white/90 backdrop-blur-md border-b-4 border-slate-100 p-6 flex items-center justify-between z-10">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl text-white bg-amber-500">
                   <Edit2 size={24} />
                </div>
                <h2 className="font-black text-2xl uppercase tracking-tighter text-slate-900">
                  Edit Patient
                </h2>
              </div>
              <button onClick={closeEditModal} className="p-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-500 transition-colors">
                <X size={24} />
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={updateExistingRecord} className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Patient Full Name</label>
                  <input required name="name" value={editFormData.name} onChange={handleEditInputChange} className="w-full p-4 bg-slate-50 border-4 border-slate-100 rounded-2xl outline-none font-bold focus:border-amber-500 transition-all" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Age</label>
                    <input required type="number" name="age" value={editFormData.age} onChange={handleEditInputChange} className="w-full p-4 bg-slate-50 border-4 border-slate-100 rounded-2xl outline-none font-bold focus:border-amber-500" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Sex</label>
                    <select name="sex" value={editFormData.sex} onChange={handleEditInputChange} className="w-full p-4 bg-slate-50 border-4 border-slate-100 rounded-2xl outline-none font-bold appearance-none focus:border-amber-500">
                      <option>Male</option>
                      <option>Female</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">ITS No.</label>
                    <input name="itsNo" value={editFormData.itsNo} onChange={handleEditInputChange} className="w-full p-4 bg-blue-50 border-4 border-blue-100 rounded-2xl outline-none font-bold focus:border-amber-500" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Mobile No.</label>
                    <input required type="tel" name="mobile" value={editFormData.mobile} onChange={handleEditInputChange} className="w-full p-4 bg-emerald-50 border-4 border-emerald-100 rounded-2xl outline-none font-bold focus:border-amber-500" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                <div className="bg-amber-50 p-4 rounded-3xl border-4 border-amber-100">
                  <p className="font-black text-amber-900 text-xs mb-3 uppercase flex items-center gap-2">
                    <Ruler size={14} /> BMI Calculator
                  </p>
                  <div className="grid grid-cols-2 gap-3 mb-3">
                    <input type="number" name="weight" value={editFormData.weight} onChange={handleEditInputChange} placeholder="Weight (kg)" className="w-full p-3 bg-white border-2 border-amber-200 rounded-xl outline-none font-bold focus:border-amber-400" />
                    <input type="number" name="height" value={editFormData.height} onChange={handleEditInputChange} placeholder="Height (cm)" className="w-full p-3 bg-white border-2 border-amber-200 rounded-xl outline-none font-bold focus:border-amber-400" />
                  </div>
                  {editBmi && <div className="text-center p-2 bg-amber-500 text-white rounded-xl font-black text-sm uppercase italic">BMI: {editBmi} • {editBmiStatus}</div>}
                </div>

                <div className="space-y-3">
                  <div className="bg-rose-50 p-4 rounded-3xl border-4 border-rose-100">
                    <p className="font-black text-rose-900 text-xs mb-2 uppercase flex items-center gap-2"><Heart size={14} /> BP (Sys / Dia)</p>
                    <div className="flex gap-2">
                      <input type="number" name="bpSystolic" value={editFormData.bpSystolic} onChange={handleEditInputChange} placeholder="Sys" className="w-1/2 p-3 bg-white border-2 border-rose-200 rounded-xl outline-none font-bold text-center focus:border-amber-400" />
                      <input type="number" name="bpDiastolic" value={editFormData.bpDiastolic} onChange={handleEditInputChange} placeholder="Dia" className="w-1/2 p-3 bg-white border-2 border-rose-200 rounded-xl outline-none font-bold text-center focus:border-amber-400" />
                    </div>
                  </div>
                  <div className="bg-cyan-50 p-4 rounded-3xl border-4 border-cyan-100">
                    <p className="font-black text-cyan-900 text-xs mb-2 uppercase flex items-center gap-2">Random Blood Sugar</p>
                    <input type="number" name="bloodSugar" value={editFormData.bloodSugar} onChange={handleEditInputChange} placeholder="mg/dL" className="w-full p-3 bg-white border-2 border-cyan-200 rounded-xl outline-none font-bold text-center focus:border-amber-400" />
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
        Health Tracker Pro • Advanced Medical Data Management
      </footer>
    </div>
  );
};

export default App;