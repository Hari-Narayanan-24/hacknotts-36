export type SnackNarratorMode = "comical" | "spotic" | "artistic" | "haunted";

export interface SnackBoxRequestProduct {
  id: string;
  name: string;
  price: number;
  mystique?: string;
}

export interface SnackBoxRequest {
  budget: number;
  mode: SnackNarratorMode;
  products: SnackBoxRequestProduct[];
}

export interface SnackBoxQuestion {
  question: string;
  compared_ids: string[];
  chosen_id?: string;
  caption?: string;
  descriptions?: Record<string, string>;
}

export interface SnackBoxResponse {
  summary: string;
  selected_products: SnackBoxRequestProduct[];
  remaining_budget: number;
  rounds_completed: number;
  questions: SnackBoxQuestion[];
}

export interface SnackBoxExperience extends SnackBoxResponse {
  budget: number;
  mode: SnackNarratorMode;
  userSelections?: string[];
  appliedSelections?: boolean;
}
