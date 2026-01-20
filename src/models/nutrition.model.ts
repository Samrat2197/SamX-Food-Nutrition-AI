export interface FoodItem {
  foodItem: string;
  portionSize: string;
  calories: number;
  protein: number;
  carbohydrates: number;
}

export type NutritionAnalysis = FoodItem[];
