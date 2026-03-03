import React, { useState, useEffect, useRef } from 'react';
import { UserPlus, Search, Trash2, Camera, Loader2, ShieldCheck } from 'lucide-react';
import { getFaceDescriptor, loadModels } from '../services/faceService';
import { cn } from '../lib/utils';

export default function UserManagement() {
  const [users, setUsers] = useState<any[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState('All');
  
  // Form state
  const [name, setName] = useState('');
  const [role, setRole] = useState('Student');
  const [gender, setGender] = useState('Male');
  const [dept, setDept] = useState('');
  const [faceDescriptor, setFaceDescriptor] = useState<any>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    fetchUsers();
    loadModels();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users');
      const data = await res.json();
      setUsers(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const startCamera = async () => {
    setIsCapturing(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) {
      console.error(err);
      setIsCapturing(false);
    }
  };

  const captureFace = async () => {
    if (!videoRef.current) return;
    const detection = await getFaceDescriptor(videoRef.current);
    if (detection) {
      setFaceDescriptor(detection.descriptor);
      // Stop camera
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach(t => t.stop());
      setIsCapturing(false);
    } else {
      alert("No face detected. Try again.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!faceDescriptor) return alert("Please capture face biometrics first");

    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, role, gender, department: dept, faceDescriptor })
      });
      if (res.ok) {
        setIsAdding(false);
        setName('');
        setDept('');
        setFaceDescriptor(null);
        fetchUsers();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const filteredUsers = users.filter(u => {
    const matchesSearch = u.name.toLowerCase().includes(search.toLowerCase()) || 
                         u.department.toLowerCase().includes(search.toLowerCase());
    const matchesGender = genderFilter === 'All' || u.gender === genderFilter;
    return matchesSearch && matchesGender;
  });

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight mb-2 italic serif">User Directory</h2>
          <p className="text-zinc-400">Manage registered personnel and biometric profiles.</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl font-bold shadow-lg shadow-emerald-500/20 transition-all"
        >
          <UserPlus size={20} />
          Register New User
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" size={20} />
          <input 
            type="text" 
            placeholder="Search by name or department..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#121212] border border-zinc-800 rounded-2xl py-4 pl-12 pr-4 text-zinc-100 placeholder:text-zinc-600 outline-none focus:border-emerald-500/50 transition-colors"
          />
        </div>
        <div className="flex bg-[#121212] border border-zinc-800 rounded-2xl p-1">
          {['All', 'Male', 'Female'].map((g) => (
            <button
              key={g}
              onClick={() => setGenderFilter(g)}
              className={cn(
                "px-6 py-3 rounded-xl text-sm font-bold transition-all",
                genderFilter === g ? "bg-emerald-500 text-white shadow-lg" : "text-zinc-500 hover:text-zinc-300"
              )}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          [1,2,3].map(i => <div key={i} className="h-48 bg-zinc-900 rounded-3xl animate-pulse" />)
        ) : filteredUsers.length > 0 ? (
          filteredUsers.map(user => (
            <div key={user.id} className="bg-[#121212] border border-zinc-800 p-6 rounded-3xl group hover:border-emerald-500/30 transition-all">
              <div className="flex items-start justify-between mb-4">
                <div className="w-14 h-14 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-emerald-500 font-bold text-xl">
                  {user.name[0]}
                </div>
                <button className="p-2 text-zinc-600 hover:text-rose-500 transition-colors">
                  <Trash2 size={18} />
                </button>
              </div>
              <h4 className="text-lg font-bold mb-1">{user.name}</h4>
              <p className="text-sm text-zinc-500 mb-2">{user.gender} • {user.department}</p>
              <div className="flex items-center justify-between pt-4 border-t border-zinc-800/50">
                <span className="px-3 py-1 bg-zinc-900 rounded-full text-[10px] font-bold uppercase text-zinc-400">
                  {user.role}
                </span>
                <div className="flex items-center gap-1 text-[10px] text-emerald-500 font-bold uppercase">
                  <ShieldCheck size={12} />
                  Biometrics Active
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full py-20 text-center">
            <p className="text-zinc-500">No users found matching your search.</p>
          </div>
        )}
      </div>

      {/* Register Modal */}
      {isAdding && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setIsAdding(false)} />
          <div className="relative w-full max-w-2xl bg-[#121212] border border-zinc-800 rounded-[40px] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-8 border-b border-zinc-800 flex items-center justify-between">
              <h3 className="text-2xl font-bold">Register Biometrics</h3>
              <button onClick={() => setIsAdding(false)} className="p-2 hover:bg-zinc-800 rounded-xl transition-colors">
                <Trash2 size={20} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-500 uppercase ml-1">Full Name</label>
                <input 
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-4 outline-none focus:border-emerald-500/50"
                />
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase ml-1">Gender</label>
                  <select 
                    value={gender}
                    onChange={e => setGender(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-4 outline-none focus:border-emerald-500/50 text-zinc-100"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase ml-1">Department</label>
                  <input 
                    required
                    value={dept}
                    onChange={e => setDept(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-4 outline-none focus:border-emerald-500/50"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-500 uppercase ml-1">Biometric Enrollment</label>
                <div className="aspect-video bg-zinc-900 rounded-3xl border-2 border-dashed border-zinc-800 flex flex-col items-center justify-center relative overflow-hidden">
                  {isCapturing ? (
                    <>
                      <video ref={videoRef} autoPlay muted className="absolute inset-0 w-full h-full object-cover scale-x-[-1]" />
                      <button 
                        type="button"
                        onClick={captureFace}
                        className="absolute bottom-6 px-8 py-3 bg-emerald-500 text-white rounded-xl font-bold shadow-lg"
                      >
                        Capture Biometrics
                      </button>
                    </>
                  ) : faceDescriptor ? (
                    <div className="text-center space-y-4">
                      <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto text-emerald-500">
                        <ShieldCheck size={32} />
                      </div>
                      <p className="text-emerald-500 font-bold">Biometric Data Encoded</p>
                      <button type="button" onClick={startCamera} className="text-xs text-zinc-500 underline">Retake</button>
                    </div>
                  ) : (
                    <button 
                      type="button" 
                      onClick={startCamera}
                      className="flex flex-col items-center gap-3 text-zinc-500 hover:text-zinc-300 transition-colors"
                    >
                      <Camera size={40} />
                      <span className="font-medium">Start Camera Enrollment</span>
                    </button>
                  )}
                </div>
              </div>

              <button 
                type="submit"
                className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl font-bold shadow-lg shadow-emerald-500/20 transition-all"
              >
                Complete Registration
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
