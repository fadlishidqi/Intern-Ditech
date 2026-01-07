'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Loader2, CheckCircle, XCircle, ChevronDown, Clock, User, ShieldAlert, MapPin } from 'lucide-react';

type Intern = { id: number; name: string };

export default function Home() {
  const [interns, setInterns] = useState<Intern[]>([]);
  const [selectedIntern, setSelectedIntern] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  
  // State khusus untuk jam, menit, detik agar bisa dianimasikan terpisah
  const [time, setTime] = useState({ h: '--', m: '--', s: '--' });

  // 1. Real-time Clock dengan efek detik
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      // Format waktu WIB
      const wibString = now.toLocaleTimeString('en-US', { 
        timeZone: 'Asia/Jakarta', 
        hour12: false,
        hour: '2-digit', 
        minute: '2-digit', 
        second: '2-digit' 
      });
      
      const [h, m, s] = wibString.split(':');
      setTime({ h, m, s });
    };

    // Update setiap detik
    const timer = setInterval(updateTime, 1000);
    updateTime(); // Jalankan langsung saat load

    return () => clearInterval(timer);
  }, []);

  // 2. Fetch Data Intern
  useEffect(() => {
    const fetchInterns = async () => {
      const { data } = await supabase.from('interns').select('*');
      if (data) setInterns(data);
    };
    fetchInterns();
  }, []);

  // 3. Logika Absen
  const handleAbsen = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    const now = new Date();
    const wibHour = parseInt(now.toLocaleTimeString('en-US', { timeZone: 'Asia/Jakarta', hour: '2-digit', hour12: false }));
    
    // VALIDASI JAM (Ganti !== 9 jika ingin tes)
    if (wibHour !== 9) {
      setMessage({ type: 'error', text: `Absen ditutup! Sekarang jam ${wibHour}:00. Wajib absen jam 09:00 WIB.` });
      setLoading(false);
      return;
    }

    if (!selectedIntern) {
      setMessage({ type: 'error', text: 'Mohon pilih nama Anda dulu.' });
      setLoading(false);
      return;
    }

    try {
      // Cek IP
      const ipRes = await fetch('https://api.ipify.org?format=json');
      const ipData = await ipRes.json();
      const userIp = ipData.ip;

      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const { data: existingAttendance } = await supabase
        .from('attendance')
        .select('id')
        .eq('ip_address', userIp)
        .gte('created_at', todayStart.toISOString());

      if (existingAttendance && existingAttendance.length > 0) {
        setMessage({ 
          type: 'error', 
          text: 'Security Alert: Device/WiFi ini sudah digunakan absen hari ini!' 
        });
        setLoading(false);
        return;
      }

      const lastAbsenDate = localStorage.getItem('lastAbsenDate');
      const todayString = now.toDateString();

      if (lastAbsenDate === todayString) {
        setMessage({ type: 'error', text: 'Browser ini sudah mencatat absen hari ini.' });
        setLoading(false);
        return;
      }

      const { error } = await supabase.from('attendance').insert([
        { intern_id: parseInt(selectedIntern), ip_address: userIp }
      ]);

      if (error) throw error;

      localStorage.setItem('lastAbsenDate', todayString);
      setMessage({ type: 'success', text: 'Absensi Berhasil! Data tercatat.' });
      setSelectedIntern('');

    } catch (err) {
      console.error(err);
      setMessage({ type: 'error', text: 'Gagal verifikasi jaringan.' });
    }

    setLoading(false);
  };

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center p-4 overflow-hidden bg-slate-50">
      
      {/* Background Blobs */}
      <div className="absolute top-0 -left-4 w-72 h-72 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob"></div>
      <div className="absolute top-0 -right-4 w-72 h-72 bg-yellow-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000"></div>
      <div className="absolute -bottom-8 left-20 w-72 h-72 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000"></div>

      <div className="relative w-full max-w-md bg-white/60 backdrop-blur-xl border border-white/40 shadow-2xl rounded-3xl p-8 z-10">
        
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center p-3 bg-blue-600/10 rounded-2xl mb-4">
            <Clock className="w-8 h-8 text-blue-600" />
          </div>
          <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Daily Check-in Intern</h1>
          <p className="text-slate-500 mt-2 font-medium flex items-center justify-center gap-1">
            <MapPin size={14} /> Device and IP Tracking Active
          </p>
        </div>

        {/* --- JAM DIGITAL DENGAN ANIMASI --- */}
        <div className="bg-gradient-to-r from-blue-700 to-indigo-700 rounded-2xl p-6 text-center text-white mb-8 shadow-lg shadow-blue-500/30 ring-1 ring-white/20">
          <p className="text-blue-200 text-xs font-semibold tracking-widest uppercase mb-2">Waktu Server (WIB)</p>
          
          <div className="flex justify-center items-baseline gap-1 font-mono text-5xl font-bold tracking-tighter tabular-nums">
            {/* Jam */}
            <span>{time.h}</span>
            
            {/* Titik Dua Berkedip */}
            <span className="animate-pulse text-blue-300 relative -top-1">:</span>
            
            {/* Menit */}
            <span>{time.m}</span>
            
            {/* Titik Dua Berkedip */}
            <span className="animate-pulse text-blue-300 relative -top-1">:</span>
            
            {/* Detik (Warna Kuning & Sedikit Lebih Kecil) */}
            <span className="text-yellow-400 w-[1.5em] text-center bg-white/10 rounded-lg ml-1 px-1 shadow-inner">
              {time.s}
            </span>
          </div>
        </div>
        {/* ---------------------------------- */}

        <form onSubmit={handleAbsen} className="space-y-5">
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <User className="h-5 w-5 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
            </div>
            <select
              value={selectedIntern}
              onChange={(e) => setSelectedIntern(e.target.value)}
              className="appearance-none w-full pl-12 pr-4 py-4 bg-white/80 border border-slate-200 rounded-xl text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all cursor-pointer shadow-sm hover:border-blue-300"
              required
            >
              <option value="" disabled>Pilih Nama Kamu</option>
              {interns.map((person) => (
                <option key={person.id} value={person.id}>{person.name}</option>
              ))}
            </select>
            <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
              <ChevronDown className="h-5 w-5 text-slate-400" />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-4 rounded-xl transition-all transform active:scale-[0.98] shadow-xl hover:shadow-2xl disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="animate-spin" /> : 'Konfirmasi Kehadiran'}
          </button>
        </form>

        {message && (
          <div className={`mt-6 p-4 rounded-xl flex items-start gap-3 animate-in fade-in slide-in-from-bottom-2 ${
            message.type === 'success' 
              ? 'bg-emerald-50 border border-emerald-100 text-emerald-700' 
              : 'bg-rose-50 border border-rose-100 text-rose-700'
          }`}>
            {message.type === 'success' ? <CheckCircle className="shrink-0 w-5 h-5 mt-0.5" /> : <ShieldAlert className="shrink-0 w-5 h-5 mt-0.5" />}
            <div>
              <h4 className="font-bold text-sm">{message.type === 'success' ? 'Sukses!' : 'Gagal!'}</h4>
              <p className="text-sm opacity-90 leading-snug">{message.text}</p>
            </div>
          </div>
        )}
      </div>

      <p className="mt-8 text-slate-400 text-xs font-medium">Secure System v2.0 • One Device One Vote</p>
    </main>
  );
}