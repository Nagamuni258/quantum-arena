// C:\Users\nagam\OneDrive\Desktop\fitai prj\backend\src\models\Recipe.js
import mongoose from 'mongoose';

const recipeSchema = new mongoose.Schema({
  // Basic info
  title: { type: String, required: true, trim: true },
  description: String,
  image: String, // URL
  // Category & Tags
  category: {
    type: String,
    enum: ['High Protein', 'Keto', 'Low Carb', 'Pre-Workout', 'Post-Workout', 'Breakfast', 'Lunch', 'Dinner', 'Snack', 'Dessert', 'Vegetarian', 'Vegan'],
    required: true,
  },
  tags: [String], // e.g., ["quick", "meal-prep", "budget-friendly"]
  // Nutrition per serving
  calories: { type: Number, required: true, min: 0 },
  protein: { type: Number, required: true, min: 0 },
  carbs: { type: Number, required: true, min: 0 },
  fat: { type: Number, required: true, min: 0 },
  fiber: { type: Number, default: 0, min: 0 },
  sugar: { type: Number, default: 0, min: 0 },
  sodium: { type: Number, default: 0, min: 0 },
  // Serving info
  servings: { type: Number, default: 1, min: 1 },
  prepTimeMinutes: { type: Number, required: true, min: 1 },
  cookTimeMinutes: { type: Number, default: 0, min: 0 },
  difficulty: {
    type: String,
    enum: ['Easy', 'Medium', 'Hard'],
    default: 'Easy',
  },
  // Ingredients & Instructions
  ingredients: [{
    name: { type: String, required: true },
    quantity: { type: Number, required: true },
    unit: { type: String, required: true }, // g, ml, cup, tbsp, tsp, piece, pinch
    notes: String, // e.g., "diced", "room temperature"
    isOptional: { type: Boolean, default: false },
  }],
  instructions: [{
    step: { type: Number, required: true },
    instruction: { type: String, required: true },
    durationMinutes: Number,
    temperature: String, // e.g., "350°F", "medium-high"
  }],
  // Metadata
  isPublic: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // null for system recipes
  // Stats
  likeCount: { type: Number, default: 0 },
  viewCount: { type: Number, default: 0 },
  averageRating: { type: Number, default: 0, min: 0, max: 5 },
  ratingCount: { type: Number, default: 0 },
  // Dietary info
  dietaryFlags: [{
    type: String,
    enum: ['vegan', 'vegetarian', 'keto', 'paleo', 'gluten_free', 'dairy_free', 'nut_free', 'low_fodmap'],
  }],
  // Meal timing
  recommendedMealTypes: [{
    type: String,
    enum: ['breakfast', 'lunch', 'dinner', 'snack', 'pre_workout', 'post_workout'],
  }],
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Indexes
recipeSchema.index({ category: 1 });
recipeSchema.index({ tags: 1 });
recipeSchema.index({ dietaryFlags: 1 });
recipeSchema.index({ isPublic: 1, createdBy: 1 });
recipeSchema.index({ title: 'text', description: 'text', tags: 'text' });
recipeSchema.index({ calories: 1, protein: 1 });

// Virtual for total time
recipeSchema.virtual('totalTimeMinutes').get(function() {
  return this.prepTimeMinutes + (this.cookTimeMinutes || 0);
});

// Virtual for creator
recipeSchema.virtual('creator', {
  ref: 'User',
  localField: 'createdBy',
  foreignField: '_id',
  justOne: true,
});

// Method to scale recipe for different servings
recipeSchema.methods.scaleForServings = function(targetServings) {
  const factor = targetServings / this.servings;
  return {
    ...this.toObject(),
    servings: targetServings,
    ingredients: this.ingredients.map(ing => ({
      ...ing,
      quantity: Math.round(ing.quantity * factor * 10) / 10,
    })),
    calories: Math.round(this.calories * factor),
    protein: Math.round(this.protein * factor * 10) / 10,
    carbs: Math.round(this.carbs * factor * 10) / 10,
    fat: Math.round(this.fat * factor * 10) / 10,
  };
};

// Static method to find recipes by pantry ingredients
recipeSchema.statics.findByPantry = async function(userPantry, filters = {}) {
  // userPantry: [{ ingredientName, quantity, unit }]
  const pantryNames = userPantry.map(p => p.ingredientName.toLowerCase());

  const query = { isPublic: true };

  if (filters.category) query.category = filters.category;
  if (filters.dietaryFlags) query.dietaryFlags = { $in: filters.dietaryFlags };
  if (filters.maxCalories) query.calories = { $lte: filters.maxCalories };
  if (filters.minProtein) query.protein = { $gte: filters.minProtein };
  if (filters.maxTime) query.totalTimeMinutes = { $lte: filters.maxTime };

  const recipes = await this.find(query).lean();

  // Score recipes based on pantry match
  return recipes.map(recipe => {
    let matchedIngredients = 0;
    let missingIngredients = [];

    recipe.ingredients.forEach(ri => {
      const found = pantryNames.some(pn =>
        ri.name.toLowerCase().includes(pn) || pn.includes(ri.name.toLowerCase())
      );
      if (found) {
        matchedIngredients++;
      } else {
        missingIngredients.push(ri.name);
      }
    });

    const matchScore = recipe.ingredients.length > 0
      ? Math.round((matchedIngredients / recipe.ingredients.length) * 100)
      : 0;

    return {
      ...recipe,
      matchedIngredients,
      missingIngredients,
      matchScore,
    };
  }).sort((a, b) => b.matchScore - a.matchScore);
};

export const Recipe = mongoose.model('Recipe', recipeSchema);
export default Recipe;