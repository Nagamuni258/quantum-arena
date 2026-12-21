export type TabType = 
  | 'login'
  | 'onboarding'
  | 'dashboard'
  | 'workout'
  | 'ai-feedback'
  | 'set-complete'
  | 'nutrition'
  | 'step-tracker'
  | 'recipes'
  | 'store'
  | 'supplement-advice'
  | 'checkout'
  | 'achievements'
  | 'cheat-meal'
  | 'scanner';

export interface Exercise {
  id: string;
  name: string;
  sets: number;
  targetReps: string;
  restSeconds: number;
  completedSets: number;
  hasAiForm: boolean;
  isCompleted?: boolean;
}

export interface Meal {
  id: string;
  name: string;
  time: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  category: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  image?: string;
}

export interface Recipe {
  id: string;
  title: string;
  calories: number;
  protein: number;
  carbs: number;
  prepTime: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  category: 'High Protein' | 'Keto' | 'Low Carb' | 'Pre-Workout';
  image: string;
  ingredients: string[];
  instructions: string[];
}

export interface Supplement {
  id: string;
  name: string;
  dosage: string;
  time: string;
  timeSlot?: 'morning' | 'afternoon' | 'evening' | 'pre_workout' | 'post_workout' | 'bedtime';
  category: string;
  price: number;
  taken: boolean;
  rating: number;
  image: string;
  description: string;
  stockCount?: number;
  stockWarningThreshold?: number;
  frequency?: string;
  reminderTime?: string;
}

export interface Coupon {
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  minPurchase: number;
  discountAmount: number;
  description: string;
}

export interface CartItem {
  supplement: Supplement;
  quantity: number;
}

export interface OrderDetails {
  id: string;
  date: string;
  cartItems: CartItem[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  total: number;
  paymentMethod: string;
  status: string;
}

export interface CheatMealRecord {
  id: string;
  name: string;
  calories: number;
  protein?: number;
  carbs?: number;
  fats?: number;
  date: string;
  burnTimeNeeded: string;
  photoUrl?: string;
  source?: 'manual' | 'camera';
  approvalStatus?: 'pending' | 'approved' | 'rejected' | 'self_approved';
  approvedAt?: string | null;
}

export interface CheatMealApprovalResult {
  cheatMeal: any;
  nutritionImpact: {
    caloriesAdded: number;
    proteinAdded: number;
    carbsAdded: number;
    fatAdded: number;
    nutritionLogId: string | null;
  };
  dailySummary: any;
}

export interface StepOfferTier {
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  minPurchase: number;
  discountAmount: number;
  description: string;
  earned: boolean;
  requiredSteps: number;
  stepsRemaining: number;
}


export interface Achievement {
  id: string;
  _id?: string;
  key?: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  isUnlocked?: boolean;
  progress: number;
  maxProgress: number;
  rewardPoints: number;
}

// New interfaces for AI Food Nutrition Scanner
export interface FoodItem {
  name: string;
  servingSize: string;
  weightGrams: number;
  confidence: number;
  cookingMethod?: string;
  estimatedIngredients?: string[];
}

export interface NutritionInfo {
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number;
  cholesterol: number;
  calcium: number;
  iron: number;
  potassium: number;
  magnesium: number;
  zinc: number;
  vitaminA: number;
  vitaminB: number;
  vitaminC: number;
  vitaminD: number;
  vitaminE: number;
  vitaminK: number;
  omega3: number;
  omega6: number;
  water: number;
  netCarbs: number;
  saturatedFat: number;
  unsaturatedFat: number;
  transFat: number;
  glycemicIndex: number;
  glycemicLoad: number;
}

export interface AnalysisResult {
  foodItems: FoodItem[];
  nutritionTotals: NutritionInfo;
  healthScore: number; // 0-100
  aiHealthAnalysis: string;
  fitnessRecommendations: string[]; // e.g., ["Weight Loss", "Muscle Gain"]
  timestamp: string;
}

export interface ScannerMeal extends Meal {
  analysisResult: AnalysisResult;
  imageUrl: string;
}

