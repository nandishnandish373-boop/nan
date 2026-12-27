import { useMemo, useRef, useState } from 'react';
import { Camera, Droplets, Plus, Trash2, Sparkles, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { INDIAN_FOOD_DATABASE, IndianFoodItem } from '../data/indianFoods';
import {
  FoodAnalysisResult,
  GeneratedDietPlan,
  MealLog,
  todayDateStr,
} from '../types';
import {
  analyzeFoodWithJarvis,
  askJarvisChat,
  generateDietPlan,
} from '../lib/api';
import { fileToBase64 } from '../lib/audio';

const FOOD_QUESTIONS = [
  'What should I eat today?',
  'How much protein do I need?',
  'Is my diet balanced?',
  'What should I eat after my workout?',
  'How can I improve my nutrition?',
  'What should I eat before sleeping?',
];

export function DietNutritionPage() {
  const {
    profile,
    mealLogs,
    bodyLogs,
    addMealLog,
    deleteMealLog,
    quickAddWater,
    buildJarvisContext,
    showToast,
  } = useApp();

  const today = todayDateStr();
  const [slot, setSlot] = useState<MealLog['slot']>('lunch');
  const [searchTerm, setSearchTerm] = useState('');
  const [vegOnly, setVegOnly] = useState(false);

  // Manual meal calculator
  const [customMeal, setCustomMeal] = useState({
    name: '',
    calories: '',
    proteinG: '',
    carbsG: '',
    fatG: '',
    fiberG: '',
    isVeg: true,
  });

  // Food image recognition
  const [photoAnalysis, setPhotoAnalysis] = useState<FoodAnalysisResult | null>(null);
  const [analyzingFood, setAnalyzingFood] = useState(false);
  const [foodError, setFoodError] = useState<string | null>(null);
  const [foodDesc, setFoodDesc] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  // Generated diet plan
  const [planMode, setPlanMode] = useState<'daily' | 'weekly'>('daily');
  const [generatedPlan, setGeneratedPlan] = useState<GeneratedDietPlan | null>(null);
  const [planLoading, setPlanLoading] = useState(false);

  // Ask JARVIS about food
  const [foodAnswer, setFoodAnswer] = useState<string>('');
  const [askingFood, setAskingFood] = useState(false);

  const todayMeals = useMemo(() => mealLogs.filter((m) => m.date === today), [mealLogs, today]);
  const totals = useMemo(
    () =>
      todayMeals.reduce(
        (acc, m) => ({
          calories: acc.calories + m.calories,
          proteinG: acc.proteinG + m.proteinG,
          carbsG: acc.carbsG + m.carbsG,
          fatG: acc.fatG + m.fatG,
          fiberG: acc.fiberG + m.fiberG,
        }),
        { calories: 0, proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0 }
      ),
    [todayMeals]
  );

  const waterToday = bodyLogs.find((b) => b.date === today)?.hydrationL ?? 0;
  const waterGoal = profile?.dailyWaterTargetL ?? 3.2;

  const filteredFoods = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return INDIAN_FOOD_DATABASE.filter((f) => {
      if (vegOnly && !f.isVeg) return false;
      if (!q) return true;
      return f.name.toLowerCase().includes(q) || f.category.toLowerCase().includes(q);
    });
  }, [searchTerm, vegOnly]);

  const handleLogIndianFood = async (food: IndianFoodItem) => {
    await addMealLog({
      date: today,
      slot,
      name: food.name,
      calories: food.calories,
      proteinG: food.proteinG,
      carbsG: food.carbsG,
      fatG: food.fatG,
      fiberG: food.fiberG,
      isVeg: food.isVeg,
      servingNote: food.serving,
    });
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customMeal.name.trim()) return;
    await addMealLog({
      date: today,
      slot,
      name: customMeal.name.trim(),
      calories: Number(customMeal.calories) || 0,
      proteinG: Number(customMeal.proteinG) || 0,
      carbsG: Number(customMeal.carbsG) || 0,
      fatG: Number(customMeal.fatG) || 0,
      fiberG: Number(customMeal.fiberG) || 0,
      isVeg: customMeal.isVeg,
    });
    setCustomMeal({ name: '', calories: '', proteinG: '', carbsG: '', fatG: '', fiberG: '', isVeg: true });
  };

  const handleFoodPhoto = async (file: File | undefined) => {
    if (!file) return;
    setFoodError(null);
    setAnalyzingFood(true);
    try {
      const { base64, mimeType } = await fileToBase64(file);
      const res = await analyzeFoodWithJarvis({
        imageBase64: base64,
        imageMimeType: mimeType,
        description: foodDesc,
        userGoal: profile?.goal,
      });
      setPhotoAnalysis(res);
    } catch (err) {
      setFoodError(err instanceof Error ? err.message : 'Food photo analysis failed.');
    } finally {
      setAnalyzingFood(false);
    }
  };

  const handleGeneratePlan = async () => {
    setPlanLoading(true);
    setFoodError(null);
    try {
      const plan = await generateDietPlan({
        profile: {
          goal: profile?.goal,
          dietPreference: profile?.dietPreference,
          allergies: profile?.allergies,
          budget: profile?.budget,
          activityLevel: profile?.activityLevel,
          dailyCalorieTarget: profile?.dailyCalorieTarget,
          dailyProteinTarget: profile?.dailyProteinTarget,
        },
        mode: planMode,
      });
      setGeneratedPlan(plan);
      showToast('Personalized diet plan ready.');
    } catch (err) {
      setFoodError(err instanceof Error ? err.message : 'Failed to generate diet plan.');
    } finally {
      setPlanLoading(false);
    }
  };

  const handleAskFood = async (question: string) => {
    setAskingFood(true);
    setFoodError(null);
    try {
      const reply = await askJarvisChat({
        message: `${question}\n(Logged so far today: ${Math.round(totals.calories)} kcal, ${Math.round(totals.proteinG)}g protein, ${Math.round(totals.carbsG)}g carbs, ${Math.round(totals.fatG)}g fat, ${Math.round(totals.fiberG)}g fiber.)`,
        history: [],
        userContext: buildJarvisContext(),
        topic: 'nutrition',
      });
      setFoodAnswer(reply);
    } catch (err) {
      setFoodError(err instanceof Error ? err.message : 'Could not ask JARVIS about food.');
    } finally {
      setAskingFood(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white tracking-tight">
            Diet & Nutrition
          </h1>
          <p className="text-sm text-zinc-400">
            Indian food database, photo calorie estimator, water tracker, and AI meal plans
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => void quickAddWater(0.25)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-200 text-xs font-medium hover:bg-emerald-500/20 cursor-pointer"
          >
            <Droplets className="w-3.5 h-3.5" />
            +250 ml
          </button>
          <button
            onClick={() => void quickAddWater(0.5)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 cursor-pointer"
          >
            <Droplets className="w-3.5 h-3.5" />
            +500 ml
          </button>
        </div>
      </div>

      {/* Macro Summary Bar */}
      <div className="glass-panel rounded-2xl p-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div>
          <p className="text-xs text-zinc-400">Calories</p>
          <p className="font-mono text-xl font-semibold text-white tabular-nums">
            {Math.round(totals.calories)}
            <span className="text-xs text-zinc-500 font-sans"> / {profile?.dailyCalorieTarget ?? 2400}</span>
          </p>
        </div>
        <div>
          <p className="text-xs text-zinc-400">Protein</p>
          <p className="font-mono text-xl font-semibold text-emerald-300 tabular-nums">
            {Math.round(totals.proteinG)}g
            <span className="text-xs text-zinc-500 font-sans"> / {profile?.dailyProteinTarget ?? 140}g</span>
          </p>
        </div>
        <div>
          <p className="text-xs text-zinc-400">Carbs</p>
          <p className="font-mono text-xl font-semibold text-white tabular-nums">{Math.round(totals.carbsG)}g</p>
        </div>
        <div>
          <p className="text-xs text-zinc-400">Fats</p>
          <p className="font-mono text-xl font-semibold text-white tabular-nums">{Math.round(totals.fatG)}g</p>
        </div>
        <div>
          <p className="text-xs text-zinc-400">Fiber</p>
          <p className="font-mono text-xl font-semibold text-white tabular-nums">{Math.round(totals.fiberG)}g</p>
        </div>
        <div>
          <p className="text-xs text-zinc-400">Water</p>
          <p className="font-mono text-xl font-semibold text-emerald-300 tabular-nums">
            {waterToday.toFixed(2)}L
            <span className="text-xs text-zinc-500 font-sans"> / {waterGoal}L</span>
          </p>
        </div>
      </div>

      {foodError && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-200">
          {foodError}
        </div>
      )}

      {/* Ask JARVIS About Food + Food Photo Recognition */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <h2 className="font-display text-lg font-semibold text-white">Ask JARVIS About Food</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {FOOD_QUESTIONS.map((q) => (
              <button
                key={q}
                onClick={() => void handleAskFood(q)}
                disabled={askingFood}
                className="px-3 py-1.5 rounded-lg border border-emerald-500/20 bg-emerald-500/[0.06] text-xs text-emerald-100 hover:bg-emerald-500/15 disabled:opacity-50 cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>
          {askingFood && <p className="text-xs text-emerald-300">Analyzing your nutrition...</p>}
          {foodAnswer && (
            <div className="rounded-xl bg-black/45 border border-emerald-500/15 p-4 text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap">
              {foodAnswer}
            </div>
          )}
        </div>

        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-white">Food Image Recognition</h2>
          <p className="text-xs text-zinc-400">
            Upload a meal photo to estimate calories and macros. Photo estimates always carry portion uncertainty.
          </p>
          <input
            type="text"
            value={foodDesc}
            onChange={(e) => setFoodDesc(e.target.value)}
            placeholder="Optional note (e.g. 2 rotis, 1 bowl dal tadka)"
            className="w-full rounded-xl bg-black/50 border border-emerald-500/20 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-emerald-400"
          />
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => void handleFoodPhoto(e.target.files?.[0])}
          />
          <button
            onClick={() => fileRef.current?.click()}
            disabled={analyzingFood}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            {analyzingFood ? 'Analyzing Meal Photo...' : 'Upload Meal Photo'}
          </button>

          {photoAnalysis && (
            <div className="rounded-xl bg-black/45 border border-emerald-500/20 p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-white">{photoAnalysis.mealName}</span>
                <span className="font-mono text-emerald-300 tabular-nums">
                  ~{photoAnalysis.estimatedCalories} kcal ({photoAnalysis.calorieRange})
                </span>
              </div>
              <p className="text-zinc-300 tabular-nums">
                Protein {photoAnalysis.proteinG}g · Carbs {photoAnalysis.carbsG}g · Fat {photoAnalysis.fatG}g · Fiber {photoAnalysis.fiberG}g
              </p>
              <p className="text-amber-300/90">Uncertainty: {photoAnalysis.uncertaintyNote}</p>
              <p className="text-zinc-400">{photoAnalysis.suggestion}</p>
              <button
                onClick={() =>
                  void addMealLog({
                    date: today,
                    slot,
                    name: photoAnalysis.mealName,
                    calories: photoAnalysis.estimatedCalories,
                    proteinG: photoAnalysis.proteinG,
                    carbsG: photoAnalysis.carbsG,
                    fatG: photoAnalysis.fatG,
                    fiberG: photoAnalysis.fiberG,
                    isVeg: photoAnalysis.isVeg,
                    servingNote: 'Photo estimate',
                  })
                }
                className="mt-2 px-3.5 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 font-medium cursor-pointer"
              >
                Log to {slot}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Meal Slot Picker + Today's Logged Meals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 glass-panel rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-white">Indian Food Database</h2>
            <div className="flex items-center gap-2">
              <div className="flex items-center p-0.5 rounded-lg bg-black/50 border border-emerald-500/20">
                {(['breakfast', 'lunch', 'dinner', 'snack'] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => setSlot(s)}
                    className={`px-2.5 py-1 rounded-md text-xs capitalize cursor-pointer ${
                      slot === s ? 'bg-emerald-500 text-black font-medium' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search roti, dal, paneer, eggs, chicken, idli..."
                className="w-full rounded-xl bg-black/50 border border-emerald-500/20 pl-9 pr-3 py-2 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-emerald-400"
              />
            </div>
            <button
              onClick={() => setVegOnly((v) => !v)}
              className={`px-3.5 py-2 rounded-xl border text-xs font-medium cursor-pointer ${
                vegOnly
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                  : 'border-zinc-700 text-zinc-300'
              }`}
            >
              {vegOnly ? 'Vegetarian Only' : 'All Foods'}
            </button>
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-emerald-500/10">
            {filteredFoods.map((food) => (
              <div key={food.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white truncate">{food.name}</p>
                  <p className="text-xs text-zinc-400 tabular-nums">
                    {food.serving} · {food.isVeg ? 'Veg' : 'Non-veg'} · {food.calories} kcal · P {food.proteinG}g · C {food.carbsG}g · F {food.fatG}g
                  </p>
                  <p className="text-[11px] text-zinc-500">{food.micronutrients}</p>
                </div>
                <button
                  onClick={() => void handleLogIndianFood(food)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-200 text-xs font-medium hover:bg-emerald-500/25 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          {/* Manual Calorie Calculator */}
          <form onSubmit={handleCustomSubmit} className="glass-panel rounded-2xl p-5 space-y-3">
            <h3 className="font-display text-base font-semibold text-white">Log Custom Meal</h3>
            <input
              type="text"
              required
              placeholder="Meal name"
              value={customMeal.name}
              onChange={(e) => setCustomMeal((p) => ({ ...p, name: e.target.value }))}
              className="w-full rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white outline-none focus:border-emerald-400"
            />
            <div className="grid grid-cols-3 gap-2">
              {([
                ['calories', 'kcal'],
                ['proteinG', 'Protein g'],
                ['carbsG', 'Carbs g'],
                ['fatG', 'Fat g'],
                ['fiberG', 'Fiber g'],
              ] as const).map(([key, label]) => (
                <input
                  key={key}
                  type="number"
                  min={0}
                  step="any"
                  placeholder={label}
                  value={customMeal[key]}
                  onChange={(e) => setCustomMeal((p) => ({ ...p, [key]: e.target.value }))}
                  className="rounded-lg bg-black/50 border border-emerald-500/20 px-2.5 py-2 text-xs text-white outline-none focus:border-emerald-400 tabular-nums"
                />
              ))}
              <button
                type="submit"
                className="rounded-lg bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 cursor-pointer"
              >
                Add to {slot}
              </button>
            </div>
          </form>

          {/* Today's Logged Meals */}
          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <h3 className="font-display text-base font-semibold text-white">Today’s Meals ({todayMeals.length})</h3>
            {todayMeals.length === 0 ? (
              <p className="text-xs text-zinc-400">No meals logged today yet.</p>
            ) : (
              <div className="divide-y divide-emerald-500/10 max-h-64 overflow-y-auto">
                {todayMeals.map((m) => (
                  <div key={m.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm text-white truncate">{m.name}</p>
                      <p className="text-xs text-zinc-400 tabular-nums capitalize">
                        {m.slot} · {Math.round(m.calories)} kcal · P {m.proteinG}g
                      </p>
                    </div>
                    {m.id && (
                      <button
                        onClick={() => void deleteMealLog(m.id!)}
                        className="p-1.5 text-zinc-500 hover:text-red-300 cursor-pointer"
                        aria-label="Delete meal"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* AI Diet Planner & Grocery List */}
      <div className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">Personalized AI Diet Planner</h2>
            <p className="text-xs text-zinc-400">
              Tailored to your goal, {profile?.dietPreference ?? 'diet'} preference, budget, and allergies
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center p-0.5 rounded-lg bg-black/50 border border-emerald-500/20">
              <button
                onClick={() => setPlanMode('daily')}
                className={`px-3 py-1.5 rounded-md text-xs cursor-pointer ${
                  planMode === 'daily' ? 'bg-emerald-500 text-black font-medium' : 'text-zinc-400'
                }`}
              >
                Daily
              </button>
              <button
                onClick={() => setPlanMode('weekly')}
                className={`px-3 py-1.5 rounded-md text-xs cursor-pointer ${
                  planMode === 'weekly' ? 'bg-emerald-500 text-black font-medium' : 'text-zinc-400'
                }`}
              >
                Weekly
              </button>
            </div>
            <button
              onClick={() => void handleGeneratePlan()}
              disabled={planLoading}
              className="px-4 py-2 rounded-xl bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
            >
              {planLoading ? 'Generating...' : 'Generate Plan'}
            </button>
          </div>
        </div>

        {generatedPlan && (
          <div className="space-y-4 pt-3 border-t border-emerald-500/15">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-base font-semibold text-white">{generatedPlan.title}</h3>
              <p className="text-xs text-emerald-300 font-mono tabular-nums">
                {generatedPlan.dailyCalorieTarget} kcal · {generatedPlan.macroSplit}
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {generatedPlan.meals.map((meal, i) => (
                <div key={i} className="rounded-xl bg-black/40 border border-emerald-500/12 p-4 space-y-1.5">
                  <div className="flex justify-between gap-2 text-xs text-zinc-400">
                    <span className="capitalize">{meal.slot}</span>
                    <span className="font-mono text-emerald-300 tabular-nums">{meal.calories} kcal</span>
                  </div>
                  <p className="text-sm font-medium text-white">{meal.name}</p>
                  <p className="text-xs text-zinc-400 tabular-nums">
                    P {meal.proteinG}g · C {meal.carbsG}g · F {meal.fatG}g · Fiber {meal.fiberG}g
                  </p>
                  <p className="text-xs text-zinc-500">Swap: {meal.substitution}</p>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-emerald-500/10">
              <div>
                <p className="text-xs font-semibold text-emerald-400 mb-2">Grocery List</p>
                <p className="text-xs text-zinc-300 leading-relaxed">{generatedPlan.groceryList.join(', ')}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-emerald-400 mb-2">Coach Note</p>
                <p className="text-xs text-zinc-300 leading-relaxed">{generatedPlan.coachNote}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
