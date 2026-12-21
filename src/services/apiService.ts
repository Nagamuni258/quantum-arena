import { Supplement, Coupon, OrderDetails, CheatMealRecord, CheatMealApprovalResult, StepOfferTier, CartItem, Recipe, Achievement, Meal, Exercise, AnalysisResult } from '../types';

import { API_BASE_URL } from '../config';

const getAuthToken = (): string | null => {
  return localStorage.getItem('fitai_access_token');
};

class ApiService {
  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    const token = getAuthToken();
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    const response = await fetch(url, { ...options, headers });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: response.statusText }));
      throw new Error(errorData.error || errorData.message || 'API request failed');
    }

    return await response.json();
  }

  // --- Auth API ---

  async login(email: string, password: string): Promise<{ user: any; accessToken: string; refreshToken: string }> {
    const res = await this.request<{ user: any; accessToken: string; refreshToken: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    return res;
  }

  async register(email: string, password: string, name: string): Promise<{ user: any; accessToken: string; refreshToken: string }> {
    const res = await this.request<{ user: any; accessToken: string; refreshToken: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    });
    return res;
  }

  async getCurrentUser(): Promise<any> {
    return this.request<any>('/auth/me');
  }

  async logout(refreshToken: string): Promise<{ message: string }> {
    return this.request<{ message: string }>('/auth/logout', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    });
  }

  // --- Profile API ---

  async fetchProfile(): Promise<any> {
    return this.request<any>('/profile');
  }

  async updateProfile(profileData: any): Promise<any> {
    return this.request<any>('/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
  }

  async fetchNutrientTargets(): Promise<any> {
    return this.request<any>('/profile/targets');
  }

  async fetchGoalPlan(): Promise<any> {
    return this.request<any>('/profile/goal-plan');
  }

  // --- Workout API ---

  async fetchTodayWorkout(): Promise<Exercise[]> {
    const res = await this.request<any>('/workout/today');
    if (res && res.day && res.day.exercises) {
      return res.day.exercises.map((ex: any, idx: number) => ({
        id: (ex._id || idx).toString(),
        name: ex.name,
        sets: ex.sets,
        targetReps: ex.targetReps,
        restSeconds: ex.restSeconds,
        completedSets: 0,
        hasAiForm: ex.hasAiForm || false,
      }));
    }
    return [];
  }

  async fetchWorkoutHistory(limit = 20): Promise<any[]> {
    return this.request<any[]>(`/workout/history?limit=${limit}`);
  }

  async fetchWorkoutStats(): Promise<any> {
    return this.request<any>('/workout/stats');
  }

  async fetchTodayActivity(): Promise<any> {
    return this.request<any>('/workout/activity/today');
  }

  async fetchWorkoutPlan(): Promise<any> {
    return this.request<any>('/workout/plan');
  }

  async generateWorkoutPlan(planData: any): Promise<any> {
    return this.request<any>('/workout/generate-plan', {
      method: 'POST',
      body: JSON.stringify(planData),
    });
  }

  async logWorkout(workoutData: any): Promise<any> {
    return this.request<any>('/workout/log', {
      method: 'POST',
      body: JSON.stringify(workoutData),
    });
  }

  async completeWorkout(workoutLogId: string, data: any = {}): Promise<any> {
    return this.request<any>(`/workout/${workoutLogId}/complete`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateExerciseLog(exerciseLogId: string, updates: any): Promise<any> {
    return this.request<any>(`/workout/exercise/${exerciseLogId}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async fetchExerciseLibrary(params?: { category?: string; muscle?: string; equipment?: string }): Promise<any[]> {
    const qs = new URLSearchParams();
    if (params?.category) qs.append('category', params.category);
    if (params?.muscle) qs.append('muscle', params.muscle);
    if (params?.equipment) qs.append('equipment', params.equipment);
    const endpoint = qs.toString() ? `/workout/exercises?${qs.toString()}` : '/workout/exercises';
    const res = await this.request<any>(endpoint);
    return res.exercises || [];
  }

  // --- Nutrition API ---

  async fetchDailyNutrition(): Promise<any> {
    return this.request<any>('/nutrition/daily');
  }

  async fetchWeeklyNutrition(): Promise<any> {
    return this.request<any>('/nutrition/weekly');
  }

  async logMeal(mealData: any): Promise<any> {
    return this.request<any>('/nutrition/log', {
      method: 'POST',
      body: JSON.stringify(mealData),
    });
  }

  async updateMeal(logId: string, updates: any): Promise<any> {
    return this.request<any>(`/nutrition/${logId}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async deleteMeal(logId: string): Promise<any> {
    return this.request<any>(`/nutrition/${logId}`, {
      method: 'DELETE',
    });
  }

  async logWater(amountMl: number, date?: string): Promise<any> {
    return this.request<any>('/nutrition/water', {
      method: 'POST',
      body: JSON.stringify({ amountMl, date }),
    });
  }

  async fetchNutritionInsights(days = 7): Promise<any> {
    return this.request<any>(`/nutrition/insights?days=${days}`);
  }

  async fetchMealSuggestions(mealType: string): Promise<any[]> {
    return this.request<any[]>(`/nutrition/suggestions?mealType=${mealType}`);
  }

  // --- Supplement Schedule API ---

  async fetchSupplementSchedule(): Promise<Supplement[]> {
    const res = await this.request<{ success: boolean; data: Supplement[] }>('/supplements/schedule');
    // The list comes back with `_id` only; the cart and schedule match on `id`
    if (res && res.data) return res.data.map((s: any) => ({ ...s, id: s.id || s._id }));
    return [];
  }

  async toggleSupplementTaken(id: string): Promise<Supplement> {
    const res = await this.request<{ success: boolean; data: Supplement }>(`/supplements/schedule/${id}/toggle`, {
      method: 'PATCH',
    });
    if (res && res.data) return res.data;
    throw new Error('Could not toggle supplement');
  }

  async addCustomSupplement(supplementData: Partial<Supplement>): Promise<Supplement> {
    const res = await this.request<{ success: boolean; data: Supplement }>('/supplements/schedule', {
      method: 'POST',
      body: JSON.stringify(supplementData),
    });
    if (res && res.data) return res.data;
    throw new Error('Could not add supplement');
  }

  async updateSupplement(id: string, updates: any): Promise<Supplement> {
    const res = await this.request<{ success: boolean; data: Supplement }>(`/supplements/schedule/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    if (res && res.data) return res.data;
    throw new Error('Could not update supplement');
  }

  async deleteSupplement(id: string): Promise<any> {
    return this.request<any>(`/supplements/schedule/${id}`, {
      method: 'DELETE',
    });
  }

  async batchTakeSupplements(timeSlot?: string): Promise<any> {
    return this.request<any>('/supplements/schedule/batch-take', {
      method: 'POST',
      body: JSON.stringify({ timeSlot }),
    });
  }

  // --- Coupon & Order API ---

  async validateCoupon(code: string, cartSubtotal: number): Promise<Coupon> {
    const res = await this.request<Coupon>('/coupons/validate', {
      method: 'POST',
      body: JSON.stringify({ code, cartSubtotal }),
    });
    return res;
  }

  async fetchActiveCoupons(): Promise<Coupon[]> {
    const res = await this.request<{ success: boolean; coupons: Coupon[] }>('/coupons/active');
    return res.coupons || [];
  }

  async createOrder(orderDetails: {
    cartItems: CartItem[];
    subtotal: number;
    discount: number;
    couponCode?: string;
    total: number;
    paymentMethod: string;
  }): Promise<OrderDetails> {
    const res = await this.request<{ success: boolean; order: OrderDetails }>('/checkout/order', {
      method: 'POST',
      body: JSON.stringify(orderDetails),
    });
    if (res && res.order) return res.order;
    throw new Error('Could not create order');
  }

  async fetchOrderHistory(): Promise<OrderDetails[]> {
    const res = await this.request<{ success: boolean; orders: OrderDetails[] }>('/supplements/orders');
    return res.orders || [];
  }

  // --- Cheat Meal API ---

  async fetchCheatMeals(): Promise<CheatMealRecord[]> {
    const res = await this.request<{ meals: any[] }>('/cheat-meal/history');
    if (res && res.meals) {
      return res.meals.map(m => ({
        id: m._id || m.id,
        name: m.description || m.name,
        calories: m.estimatedCalories || m.calories,
        protein: m.estimatedProtein,
        carbs: m.estimatedCarbs,
        fats: m.estimatedFat,
        date: m.mealDate,
        burnTimeNeeded: m.recoverySuggestions?.cardioRecommendation || `${Math.round((m.estimatedCalories || 600) / 14)} min Cardio`,
        photoUrl: m.photoUrl,
        source: m.source === 'photo_ai' || m.source === 'camera' ? 'camera' : 'manual',
        approvalStatus: m.approvalStatus || 'self_approved',
        approvedAt: m.approvedAt || null,
      }));
    }
    return [];
  }

  async logCheatMeal(mealData: {
    name: string;
    calories: number;
    protein?: number;
    carbs?: number;
    fats?: number;
    photoUrl?: string;
    source?: 'manual' | 'camera';
  }): Promise<CheatMealRecord> {
    const minutes = Math.round(mealData.calories / 14);
    const res = await this.request<{ log: any; dailyProgress: any }>('/cheat-meal/log', {
      method: 'POST',
      body: JSON.stringify({
        description: mealData.name,
        estimatedCalories: mealData.calories,
        estimatedProtein: mealData.protein || 15,
        estimatedCarbs: mealData.carbs || 60,
        estimatedFat: mealData.fats || 25,
        photoUrl: mealData.photoUrl,
        // Backend enum: manual | photo_ai | barcode | restaurant
        source: mealData.source === 'camera' ? 'photo_ai' : 'manual',
      }),
    });

    return {
      id: res.log._id || res.log.id,
      name: mealData.name,
      calories: mealData.calories,
      protein: mealData.protein || 15,
      carbs: mealData.carbs || 60,
      fats: mealData.fats || 25,
      date: 'Today',
      burnTimeNeeded: `${minutes} min Cardio / Circuit`,
      photoUrl: mealData.photoUrl,
      source: mealData.source || 'manual',
      approvalStatus: (res.log as any).approvalStatus || 'pending',
      approvedAt: null,
    };
  }

  // Approve cheat meal as eaten - recalculates daily protein/calorie totals
  async approveCheatMeal(mealId: string): Promise<CheatMealApprovalResult> {
    return this.request<CheatMealApprovalResult>(`/cheat-meal/${mealId}/approve`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
  }

  // Mark cheat meal as skipped/not eaten
  async rejectCheatMeal(mealId: string, notes = ''): Promise<any> {
    return this.request<any>(`/cheat-meal/${mealId}/reject`, {
      method: 'POST',
      body: JSON.stringify({ notes }),
    });
  }

  // Fetch step-count based supplement offers earned today
  async fetchStepOffers(steps?: number, subtotal?: number): Promise<{
    steps: number;
    tiers: StepOfferTier[];
    bestOffer: Coupon | null;
    nextTier: StepOfferTier | null;
  }> {
    const params = new URLSearchParams();
    if (steps !== undefined) params.append('steps', String(steps));
    if (subtotal !== undefined) params.append('subtotal', String(subtotal));
    const qs = params.toString();
    return this.request<any>(`/coupons/step-offers${qs ? `?${qs}` : ''}`);
  }

  async fetchCheatMealAnalysis(weeks = 4): Promise<any> {
    return this.request<any>(`/cheat-meal/analysis?weeks=${weeks}`);
  }

  async fetchRecoveryPlan(): Promise<any> {
    return this.request<any>('/cheat-meal/recovery');
  }

  async fetchCheatMealAllowed(): Promise<any> {
    return this.request<any>('/cheat-meal/allowed');
  }

  async deleteCheatMeal(mealId: string): Promise<any> {
    return this.request<any>(`/cheat-meal/${mealId}`, {
      method: 'DELETE',
    });
  }

  // --- Recipe API ---

  async fetchRecipes(filters?: { category?: string; search?: string; maxCalories?: number; isPublic?: boolean; limit?: number }): Promise<Recipe[]> {
    const qs = new URLSearchParams();
    if (filters?.category) qs.append('category', filters.category);
    if (filters?.search) qs.append('search', filters.search);
    if (filters?.maxCalories) qs.append('maxCalories', String(filters.maxCalories));
    if (filters?.isPublic) qs.append('isPublic', String(filters.isPublic));
    if (filters?.limit) qs.append('limit', String(filters.limit));

    const endpoint = qs.toString() ? `/recipes?${qs.toString()}` : '/recipes';
    return this.request<Recipe[]>(endpoint);
  }

  async fetchRecipe(id: string): Promise<any> {
    return this.request<any>(`/recipes/${id}`);
  }

  // --- Weight Tracking API ---

  async logWeight(weightData: {
    weightKg: number;
    bodyFatPercentage?: number;
    muscleMassKg?: number;
    measurements?: any;
  }): Promise<any> {
    return this.request<any>('/weight', {
      method: 'POST',
      body: JSON.stringify(weightData),
    });
  }

  async fetchWeightTrend(days = 90): Promise<any> {
    return this.request<any>(`/weight/trend?days=${days}`);
  }

  async fetchLatestWeight(): Promise<any> {
    return this.request<any>('/weight/latest');
  }

  async fetchWeeklyAverages(weeks = 12): Promise<any> {
    return this.request<any>(`/weight/weekly-averages?weeks=${weeks}`);
  }

  async fetchWeightHistory(limit = 50): Promise<any[]> {
    return this.request<any[]>(`/weight/history?limit=${limit}`);
  }

  // --- Goal Settings API ---

  async fetchGoals(): Promise<any> {
    return this.request<any>('/goals');
  }

  async createOrUpdateGoals(goalsData: any): Promise<any> {
    return this.request<any>('/goals', {
      method: 'POST',
      body: JSON.stringify(goalsData),
    });
  }

  async updateGoals(goalsData: any): Promise<any> {
    return this.request<any>('/goals', {
      method: 'PUT',
      body: JSON.stringify(goalsData),
    });
  }

  async fetchGoalProgress(): Promise<any> {
    return this.request<any>('/goals/progress');
  }

  async fetchWeightRecommendation(): Promise<any> {
    return this.request<any>('/goals/weight-recommendation');
  }

  // --- Pantry API ---

  async fetchPantryItems(): Promise<any[]> {
    const res = await this.request<{ items: any[] }>('/pantry');
    return res.items || [];
  }

  async fetchPantryStats(): Promise<any> {
    return this.request<any>('/pantry/stats');
  }

  async fetchExpiringItems(days = 3): Promise<any[]> {
    const res = await this.request<{ items: any[] }>(`/pantry/expiring?days=${days}`);
    return res.items || [];
  }

  async addPantryItem(itemData: any): Promise<any> {
    return this.request<any>('/pantry', {
      method: 'POST',
      body: JSON.stringify(itemData),
    });
  }

  async updatePantryItem(id: string, updates: any): Promise<any> {
    return this.request<any>(`/pantry/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async deletePantryItem(id: string): Promise<any> {
    return this.request<any>(`/pantry/${id}`, {
      method: 'DELETE',
    });
  }

  // --- Achievements API ---

  async fetchAchievements(): Promise<{ achievements: Achievement[]; stats?: any }> {
    return this.request<{ achievements: Achievement[]; stats?: any }>('/achievements');
  }

  async claimAchievementReward(key: string): Promise<any> {
    return this.request<any>(`/achievements/claim/${key}`, {
      method: 'POST',
    });
  }

  async fetchAchievementStats(): Promise<any> {
    return this.request<any>('/achievements/stats');
  }

  async fetchSupplementOffers(): Promise<any[]> {
    const res = await this.request<{ offers: any[] }>('/achievements/offers');
    return res.offers || [];
  }

  async fetchRedemptionHistory(): Promise<any[]> {
    return this.request<any[]>('/achievements/redemptions');
  }

  // --- Form Analysis API ---

  async logFormAnalysis(analysisData: any): Promise<any> {
    return this.request<any>('/form-analysis', {
      method: 'POST',
      body: JSON.stringify(analysisData),
    });
  }

  async fetchFormHistory(limit = 30): Promise<any[]> {
    return this.request<any[]>(`/form-analysis/history?limit=${limit}`);
  }

  async fetchFormStats(exerciseType?: string, days = 30): Promise<any> {
    const endpoint = exerciseType
      ? `/form-analysis/stats/${exerciseType}?days=${days}`
      : `/form-analysis/stats?days=${days}`;
    return this.request<any>(endpoint);
  }

  // --- Scanner API ---

  async analyzeFood(foodItems: any[]): Promise<AnalysisResult> {
    return this.request<AnalysisResult>('/scanner/analyze', {
      method: 'POST',
      body: JSON.stringify({ foodItems }),
    });
  }
}

export const apiService = new ApiService();
export default apiService;
