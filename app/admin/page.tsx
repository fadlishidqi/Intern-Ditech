'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { format } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';
import { RefreshCw, Plus, Lock, LogIn, Trash2 } from 'lucide-react';

type Record = {
  id: number;
  created_at: string;
  ip_address: string | null;
  interns: { name: string };
};

type Intern = { id: number; name: string };

export default function AdminDashboard() {
  // State Auth
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pinInput, setPinInput] = useState('');
  
  // State Data
  const [records, setRecords] = useState<Record[]>([]);
  const [interns, setInterns] = useState<Intern[]>([]);
  const [loading, setLoading] = useState(false);
  
  // State Manual Add
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualInternId, setManualInternId] = useState('');

  // 1. Cek Login saat load (cek session storage agar tidak login ulang saat refresh)
  useEffect(() => {
    const isLogged = sessionStorage.getItem('admin_logged_in');
    if (isLogged === 'true') setIsAuthenticated(true);
    fetchInterns(); // Ambil daftar nama untuk dropdown manual
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === process.env.NEXT_PUBLIC_ADMIN_PIN) {
      setIsAuthenticated(true);
      sessionStorage.setItem('admin_logged_in', 'true');
      fetchData();
    } else {
      alert('PIN Salah!');
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem('admin_logged_in');
  };

  const fetchInterns = async () => {
    const { data } = await supabase.from('interns').select('*');
    if (data) setInterns(data);
  };

  const fetchData = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('attendance')
      .select(`id, created_at, ip_address, interns ( name )`)
      .order('created_at', { ascending: false });

    if (!error && data) setRecords(data as any);
    setLoading(false);
  };

  // Fungsi Admin Tambah Absen Manual (Bypass aturan)
  const handleManualAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInternId) return;

    const { error } = await supabase.from('attendance').insert([
      { intern_id: parseInt(manualInternId), ip_address: 'MANUAL_BY_ADMIN' }
    ]);

    if (error) {
      alert('Gagal menambah data');
    } else {
      alert('Berhasil menambah absen manual');
      setShowManualForm(false);
      setManualInternId('');
      fetchData();
    }
  };

  const formatWIB = (iso: string) => {
    return format(toZonedTime(new Date(iso), 'Asia/Jakarta'), 'dd MMM yyyy, HH:mm');
  };

  // --- TAMPILAN LOGIN ---
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
        <form onSubmit={handleLogin} className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-sm">
          <div className="flex justify-center mb-6">
            <div className="p-4 bg-slate-100 rounded-full">
              <Lock className="w-8 h-8 text-slate-700" />
            </div>
          </div>
          <h2 className="text-xl font-bold text-center mb-6 text-slate-800">Admin Access</h2>
          <input
            type="password"
            placeholder="Masukkan PIN Admin"
            className="w-full p-3 border border-slate-300 rounded-lg mb-4 text-center text-lg tracking-widest"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
          />
          <button type="submit" className="w-full bg-slate-900 text-white py-3 rounded-lg font-bold hover:bg-slate-800 transition">
            Masuk Dashboard
          </button>
        </form>
      </div>
    );
  }

  // --- TAMPILAN DASHBOARD ---
  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-12">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Admin Dashboard</h1>
            <p className="text-slate-500">Panel kontrol absensi intern.</p>
          </div>
          <div className="flex gap-3">
             <button 
              onClick={() => setShowManualForm(!showManualForm)} 
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition"
            >
              <Plus size={18} /> Tambah Manual
            </button>
            <button 
              onClick={handleLogout} 
              className="bg-white border border-slate-200 text-red-600 px-4 py-2 rounded-lg font-medium hover:bg-red-50 transition"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Form Manual Absen (Muncul jika tombol ditekan) */}
        {showManualForm && (
          <div className="bg-white p-6 rounded-xl shadow-lg border border-blue-100 mb-8 animate-in fade-in slide-in-from-top-4">
            <h3 className="font-bold text-lg mb-4 text-slate-800">Tambah Absen Manual</h3>
            <form onSubmit={handleManualAdd} className="flex gap-4">
              <select 
                value={manualInternId}
                onChange={(e) => setManualInternId(e.target.value)}
                className="flex-1 p-3 border rounded-lg"
                required
              >
                <option value="">-- Pilih Intern --</option>
                {interns.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
              </select>
              <button type="submit" className="bg-slate-900 text-white px-6 rounded-lg font-bold">Simpan</button>
            </form>
          </div>
        )}

        {/* Tabel Data */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-slate-100 border-b border-slate-200">
              <tr>
                <th className="p-4 font-semibold text-slate-600">Intern</th>
                <th className="p-4 font-semibold text-slate-600">Waktu Absen</th>
                <th className="p-4 font-semibold text-slate-600">IP Address</th>
                <th className="p-4 font-semibold text-slate-600">Keterangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {records.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50">
                  <td className="p-4 font-medium text-slate-900">{row.interns?.name}</td>
                  <td className="p-4 text-slate-500">{formatWIB(row.created_at)}</td>
                  <td className="p-4 font-mono text-xs text-slate-400">
                    {row.ip_address || '-'}
                  </td>
                  <td className="p-4">
                    {row.ip_address === 'MANUAL_BY_ADMIN' ? (
                      <span className="bg-yellow-100 text-yellow-700 px-2 py-1 rounded text-xs font-bold">Manual Admin</span>
                    ) : (
                      <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-bold">Hadir Sendiri</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}