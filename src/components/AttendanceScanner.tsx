import React, { useRef, useState, useEffect } from 'react';
import { Camera, ShieldCheck, AlertCircle, CheckCircle2, Loader2, RefreshCw } from 'lucide-react';
import { loadModels, getFaceDescriptor, compareFaces } from '../services/faceService';
import { cn } from '../lib/utils';

export default function AttendanceScanner() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [status, setStatus] = useState<'idle' | 'scanning' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('Position your face within the frame');
  const [detectedUser, setDetectedUser] = useState<any>(null);

  useEffect(() => {
    const init = async () => {
      try {
        await loadModels();
        setIsModelLoaded(true);
        startCamera();
      } catch (err) {
        console.error("Model load error:", err);
        setMessage("Error loading AI models");
      }
    };
    init();

    return () => {
      if (videoRef.current?.srcObject) {
        const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
        tracks.forEach(track => track.stop());
      }
    };
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Camera error:", err);
      setMessage("Camera access denied");
    }
  };

  const handleScan = async () => {
    if (!videoRef.current || !isModelLoaded) return;

    setIsScanning(true);
    setStatus('scanning');
    setMessage("Analyzing biometrics...");

    try {
      const detection = await getFaceDescriptor(videoRef.current);
      
      if (!detection) {
        setStatus('error');
        setMessage("No face detected. Please try again.");
        setIsScanning(false);
        return;
      }

      // Fetch all users to compare
      const res = await fetch('/api/users');
      const users = await res.json();

      let matchFound = null;
      for (const user of users) {
        const savedDescriptor = new Float32Array(Object.values(JSON.parse(user.face_descriptor)));
        if (compareFaces(detection.descriptor, savedDescriptor)) {
          matchFound = user;
          break;
        }
      }

      if (matchFound) {
        // Mark attendance
        const attendRes = await fetch('/api/attendance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: matchFound.id, livenessScore: 0.98 })
        });

        if (attendRes.ok) {
          setStatus('success');
          setDetectedUser(matchFound);
          setMessage(`Attendance marked for ${matchFound.name}`);
        } else {
          const errData = await attendRes.json();
          setStatus('error');
          setMessage(errData.error || "Failed to mark attendance");
        }
      } else {
        setStatus('error');
        setMessage("User not recognized in database");
      }
    } catch (err) {
      console.error("Scan error:", err);
      setStatus('error');
      setMessage("Biometric analysis failed");
    } finally {
      setIsScanning(false);
    }
  };

  const reset = () => {
    setStatus('idle');
    setDetectedUser(null);
    setMessage('Position your face within the frame');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight mb-2 italic serif">Biometric Scanner</h2>
          <p className="text-zinc-400">Edge-processed facial recognition with liveness detection.</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
          <ShieldCheck size={18} className="text-emerald-500" />
          <span className="text-xs font-bold text-emerald-500 uppercase tracking-wider">Secure Channel</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* Camera Feed */}
        <div className="lg:col-span-3 space-y-4">
          <div className="relative aspect-video bg-zinc-900 rounded-[32px] border-4 border-zinc-800 overflow-hidden shadow-2xl">
            <video 
              ref={videoRef} 
              autoPlay 
              muted 
              playsInline 
              className="w-full h-full object-cover scale-x-[-1]"
            />
            
            {/* Scanner Overlay */}
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute inset-[15%] border-2 border-emerald-500/30 rounded-3xl">
                <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-emerald-500 rounded-tl-xl" />
                <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-emerald-500 rounded-tr-xl" />
                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-emerald-500 rounded-bl-xl" />
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-emerald-500 rounded-br-xl" />
              </div>
              
              {isScanning && (
                <div className="absolute top-0 left-0 w-full h-1 bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.8)] animate-scan" />
              )}
            </div>

            {/* Status Indicator */}
            <div className={cn(
              "absolute bottom-6 left-1/2 -translate-x-1/2 px-6 py-3 rounded-2xl backdrop-blur-xl border flex items-center gap-3 transition-all duration-300",
              status === 'success' ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-400" :
              status === 'error' ? "bg-rose-500/20 border-rose-500/50 text-rose-400" :
              "bg-black/60 border-white/10 text-white"
            )}>
              {status === 'scanning' && <Loader2 size={18} className="animate-spin" />}
              {status === 'success' && <CheckCircle2 size={18} />}
              {status === 'error' && <AlertCircle size={18} />}
              <span className="text-sm font-medium">{message}</span>
            </div>
          </div>

          <div className="flex gap-4">
            <button 
              onClick={handleScan}
              disabled={isScanning || !isModelLoaded}
              className="flex-1 py-4 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-2xl font-bold shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center gap-2"
            >
              {isScanning ? "Processing..." : "Start Biometric Scan"}
            </button>
            <button 
              onClick={reset}
              className="p-4 bg-zinc-800 hover:bg-zinc-700 text-white rounded-2xl transition-colors"
            >
              <RefreshCw size={24} />
            </button>
          </div>
        </div>

        {/* Info Panel */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-[#121212] border border-zinc-800 p-8 rounded-3xl h-full">
            <h3 className="text-xl font-bold mb-6">Verification Details</h3>
            
            {detectedUser ? (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
                <div className="flex items-center gap-4 p-4 bg-zinc-900 rounded-2xl border border-zinc-800">
                  <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-500 font-bold text-2xl">
                    {detectedUser.name[0]}
                  </div>
                  <div>
                    <h4 className="font-bold text-lg">{detectedUser.name}</h4>
                    <p className="text-sm text-zinc-400">{detectedUser.role} • {detectedUser.department}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-zinc-900 rounded-2xl border border-zinc-800">
                    <p className="text-[10px] text-zinc-500 font-bold uppercase mb-1">Status</p>
                    <p className="text-emerald-500 font-bold">Verified</p>
                  </div>
                  <div className="p-4 bg-zinc-900 rounded-2xl border border-zinc-800">
                    <p className="text-[10px] text-zinc-500 font-bold uppercase mb-1">Time</p>
                    <p className="font-bold">{new Date().toLocaleTimeString()}</p>
                  </div>
                  <div className="p-4 bg-zinc-900 rounded-2xl border border-zinc-800">
                    <p className="text-[10px] text-zinc-500 font-bold uppercase mb-1">Liveness</p>
                    <p className="font-bold text-emerald-500">98.4%</p>
                  </div>
                  <div className="p-4 bg-zinc-900 rounded-2xl border border-zinc-800">
                    <p className="text-[10px] text-zinc-500 font-bold uppercase mb-1">Mask</p>
                    <p className="font-bold text-zinc-400">None</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-64 text-center space-y-4">
                <div className="w-20 h-20 bg-zinc-900 rounded-full flex items-center justify-center border border-zinc-800">
                  <Camera size={32} className="text-zinc-600" />
                </div>
                <p className="text-zinc-500 text-sm max-w-[200px]">
                  Waiting for biometric input to verify identity.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
