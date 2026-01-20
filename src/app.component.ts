import { Component, ChangeDetectionStrategy, signal, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GeminiService } from './services/gemini.service';
import { NutritionAnalysis } from './models/nutrition.model';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  private readonly geminiService = inject(GeminiService);

  // State signals
  foodDescription = signal('');
  imagePreviewUrl = signal<string | null>(null);
  imageBase64 = signal<string | null>(null);
  analysisResult = signal<NutritionAnalysis | null>(null);
  isLoading = signal(false);
  errorMessage = signal<string | null>(null);

  // Computed signals for totals
  totalCalories = computed(() => this.analysisResult()?.reduce((sum, item) => sum + item.calories, 0) ?? 0);
  totalProtein = computed(() => this.analysisResult()?.reduce((sum, item) => sum + item.protein, 0) ?? 0);
  totalCarbs = computed(() => this.analysisResult()?.reduce((sum, item) => sum + item.carbohydrates, 0) ?? 0);

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      const reader = new FileReader();

      reader.onload = (e: any) => {
        const fullDataUrl = e.target.result;
        this.imagePreviewUrl.set(fullDataUrl);
        const base64String = fullDataUrl.split(',')[1];
        this.imageBase64.set(base64String);
      };

      reader.readAsDataURL(file);
    }
  }

  clearImage(): void {
    this.imagePreviewUrl.set(null);
    this.imageBase64.set(null);
    const fileInput = document.getElementById('food-image-input') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  }

  async analyzeMeal(): Promise<void> {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.analysisResult.set(null);

    try {
      const result = await this.geminiService.analyzeFood(
        this.imageBase64(),
        this.foodDescription()
      );
      if (result && result.length > 0) {
        this.analysisResult.set(result);
      } else {
        this.errorMessage.set('Could not analyze the meal. Please provide a clearer image or description of food.');
      }
    } catch (error: any) {
      this.errorMessage.set(error.message || 'An unknown error occurred.');
    } finally {
      this.isLoading.set(false);
    }
  }
}