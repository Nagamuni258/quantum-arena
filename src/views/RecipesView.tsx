import React, { useState, useEffect } from 'react';
import { 
  BookOpen, 
  Clock, 
  Flame, 
  ChefHat, 
  Sparkles, 
  Search, 
  ChevronRight, 
  X,
  Heart,
  Loader
} from 'lucide-react';
import { Recipe, TabType } from '../types';
import { apiService } from '../services/apiService';

interface RecipesViewProps {
  onSelectTab: (tab: TabType) => void;
}

const categories = ['All', 'High Protein', 'Pre-Workout', 'Keto', 'Low Carb'];

export const RecipesView: React.FC<RecipesViewProps> = ({ onSelectTab }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeRecipe, setActiveRecipe] = useState<Recipe | null>(null);
  const [likedRecipes, setLikedRecipes] = useState<string[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRecipes();
  }, []);

  const loadRecipes = async () => {
    setLoading(true);
    try {
      const data = await apiService.fetchRecipes({ isPublic: true, limit: 20 });
      setRecipes(data);
    } catch (err) {
      console.error('Failed to load recipes:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredRecipes = selectedCategory === 'All' 
    ? recipes 
    : recipes.filter(r => r.category === selectedCategory);

  const toggleLike = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setLikedRecipes(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6 pb-28 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex justify-between items-end">
        <div>
          <span className="text-xs font-bold text-secondary uppercase tracking-wider">Chef-Curated Anabolic Recipes</span>
          <h2 className="text-2xl md:text-3xl font-black text-on-surface">Fit Kitchen Recipes</h2>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar py-1">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              selectedCategory === cat
                ? 'neo-button-primary text-white'
                : 'neo-button-secondary text-on-surface-variant'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Recipes Grid */}
      {loading ? (
        <div className="flex justify-center py-8">
          <Loader className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : filteredRecipes.length === 0 ? (
        <div className="text-center py-8 text-xs text-on-surface-variant font-bold">
          No recipes found. Add some recipes to get started!
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredRecipes.map((recipe) => (
            <div
              key={recipe.id}
              onClick={() => setActiveRecipe(recipe)}
              className="neo-convex rounded-3xl p-5 flex flex-col justify-between cursor-pointer hover:scale-[1.01] transition-transform space-y-4 group"
            >
              {/* Recessed Picture-in-frame Image */}
              <div className="relative w-full h-48 rounded-2xl neo-concave p-1.5 overflow-hidden">
                <img
                  src={recipe.image}
                  alt={recipe.title}
                  className="w-full h-full object-cover rounded-xl group-hover:scale-105 transition-transform duration-300"
                />
                <button
                  onClick={(e) => toggleLike(recipe.id, e)}
                  className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/80 backdrop-blur-md flex items-center justify-center text-rose-500 shadow-md active:scale-95 transition-transform"
                >
                  <Heart className={`w-5 h-5 ${likedRecipes.includes(recipe.id) ? 'fill-rose-500' : ''}`} />
                </button>
                <span className="absolute bottom-4 left-4 bg-black/70 backdrop-blur-md text-white text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase">
                  {recipe.category}
                </span>
              </div>

              {/* Title & Specs */}
              <div>
                <h3 className="text-lg font-black text-on-surface group-hover:text-primary transition-colors">
                  {recipe.title}
                </h3>
                <p className="text-xs text-on-surface-variant mt-1 flex items-center gap-3">
                  <span className="flex items-center gap-1 font-semibold">
                    <Clock className="w-3.5 h-3.5 text-outline" /> {recipe.prepTime}
                  </span>
                  <span className="flex items-center gap-1 font-semibold">
                    <Flame className="w-3.5 h-3.5 text-amber-500" /> {recipe.calories} kcal
                  </span>
                </p>
              </div>

              {/* Macros Chips */}
              <div className="flex justify-between items-center pt-2 border-t border-surface-container-high text-xs font-bold">
                <div className="flex gap-2">
                  <span className="bg-primary-container/10 text-primary px-2.5 py-1 rounded-lg">
                    {recipe.protein}g Protein
                  </span>
                  <span className="bg-secondary-container/20 text-secondary px-2.5 py-1 rounded-lg">
                    {recipe.carbs}g Carbs
                  </span>
                </div>
                <ChevronRight className="w-5 h-5 text-outline group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Recipe Detail Modal */}
      {activeRecipe && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="neo-convex rounded-3xl p-6 max-w-lg w-full max-h-[85vh] overflow-y-auto space-y-4 animate-in zoom-in-95 duration-200 relative">
            <button
              onClick={() => setActiveRecipe(null)}
              className="absolute top-4 right-4 w-9 h-9 rounded-full neo-button-secondary flex items-center justify-center text-on-surface"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-full h-52 rounded-2xl neo-concave p-1 overflow-hidden">
              <img src={activeRecipe.image} alt={activeRecipe.title} className="w-full h-full object-cover rounded-xl" />
            </div>

            <div>
              <span className="text-xs font-bold text-primary uppercase">{activeRecipe.category} • {activeRecipe.prepTime}</span>
              <h3 className="text-2xl font-black text-on-surface">{activeRecipe.title}</h3>
              <p className="text-xs text-on-surface-variant font-semibold mt-1">
                {activeRecipe.calories} Calories | {activeRecipe.protein}g Protein | {activeRecipe.carbs}g Carbs
              </p>
            </div>

            {/* Ingredients */}
            <div className="space-y-2">
              <h4 className="text-xs font-black text-on-surface uppercase">Ingredients</h4>
              <ul className="space-y-1.5 text-xs text-on-surface-variant">
                {activeRecipe.ingredients.map((ing, idx) => (
                  <li key={idx} className="flex items-center gap-2 neo-concave p-2 rounded-xl">
                    <span className="w-2 h-2 rounded-full bg-primary"></span>
                    <span>{ing}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Instructions */}
            <div className="space-y-2">
              <h4 className="text-xs font-black text-on-surface uppercase">Preparation Instructions</h4>
              <ol className="space-y-2 text-xs text-on-surface-variant">
                {activeRecipe.instructions.map((step, idx) => (
                  <li key={idx} className="neo-convex p-3 rounded-xl">
                    <span className="font-extrabold text-primary mr-1">Step {idx + 1}:</span> {step}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecipesView;
