import React, { useState, useCallback } from 'react';
import {
  Camera,
  CameraResultType,
  CameraSource
} from '@capacitor/camera';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import {
  MaterialSymbol
} from '../components/MaterialSymbol';
import {
  TabType,
  AnalysisResult,
  ScannerMeal
} from '../types';
import { AINutritionService } from '../services/aiNutritionService';

interface ScannerViewProps {
  onSelectTab: (tab: TabType) => void;
}

export const ScannerView: React.FC<ScannerViewProps> = ({ onSelectTab }) => {
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [showResults, setShowResults] = useState(false);

  // Capture photo using camera
  const capturePhoto = useCallback(async () => {
    try {
      const photo = await Camera.getPhoto({
        resultType: CameraResultType.Base64,
        source: CameraSource.Camera,
        quality: 90,
        allowEditing: true,
      });

      // Save the photo to filesystem
      await Filesystem.writeFile({
        path: `food_${Date.now()}.jpg`,
        data: photo.base64String ?? '',
        directory: Directory.Data,
        encoding: Encoding.UTF8
      });

      setCapturedPhoto(`data:image/jpeg;base64,${photo.base64String}`);
      setIsScannerOpen(false);

      // Start analysis
      await analyzeFood(photo.base64String ?? '');
    } catch (error) {
      console.error('Error capturing photo:', error);
      alert('Failed to capture photo. Please try again.');
    }
  }, []);

  // Pick photo from gallery
  const pickPhoto = useCallback(async () => {
    try {
      const photo = await Camera.getPhoto({
        resultType: CameraResultType.Base64,
        source: CameraSource.Photos,
        quality: 90,
      });

      setCapturedPhoto(`data:image/jpeg;base64,${photo.base64String}`);

      // Start analysis
      await analyzeFood(photo.base64String ?? '');
    } catch (error) {
      console.error('Error picking photo:', error);
      alert('Failed to pick photo. Please try again.');
    }
  }, []);

  // Analyze food using AI service
  const analyzeFood = useCallback(async (base64Image: string) => {
    setIsAnalyzing(true);
    try {
      const result = await AINutritionService.analyzeFoodImage(base64Image);
      setAnalysisResult(result);
      setShowResults(true);
    } catch (error) {
      console.error('Error analyzing food:', error);
      alert('Failed to analyze food. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  // Save the analyzed meal to nutrition log
  const saveMeal = useCallback(async () => {
    if (!analysisResult || !capturedPhoto) return;

    try {
      // Create a meal object from the analysis
      const newMeal: ScannerMeal = {
        id: Date.now().toString(),
        name: `AI Analyzed Meal`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        calories: analysisResult.nutritionTotals.calories,
        protein: analysisResult.nutritionTotals.protein,
        carbs: analysisResult.nutritionTotals.carbohydrates,
        fats: analysisResult.nutritionTotals.fat,
        category: 'lunch', // Default category, could be determined by time
        imageUrl: capturedPhoto,
        analysisResult
      };

      // In a real app, we would save this to a backend or state management
      alert(`Meal "${newMeal.name}" saved successfully! Your nutrition log has been updated.`);

      // Reset state and return to dashboard
      setCapturedPhoto(null);
      setAnalysisResult(null);
      setShowResults(false);
      onSelectTab('dashboard');
    } catch (error) {
      console.error('Error saving meal:', error);
      alert('Failed to save meal. Please try again.');
    }
  }, [analysisResult, capturedPhoto, onSelectTab]);

  // Retake photo
  const retakePhoto = useCallback(() => {
    setCapturedPhoto(null);
    setAnalysisResult(null);
    setShowResults(false);
    setIsScannerOpen(true);
  }, []);

  // Go back to dashboard without saving
  const goBack = useCallback(() => {
    setCapturedPhoto(null);
    setAnalysisResult(null);
    setShowResults(false);
    onSelectTab('dashboard');
  }, [onSelectTab]);

  return (
    <div className="space-y-6 pb-28 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex justify-between items-center p-4">
        <button
          onClick={goBack}
          className="neo-button-secondary text-xs font-bold px-3 py-1 rounded-xl flex items-center gap-1.5"
        >
          <MaterialSymbol icon="arrow_back" className="w-4 h-4" /> Back
        </button>
        <h2 className="text-xl font-black text-on-surface">AI Food Nutrition Scanner</h2>
        <div className="w-10 h-10 rounded-full neo-concave flex items-center justify-center text-primary">
          <MaterialSymbol icon="restaurant_menu" className="w-5 h-5" />
        </div>
      </div>

      {/* Scanner Interface */}
      {!isScannerOpen && !capturedPhoto && (
        <div className="text-center py-12">
          <div className="w-20 h-20 rounded-full neo-concave flex items-center justify-center text-primary mb-6 mx-auto">
            <MaterialSymbol icon="camera_alt" className="w-10 h-10" />
          </div>
          <h3 className="font-title-sm text-title-sm text-on-surface-variant text-sm font-semibold">Scan Your Meal</h3>
          <p className="text-xs text-on-surface-variant mt-2 max-w-sm mx-auto">
            Use your camera to capture a photo of your meal for instant AI nutrition analysis
          </p>
          <div className="flex flex-col sm:flex-row gap-3 mt-6 max-w-md mx-auto">
            <button
              onClick={capturePhoto}
              className="flex-1 neo-button-primary px-4 py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2"
            >
              <MaterialSymbol icon="camera" className="w-4 h-4" />
              Capture Photo
            </button>
            <button
              onClick={pickPhoto}
              className="flex-1 neo-button-secondary px-4 py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2"
            >
              <MaterialSymbol icon="image" className="w-4 h-4" />
              Gallery
            </button>
          </div>
        </div>
      )}

      {/* Camera Preview */}
      {isScannerOpen && !capturedPhoto && (
        <div className="relative">
          <div className="w-full h-96 neo-concave rounded-2xl overflow-hidden">
            <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-white">
              <div className="text-center">
                <MaterialSymbol icon="videocam" className="w-12 h-12 mb-3" />
                <p className="text-sm">Camera Preview</p>
                <p className="text-xs text-white/70">Point at your meal</p>
              </div>
            </div>
          </div>
          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-3">
            <button
              onClick={() => setIsScannerOpen(false)}
              className="neo-button-secondary px-4 py-2 rounded-xl font-bold text-xs"
            >
              Cancel
            </button>
            <button
              onClick={capturePhoto}
              className="neo-button-primary px-4 py-2 rounded-xl font-bold text-xs"
            >
              Capture
            </button>
          </div>
        </div>
      )}

      {/* Photo Preview */}
      {capturedPhoto && !isAnalyzing && !showResults && (
        <div className="space-y-4">
          <div className="relative w-full h-96 neo-concave rounded-2xl overflow-hidden">
            <img
              src={capturedPhoto}
              alt="Captured meal"
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-0 left-0 right-0 flex justify-between p-4 bg-gradient-to-t from-black/80 to-transparent">
              <button
                onClick={retakePhoto}
                className="neo-button-secondary px-4 py-2 rounded-lg font-bold text-xs"
              >
                Retake
              </button>
              <button
                onClick={() => analyzeFood(capturedPhoto.split(',')[1] || '')}
                className="neo-button-primary px-4 py-2 rounded-lg font-bold text-xs"
              >
                Analyze
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Analysis Loading */}
      {isAnalyzing && (
        <div className="text-center py-12">
          <div className="w-16 h-16 rounded-full neo-concave flex items-center justify-center text-primary mb-4 mx-auto animate-spin">
            <MaterialSymbol icon="psychology" className="w-8 h-8" />
          </div>
          <p className="font-body-base text-body-base text-on-surface-variant font-bold">
            Analyzing your meal using AI...
          </p>
        </div>
      )}

      {/* Results Display */}
      {showResults && analysisResult && (
        <div className="space-y-4">
          {/* Results Header */}
          <div className="flex justify-between items-start">
            <div>
              <h3 className="font-title-sm text-title-sm text-on-surface-variant text-sm font-semibold">Analysis Complete</h3>
              <p className="text-xs text-on-surface-variant mt-1">
                Detected {analysisResult.foodItems.length} food items
              </p>
            </div>
            <button
              onClick={retakePhoto}
              className="neo-button-secondary px-3 py-1 rounded-lg font-bold text-xs"
            >
              Retake
            </button>
          </div>

          {/* Food Items List */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Detected Foods</h4>
            {analysisResult.foodItems.map((food, index) => (
              <div key={index} className="neo-convex rounded-xl p-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full neo-concave flex items-center justify-center text-primary shrink-0">
                    <MaterialSymbol icon="restaurant" className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-body-bold text-body-bold text-on-surface text-sm font-bold">{food.name}</p>
                    <p className="text-xs text-on-surface-variant">
                      {food.servingSize} • {food.weightGrams}g • {food.confidence}% confidence
                    </p>
                    {food.cookingMethod && (
                      <p className="text-xs text-on-surface-variant italic">{food.cookingMethod}</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Nutrition Summary Cards */}
          <div className="grid grid-cols-2 gap-3">
            {/* Primary Macros */}
            <div className="neo-convex rounded-xl p-4 space-y-3">
              <h4 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Macronutrients</h4>
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span>Calories</span>
                  <span className="text-primary font-bold">{analysisResult.nutritionTotals.calories} kcal</span>
                </div>
                <div className="flex justify-between text-xs font-semibold">
                  <span>Protein</span>
                  <span className="text-secondary font-bold">{analysisResult.nutritionTotals.protein}g</span>
                </div>
                <div className="flex justify-between text-xs font-semibold">
                  <span>Carbs</span>
                  <span className="text-on-surface font-bold">{analysisResult.nutritionTotals.carbohydrates}g</span>
                </div>
                <div className="flex justify-between text-xs font-semibold">
                  <span>Fat</span>
                  <span className="text-on-surface font-bold">{analysisResult.nutritionTotals.fat}g</span>
                </div>
              </div>
            </div>

            {/* Key Micronutrients */}
            <div className="neo-convex rounded-xl p-4 space-y-3">
              <h4 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Key Nutrients</h4>
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span>Fiber</span>
                  <span className="text-on-surface font-bold">{analysisResult.nutritionTotals.fiber}g</span>
                </div>
                <div className="flex justify-between text-xs font-semibold">
                  <span>Sugar</span>
                  <span className="text-on-surface font-bold">{analysisResult.nutritionTotals.sugar}g</span>
                </div>
                <div className="flex justify-between text-xs font-semibold">
                  <span>Sodium</span>
                  <span className="text-on-surface font-bold">{analysisResult.nutritionTotals.sodium}mg</span>
                </div>
                <div className="flex justify-between text-xs font-semibold">
                  <span>Protein Cal %</span>
                  <span className="text-secondary font-bold">
                    {analysisResult.nutritionTotals.calories > 0
                      ? Math.round((analysisResult.nutritionTotals.protein * 4 / analysisResult.nutritionTotals.calories) * 100)
                      : 0}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Health Score */}
          <div className="neo-convex rounded-xl p-4 text-center">
            <h4 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">Health Score</h4>
            <div className="relative w-24 h-24 mx-auto neo-concave rounded-full flex items-center justify-center">
              <svg className="w-full h-full" viewBox="0 0 100 100">
                <circle className="text-surface-variant stroke-current" cx="50" cy="50" fill="transparent" r="40" strokeWidth="8"></circle>
                <circle
                  className={`
                    ${analysisResult.healthScore >= 80 ? 'text-secondary' :
                      analysisResult.healthScore >= 60 ? 'text-amber-500' : 'text-error'}
                    stroke-current progress-ring__circle
                  `}
                  cx="50" cy="50" fill="transparent" r="40"
                  strokeDasharray="251.2"
                  strokeDashoffset={251.2 - (251.2 * analysisResult.healthScore / 100)}
                  strokeLinecap="round"
                  strokeWidth="8"
                ></circle>
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-2xl text-on-surface font-black">
                  {analysisResult.healthScore}
                </span>
                <span className="text-[10px] text-on-surface-variant font-bold">/100</span>
              </div>
            </div>
            <p className="font-label-caps text-primary mt-2 text-xs font-bold tracking-wider">
              {analysisResult.healthScore >= 80 ? 'EXCELLENT' :
                analysisResult.healthScore >= 60 ? 'GOOD' :
                analysisResult.healthScore >= 40 ? 'FAIR' : 'NEEDS IMPROVEMENT'}
            </p>
          </div>

          {/* AI Health Analysis */}
          <div className="neo-convex rounded-xl p-4 space-y-1">
            <h4 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">AI Health Analysis</h4>
            <p className="text-xs text-on-surface leading-relaxed">
              {analysisResult.aiHealthAnalysis}
            </p>
          </div>

          {/* Fitness Recommendations */}
          <div className="neo-convex rounded-xl p-4 space-y-2">
            <h4 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Fitness Recommendations</h4>
            <div className="flex flex-wrap gap-2">
              {analysisResult.fitnessRecommendations.map((rec, index) => (
                <span key={index} className="neo-button-secondary px-3 py-1 rounded-full text-xs font-bold text-secondary">
                  {rec}
                </span>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 mt-6">
            <button
              onClick={goBack}
              className="flex-1 neo-button-secondary px-4 py-3 rounded-xl font-bold text-xs cursor-pointer"
            >
              Discard
            </button>
            <button
              onClick={saveMeal}
              className="flex-1 neo-button-primary px-4 py-3 rounded-xl font-bold text-xs cursor-pointer"
            >
              Save Meal
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ScannerView;
