export interface IndianFoodItem {
  id: string;
  name: string;
  category: 'grains' | 'protein' | 'dairy' | 'dal_legumes' | 'fruits' | 'vegetables' | 'meals' | 'snacks';
  serving: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  isVeg: boolean;
  micronutrients: string;
}

export const INDIAN_FOOD_DATABASE: IndianFoodItem[] = [
  { id: 'roti', name: 'Whole Wheat Roti (Chapati)', category: 'grains', serving: '1 medium (40g)', calories: 110, proteinG: 3.5, carbsG: 20, fatG: 1.5, fiberG: 3.0, isVeg: true, micronutrients: 'Iron, B vitamins, Magnesium' },
  { id: 'steamed_rice', name: 'Steamed White Rice', category: 'grains', serving: '1 katori cooked (150g)', calories: 195, proteinG: 4.0, carbsG: 42, fatG: 0.4, fiberG: 0.8, isVeg: true, micronutrients: 'Manganese, Selenium' },
  { id: 'brown_rice', name: 'Steamed Brown Rice', category: 'grains', serving: '1 katori cooked (150g)', calories: 168, proteinG: 3.8, carbsG: 35, fatG: 1.3, fiberG: 2.7, isVeg: true, micronutrients: 'Magnesium, Phosphorus' },
  { id: 'dal_tadka', name: 'Yellow Dal Tadka (Toor/Moong)', category: 'dal_legumes', serving: '1 bowl (200g)', calories: 185, proteinG: 10.0, carbsG: 24, fatG: 5.5, fiberG: 6.0, isVeg: true, micronutrients: 'Folate, Iron, Potassium' },
  { id: 'rajma', name: 'Rajma Masala (Kidney Beans)', category: 'dal_legumes', serving: '1 bowl (220g)', calories: 235, proteinG: 12.5, carbsG: 34, fatG: 5.5, fiberG: 9.0, isVeg: true, micronutrients: 'Iron, Folate, Copper' },
  { id: 'chana_masala', name: 'Chana Masala (Chickpeas)', category: 'dal_legumes', serving: '1 bowl (200g)', calories: 250, proteinG: 11.5, carbsG: 35, fatG: 7.0, fiberG: 8.5, isVeg: true, micronutrients: 'Iron, Zinc, Vitamin B6' },
  { id: 'moong_sprouts', name: 'Boiled Moong Sprouts Chaat', category: 'dal_legumes', serving: '1 bowl (120g)', calories: 125, proteinG: 8.5, carbsG: 20, fatG: 0.8, fiberG: 5.5, isVeg: true, micronutrients: 'Vitamin C, Vitamin K, Folate' },
  { id: 'paneer_bhurji', name: 'Paneer Bhurji (Low-oil)', category: 'dairy', serving: '150g serving', calories: 290, proteinG: 20.0, carbsG: 6, fatG: 21.0, fiberG: 1.2, isVeg: true, micronutrients: 'Calcium, Phosphorus, B12' },
  { id: 'paneer_raw', name: 'Fresh Low-Fat Paneer', category: 'dairy', serving: '100g', calories: 215, proteinG: 18.0, carbsG: 3.5, fatG: 14.0, fiberG: 0, isVeg: true, micronutrients: 'Calcium, Selenium, B12' },
  { id: 'curd', name: 'Homemade Plain Curd (Dahi)', category: 'dairy', serving: '1 katori (150g)', calories: 95, proteinG: 5.2, carbsG: 7.0, fatG: 4.8, fiberG: 0, isVeg: true, micronutrients: 'Probiotics, Calcium, B12' },
  { id: 'greek_curd', name: 'Hung Curd / Greek Yogurt', category: 'dairy', serving: '150g', calories: 120, proteinG: 12.5, carbsG: 6.0, fatG: 4.5, fiberG: 0, isVeg: true, micronutrients: 'Calcium, Probiotics, Potassium' },
  { id: 'boiled_eggs', name: 'Boiled Whole Eggs', category: 'protein', serving: '2 large eggs (100g)', calories: 155, proteinG: 12.6, carbsG: 1.1, fatG: 10.6, fiberG: 0, isVeg: false, micronutrients: 'Choline, Vitamin D, B12' },
  { id: 'egg_whites', name: 'Boiled Egg Whites', category: 'protein', serving: '4 egg whites (132g)', calories: 68, proteinG: 14.4, carbsG: 1.0, fatG: 0.2, fiberG: 0, isVeg: false, micronutrients: 'Selenium, Riboflavin' },
  { id: 'grilled_chicken', name: 'Grilled Chicken Breast (Tandoori)', category: 'protein', serving: '150g cooked', calories: 245, proteinG: 44.0, carbsG: 1.5, fatG: 6.0, fiberG: 0, isVeg: false, micronutrients: 'Niacin, B6, Selenium' },
  { id: 'chicken_curry', name: 'Home-style Chicken Curry', category: 'meals', serving: '1 bowl (220g)', calories: 295, proteinG: 28.0, carbsG: 9.0, fatG: 16.0, fiberG: 2.0, isVeg: false, micronutrients: 'Iron, B12, Zinc' },
  { id: 'fish_curry', name: 'Grilled Fish / Fish Curry (Rohu/King)', category: 'protein', serving: '150g fish', calories: 225, proteinG: 29.0, carbsG: 4.0, fatG: 10.0, fiberG: 0.8, isVeg: false, micronutrients: 'Omega-3, Vitamin D, Iodine' },
  { id: 'soya_chunks', name: 'Soya Chunks Sabzi (Cooked)', category: 'protein', serving: '50g dry weight', calories: 195, proteinG: 26.0, carbsG: 16.0, fatG: 2.5, fiberG: 6.5, isVeg: true, micronutrients: 'Iron, Calcium, Folate' },
  { id: 'tofu_stir', name: 'Tofu & Mixed Veg Stir-Fry', category: 'protein', serving: '150g tofu + veg', calories: 210, proteinG: 18.0, carbsG: 9.0, fatG: 11.0, fiberG: 3.5, isVeg: true, micronutrients: 'Calcium, Manganese, Iron' },
  { id: 'idli_sambar', name: 'Idli with Sambar', category: 'meals', serving: '3 idlis + 1 bowl sambar', calories: 265, proteinG: 9.0, carbsG: 48.0, fatG: 3.5, fiberG: 5.0, isVeg: true, micronutrients: 'Fermented probiotics, Iron' },
  { id: 'masala_dosa', name: 'Plain Dosa with Sambar', category: 'meals', serving: '1 medium dosa + sambar', calories: 240, proteinG: 7.5, carbsG: 38.0, fatG: 6.0, fiberG: 4.0, isVeg: true, micronutrients: 'B vitamins, Manganese' },
  { id: 'poha', name: 'Vegetable Poha with Peanuts', category: 'meals', serving: '1 bowl (180g)', calories: 265, proteinG: 6.2, carbsG: 42.0, fatG: 8.0, fiberG: 3.5, isVeg: true, micronutrients: 'Iron, Vitamin C (lemon)' },
  { id: 'oats_milk', name: 'Masala or Milk Oats Bowl', category: 'grains', serving: '50g oats cooked', calories: 230, proteinG: 9.5, carbsG: 36.0, fatG: 5.2, fiberG: 5.5, isVeg: true, micronutrients: 'Beta-glucan, Zinc, Magnesium' },
  { id: 'besan_chilla', name: 'Besan Chilla (Gram Flour)', category: 'meals', serving: '2 medium chillas', calories: 245, proteinG: 13.0, carbsG: 30.0, fatG: 8.0, fiberG: 6.0, isVeg: true, micronutrients: 'Folate, Iron, Magnesium' },
  { id: 'banana', name: 'Banana', category: 'fruits', serving: '1 medium (118g)', calories: 105, proteinG: 1.3, carbsG: 27.0, fatG: 0.4, fiberG: 3.1, isVeg: true, micronutrients: 'Potassium, Vitamin B6' },
  { id: 'apple', name: 'Apple', category: 'fruits', serving: '1 medium (180g)', calories: 95, proteinG: 0.5, carbsG: 25.0, fatG: 0.3, fiberG: 4.4, isVeg: true, micronutrients: 'Vitamin C, Polyphenols' },
  { id: 'papaya', name: 'Fresh Papaya Bowl', category: 'fruits', serving: '150g cubed', calories: 65, proteinG: 0.7, carbsG: 16.0, fatG: 0.2, fiberG: 2.6, isVeg: true, micronutrients: 'Vitamin A, Vitamin C, Papain' },
  { id: 'palak_sabzi', name: 'Palak (Spinach) Garlic Sabzi', category: 'vegetables', serving: '1 bowl (150g)', calories: 95, proteinG: 4.2, carbsG: 7.0, fatG: 5.5, fiberG: 4.0, isVeg: true, micronutrients: 'Vitamin K, Iron, Folate' },
  { id: 'mixed_veg', name: 'Mixed Seasonal Vegetables', category: 'vegetables', serving: '1 bowl (160g)', calories: 115, proteinG: 3.5, carbsG: 14.0, fatG: 4.8, fiberG: 5.0, isVeg: true, micronutrients: 'Vitamin A, C, Potassium' },
  { id: 'roasted_chana', name: 'Roasted Chana & Almonds', category: 'snacks', serving: '40g chana + 10 almonds', calories: 215, proteinG: 10.5, carbsG: 23.0, fatG: 9.0, fiberG: 6.5, isVeg: true, micronutrients: 'Vitamin E, Magnesium, Iron' },
  { id: 'whey_shake', name: 'Whey Protein Shake (Water)', category: 'protein', serving: '1 scoop (32g)', calories: 125, proteinG: 24.0, carbsG: 3.0, fatG: 1.5, fiberG: 0, isVeg: true, micronutrients: 'BCAAs, Calcium' },
];
