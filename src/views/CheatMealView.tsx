import React, { useState, useEffect, useRef } from 'react'; 
import { 
  Pizza, 
  Flame, 
  Plus, 
  Camera, 
  RotateCw, 
  Upload, 
  X, 
  Sparkles, 
  CheckCircle2, 
  Trash2,
  Image as ImageIcon,
  XCircle,
  TrendingUp
} from 'lucide-react';
import { TabType, CheatMealRecord, CheatMealApprovalResult } from '../types';
import { apiService } from '../services/apiService';

interface CheatMealViewProps {
  onSelectTab: (tab: TabType) => void;
  onMealLogged?: () => void;
}

export const CheatMealView: React.FC<CheatMealViewProps> = ({ onSelectTab, onMealLogged }) => {
  const [cheatMeals, setCheatMeals] = useState<CheatMealRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [approvalImpact, setApprovalImpact] = useState<CheatMealApprovalResult['nutritionImpact'] | null>(null);

  // Modal & Mode State
  const [showLogModal, setShowLogModal] = useState(false);
  const [logMethod, setLogMethod] = useState<'camera' | 'manual'>('camera');

  // Manual input state
  const [nameInput, setNameInput] = useState('');
  const [caloriesInput, setCaloriesInput] = useState('800');

  // Camera & Image state
  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [analyzingPhoto, setAnalyzingPhoto] = useState(false);
  const [detectedFood, setDetectedFood] = useState<{
    name: string;
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
    guiltScore: number; // 0-100
  } | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    loadCheatMeals();
  }, []);

  const loadCheatMeals = async () => {
    setLoading(true);
    try {
      const data = await apiService.fetchCheatMeals();
      setCheatMeals(data);
    } catch (err) {
      console.error('Failed to load cheat meals', err);
    } finally {
      setLoading(false);
    }
  };

  // Start Camera Stream
  const startCamera = async () => {
    setCameraActive(true);
    setCapturedImage(null);
    setDetectedFood(null);

    try {
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(track => track.stop());
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });

      mediaStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err) {
      console.warn('Camera access error, falling back to upload mode:', err);
      setCameraActive(false);
      // Fallback demo image if hardware camera ungranted
      handleUseSamplePhoto();
    }
  };

  // Stop Camera Stream
  const stopCamera = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    setCameraActive(false);
  };

  // Capture Snapshot from Video
  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      setCapturedImage(dataUrl);
      stopCamera();
      analyzeCapturedFoodImage(dataUrl);
    }
  };

  // Switch Front/Back Camera
  const toggleCameraFacing = () => {
    const nextMode = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(nextMode);
    if (cameraActive) {
      startCamera();
    }
  };

  // File Upload Handler
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        setCapturedImage(dataUrl);
        stopCamera();
        analyzeCapturedFoodImage(dataUrl);
      };
      reader.readAsDataURL(file);
    }
  };

  // Demo Sample Photo
  const handleUseSamplePhoto = () => {
    const sampleImg = 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=500';
    setCapturedImage(sampleImg);
    stopCamera();
    analyzeCapturedFoodImage(sampleImg);
  };

  // Simulated AI Food Detection
  const analyzeCapturedFoodImage = (_imageUrl: string) => {
    setAnalyzingPhoto(true);
    setTimeout(() => {
      const foods = [
        { name: 'Gourmet Double Cheeseburger & Fries', calories: 920, protein: 42, carbs: 85, fats: 48, guiltScore: 78 },
        { name: 'Pepperoni Deep Dish Pizza (3 Slices)', calories: 850, protein: 34, carbs: 92, fats: 38, guiltScore: 72 },
        { name: 'Loaded Quesadilla & Nacho Platter', calories: 1050, protein: 38, carbs: 110, fats: 52, guiltScore: 88 },
        { name: 'Glazed Donut Stack & Milkshake', calories: 780, protein: 12, carbs: 115, fats: 32, guiltScore: 84 },
      ];
      const randomFood = foods[Math.floor(Math.random() * foods.length)];
      setDetectedFood(randomFood);
      setNameInput(randomFood.name);
      setCaloriesInput(randomFood.calories.toString());
      setAnalyzingPhoto(false);
    }, 1200);
  };

  const handleLogCheatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;

    const cals = parseInt(caloriesInput) || 600;

    const newRecord = await apiService.logCheatMeal({
      name: nameInput,
      calories: cals,
      protein: detectedFood?.protein,
      carbs: detectedFood?.carbs,
      fats: detectedFood?.fats,
      photoUrl: capturedImage || undefined,
      source: logMethod === 'camera' ? 'camera' : 'manual'
    });

    setCheatMeals([newRecord, ...cheatMeals]);
    setNameInput('');
    setCapturedImage(null);
    setDetectedFood(null);
    stopCamera();
    setShowLogModal(false);
  };

  // Approve cheat meal as eaten - triggers protein/calorie recalculation on backend
  const handleApproveMeal = async (mealId: string) => {
    setProcessingId(mealId);
    try {
      const result = await apiService.approveCheatMeal(mealId);
      setCheatMeals((prev) =>
        prev.map((m) =>
          m.id === mealId
            ? { ...m, approvalStatus: 'self_approved', approvedAt: new Date().toISOString() }
            : m
        )
      );
      setApprovalImpact(result.nutritionImpact);
      // Refresh app-level daily summary so protein totals update everywhere
      onMealLogged?.();
      setTimeout(() => setApprovalImpact(null), 6000);
    } catch (err: any) {
      console.error('Failed to approve cheat meal:', err);
      alert(err.message || 'Could not approve cheat meal');
    } finally {
      setProcessingId(null);
    }
  };

  // Mark cheat meal as skipped - removes it from all totals
  const handleRejectMeal = async (mealId: string) => {
    setProcessingId(mealId);
    try {
      await apiService.rejectCheatMeal(mealId, 'Marked as not eaten');
      setCheatMeals((prev) =>
        prev.map((m) =>
          m.id === mealId ? { ...m, approvalStatus: 'rejected', approvedAt: null } : m
        )
      );
      onMealLogged?.();
    } catch (err: any) {
      console.error('Failed to reject cheat meal:', err);
      alert(err.message || 'Could not update cheat meal');
    } finally {
      setProcessingId(null);
    }
  };

  // Only eaten (approved) meals count against the weekly budget
  const eatenMeals = cheatMeals.filter(
    (m) => m.approvalStatus === 'approved' || m.approvalStatus === 'self_approved'
  );
  const pendingMeals = cheatMeals.filter((m) => !m.approvalStatus || m.approvalStatus === 'pending');
  const totalCheatCalories = eatenMeals.reduce((a, b) => a + b.calories, 0);
  const weeklyBudget = 1500;
  const remainingBudget = weeklyBudget - totalCheatCalories;

  return (
    <div className="space-y-6 pb-28 animate-in fade-in duration-300">
      {/* Title Header */}
      <div className="flex justify-between items-end">
        <div>
          <span className="text-xs font-bold text-rose-500 uppercase tracking-wider">Cheat Meal Balance & AI Food Scanner</span>
          <h2 className="text-2xl md:text-3xl font-black text-on-surface">Cheat Meal Dashboard</h2>
        </div>
        <button
          onClick={() => {
            setShowLogModal(true);
            setLogMethod('camera');
            startCamera();
          }}
          className="neo-button-primary text-xs font-bold px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-lg"
        >
          <Camera className="w-4 h-4 text-rose-500" />
          <span>Food Camera Log</span>
        </button>
      </div>

      {/* Weekly Budget Gauge Card */}
      <section className="neo-convex rounded-3xl p-6 space-y-4">
        <div className="flex justify-between items-start">
          <div>
            <span className="text-xs font-bold text-on-surface-variant uppercase">Weekly Treat Calorie Budget</span>
            <h3 className="text-3xl font-black text-on-surface">
              {remainingBudget} <span className="text-sm font-semibold text-on-surface-variant">/ {weeklyBudget} kcal remaining</span>
            </h3>
          </div>
          <div className="w-12 h-12 rounded-full neo-concave flex items-center justify-center text-rose-500 shadow-inner">
            <Pizza className="w-6 h-6" />
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1.5">
          <div className="h-4 neo-concave rounded-full overflow-hidden p-0.5">
            <div 
              className={`h-full rounded-full transition-all duration-500 ${
                remainingBudget < 300 ? 'bg-rose-500' : 'bg-primary'
              }`}
              style={{ width: `${Math.min(100, (totalCheatCalories / weeklyBudget) * 100)}%` }}
            ></div>
          </div>
          <div className="flex justify-between text-[11px] font-extrabold text-on-surface-variant">
            <span>Used: {totalCheatCalories} kcal</span>
            <span>{Math.round((totalCheatCalories / weeklyBudget) * 100)}% Consumed</span>
          </div>
        </div>
      </section>

      {/* Protein Recalculation Impact Banner (shown after approving) */}
      {approvalImpact && (
        <section className="neo-convex rounded-2xl p-5 border-l-4 border-emerald-500 flex items-center gap-4 animate-in slide-in-from-top-4 fade-in duration-300">
          <div className="w-10 h-10 rounded-full neo-concave flex items-center justify-center text-emerald-500 shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <h4 className="text-sm font-bold text-on-surface flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Cheat Meal Counted - Totals Updated!
            </h4>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Added to today's nutrition: <strong className="text-primary">+{approvalImpact.proteinAdded}g protein</strong>
              {' '}• +{approvalImpact.caloriesAdded} kcal • C: {approvalImpact.carbsAdded}g • F: {approvalImpact.fatAdded}g
            </p>
          </div>
        </section>
      )}

      {/* Burn Offset Recommender Card */}
      <section className="neo-convex rounded-2xl p-5 border-l-4 border-amber-500 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full neo-concave flex items-center justify-center text-amber-500 shrink-0">
            <Flame className="w-5 h-5 fill-amber-500" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-on-surface">AI Burn Offset Workout</h4>
            <p className="text-xs text-on-surface-variant">
              Complete a 45-min AI HIIT circuit to offset your logged cheat meals and stay in metabolic balance.
            </p>
          </div>
        </div>
        <button
          onClick={() => onSelectTab('workout')}
          className="neo-button-secondary text-xs font-bold text-primary px-4 py-2.5 rounded-xl whitespace-nowrap active:scale-95"
        >
          Start Burn Circuit
        </button>
      </section>

      {/* Logged Treat List */}
      <section className="space-y-3">
        <div className="flex justify-between items-center px-1">
          <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider">Recent Food Camera & Treat Logs</h3>
          <span className="text-xs font-bold text-rose-500">
            {cheatMeals.length} Recorded{pendingMeals.length > 0 ? ` • ${pendingMeals.length} Pending` : ''}
          </span>
        </div>

        {loading ? (
          <div className="py-6 text-center text-xs text-on-surface-variant font-bold">Loading treat history...</div>
        ) : cheatMeals.length === 0 ? (
          <div className="py-8 text-center text-xs text-on-surface-variant font-bold neo-concave rounded-2xl p-4">
            No cheat meals logged yet this week. Keep up the clean streak!
          </div>
        ) : (
          cheatMeals.map((item) => {
            const isEaten = item.approvalStatus === 'approved' || item.approvalStatus === 'self_approved';
            const isRejected = item.approvalStatus === 'rejected';
            const isPending = !item.approvalStatus || item.approvalStatus === 'pending';

            return (
            <div
              key={item.id}
              className={`neo-convex rounded-2xl p-4 space-y-3 ${isRejected ? 'opacity-60' : ''}`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {item.photoUrl ? (
                    <img
                      src={item.photoUrl}
                      alt={item.name}
                      className={`w-12 h-12 object-cover rounded-xl border border-white/20 shrink-0 ${isRejected ? 'grayscale' : ''}`}
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl neo-concave flex items-center justify-center text-rose-500 shrink-0">
                      <Pizza className="w-6 h-6" />
                    </div>
                  )}

                  <div>
                    <h4 className="text-sm font-bold text-on-surface flex items-center gap-1.5 flex-wrap">
                      {item.name}
                      {item.source === 'camera' && (
                        <span className="bg-rose-100 text-rose-700 text-[9px] font-extrabold px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                          <Camera className="w-2.5 h-2.5" /> Camera Log
                        </span>
                      )}
                      {isEaten && (
                        <span className="bg-emerald-100 text-emerald-700 text-[9px] font-extrabold px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                          <CheckCircle2 className="w-2.5 h-2.5" /> Eaten - In Today's Totals
                        </span>
                      )}
                      {isPending && (
                        <span className="bg-amber-100 text-amber-700 text-[9px] font-extrabold px-1.5 py-0.5 rounded-full">
                          Pending Confirmation
                        </span>
                      )}
                      {isRejected && (
                        <span className="bg-gray-200 text-gray-600 text-[9px] font-extrabold px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                          <XCircle className="w-2.5 h-2.5" /> Skipped
                        </span>
                      )}
                    </h4>
                    <p className="text-xs text-on-surface-variant">
                      {item.date} • Recommended Offset: {item.burnTimeNeeded}
                    </p>
                    {(item.protein || item.carbs) && (
                      <div className="flex gap-2 text-[10px] text-on-surface-variant pt-0.5 font-medium">
                        <span>P: {item.protein || 0}g</span>
                        <span>C: {item.carbs || 0}g</span>
                        <span>F: {item.fats || 0}g</span>
                      </div>
                    )}
                  </div>
                </div>

                <span className={`text-sm font-black shrink-0 ${isRejected ? 'text-on-surface-variant line-through' : 'text-rose-500'}`}>
                  +{item.calories} kcal
                </span>
              </div>

              {/* Approve / Skip Actions */}
              {isPending && (
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => handleApproveMeal(item.id)}
                    disabled={processingId === item.id}
                    className="flex-1 bg-emerald-500 text-white text-[11px] font-extrabold py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-transform disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {processingId === item.id ? 'Updating...' : 'I Ate It (Count in Totals)'}
                  </button>
                  <button
                    onClick={() => handleRejectMeal(item.id)}
                    disabled={processingId === item.id}
                    className="flex-1 neo-button-secondary text-[11px] font-extrabold py-2.5 rounded-xl flex items-center justify-center gap-1.5 text-on-surface active:scale-95 disabled:opacity-50"
                  >
                    <XCircle className="w-3.5 h-3.5 text-gray-500" />
                    Didn't Eat It
                  </button>
                </div>
              )}

              {/* Undo skip option for rejected meals */}
              {isRejected && (
                <button
                  onClick={() => handleApproveMeal(item.id)}
                  disabled={processingId === item.id}
                  className="w-full neo-button-secondary text-[10px] font-extrabold py-2 rounded-xl text-primary disabled:opacity-50"
                >
                  Actually, I did eat it (count it)
                </button>
              )}
            </div>
            );
          })
        )}
      </section>

      {/* Hidden Canvas for Photo Snapshot */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Log Modal with Camera Support */}
      {showLogModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="neo-convex rounded-3xl p-6 max-w-md w-full space-y-4 animate-in zoom-in-95 duration-200 relative">
            <button
              onClick={() => {
                stopCamera();
                setShowLogModal(false);
              }}
              className="absolute top-4 right-4 w-9 h-9 rounded-full neo-button-secondary flex items-center justify-center text-on-surface"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-black text-on-surface flex items-center gap-2">
              <Camera className="w-5 h-5 text-rose-500" /> Log Food / Cheat Meal
            </h3>

            {/* Toggle Log Method */}
            <div className="flex gap-2 neo-concave p-1 rounded-2xl">
              <button
                type="button"
                onClick={() => {
                  setLogMethod('camera');
                  startCamera();
                }}
                className={`flex-1 py-2 text-xs font-extrabold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                  logMethod === 'camera' ? 'bg-rose-500 text-white shadow-md' : 'text-on-surface-variant'
                }`}
              >
                <Camera className="w-3.5 h-3.5" /> Food Camera
              </button>
              <button
                type="button"
                onClick={() => {
                  setLogMethod('manual');
                  stopCamera();
                }}
                className={`flex-1 py-2 text-xs font-extrabold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                  logMethod === 'manual' ? 'bg-rose-500 text-white shadow-md' : 'text-on-surface-variant'
                }`}
              >
                <Plus className="w-3.5 h-3.5" /> Manual Entry
              </button>
            </div>

            {/* Camera Capture View */}
            {logMethod === 'camera' && (
              <div className="space-y-3">
                <div className="relative w-full h-56 rounded-2xl overflow-hidden neo-concave bg-black flex items-center justify-center">
                  {capturedImage ? (
                    <img src={capturedImage} alt="Captured food" className="w-full h-full object-cover" />
                  ) : (
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                  )}

                  {/* Camera overlay indicators */}
                  {cameraActive && !capturedImage && (
                    <div className="absolute inset-0 border-2 border-dashed border-white/50 rounded-2xl pointer-events-none flex items-center justify-center">
                      <span className="bg-black/60 text-white text-[10px] font-bold px-3 py-1 rounded-full backdrop-blur-sm">
                        Position Food in Frame
                      </span>
                    </div>
                  )}

                  {/* Analyzing Overlay */}
                  {analyzingPhoto && (
                    <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex flex-col items-center justify-center text-white text-xs font-bold gap-2">
                      <Sparkles className="w-8 h-8 text-amber-400 animate-spin" />
                      <span>AI Analyzing Food & Macros...</span>
                    </div>
                  )}
                </div>

                {/* Camera Control Buttons */}
                <div className="flex gap-2 justify-between items-center">
                  {capturedImage ? (
                    <button
                      type="button"
                      onClick={startCamera}
                      className="neo-button-secondary text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1 text-on-surface"
                    >
                      <RotateCw className="w-3.5 h-3.5" /> Retake Photo
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={toggleCameraFacing}
                        className="neo-button-secondary p-2.5 rounded-xl text-on-surface"
                        title="Flip Camera"
                      >
                        <RotateCw className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={capturePhoto}
                        className="flex-1 bg-rose-500 text-white font-extrabold text-xs py-2.5 rounded-xl flex items-center justify-center gap-2 shadow-lg active:scale-95"
                      >
                        <Camera className="w-4 h-4" /> Snap Food Photo
                      </button>
                    </>
                  )}

                  <label className="neo-button-secondary text-xs font-bold px-3 py-2 rounded-xl cursor-pointer flex items-center gap-1 text-on-surface">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload</span>
                    <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                  </label>

                  <button
                    type="button"
                    onClick={handleUseSamplePhoto}
                    className="neo-button-secondary p-2 rounded-xl text-[10px] font-bold text-on-surface"
                    title="Use Sample Image"
                  >
                    Demo
                  </button>
                </div>

                {/* AI Detected Results Card */}
                {detectedFood && (
                  <div className="neo-convex rounded-2xl p-3.5 border-l-4 border-emerald-500 space-y-2 animate-in fade-in">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] font-extrabold text-emerald-600 uppercase tracking-wider flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-emerald-500" /> AI Food Detected
                        </span>
                        <h4 className="text-xs font-black text-on-surface">{detectedFood.name}</h4>
                      </div>
                      <span className="bg-rose-100 text-rose-800 text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                        ~{detectedFood.calories} kcal
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center text-[10px] font-bold text-on-surface-variant pt-1">
                      <div className="neo-concave p-1.5 rounded-lg">P: {detectedFood.protein}g</div>
                      <div className="neo-concave p-1.5 rounded-lg">C: {detectedFood.carbs}g</div>
                      <div className="neo-concave p-1.5 rounded-lg">F: {detectedFood.fats}g</div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Food Log Form */}
            <form onSubmit={handleLogCheatSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">Meal / Treat Description</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Pepperoni Pizza (3 Slices)"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full neo-concave p-3 rounded-xl text-xs text-on-surface bg-background border-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">Estimated Calories (kcal)</label>
                <input
                  type="number"
                  required
                  value={caloriesInput}
                  onChange={(e) => setCaloriesInput(e.target.value)}
                  className="w-full neo-concave p-3 rounded-xl text-xs text-on-surface bg-background border-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setShowLogModal(false);
                  }}
                  className="w-1/2 neo-button-secondary py-3 rounded-xl font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-1/2 bg-rose-500 text-white font-bold text-xs py-3 rounded-xl shadow-lg active:scale-95 transition-transform flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" /> Save Food Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CheatMealView;
