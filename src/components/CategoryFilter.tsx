import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CategoryFilterProps {
  categories: string[];
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
}

export const CategoryFilter = ({
  categories,
  selectedCategory,
  onCategoryChange,
}: CategoryFilterProps) => {
  return (
    <div className="flex flex-wrap gap-2">
      {categories.map((category) => (
        <Button
          key={category}
          variant="outline"
          onClick={() => onCategoryChange(category)}
          className={cn(
            "border-white/20 bg-black/40 text-white transition-all hover:bg-black/60",
            selectedCategory === category &&
              "border-orange-400/70 bg-orange-500 text-black hover:bg-orange-500/90",
          )}
        >
          {category}
        </Button>
      ))}
    </div>
  );
};
