import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Gift, Loader2, MoonStar } from "lucide-react";
import type { SnackNarratorMode } from "@/types/snackBox";
import { SNACK_BOX_ROUTE } from "@/lib/snackBox";

interface MysteryBoxModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (options: {
    budget: number;
    mode: SnackNarratorMode;
  }) => Promise<void> | void;
  isLoading?: boolean;
}

export const MysteryBoxModal = ({
  open,
  onOpenChange,
  onConfirm,
  isLoading = false,
}: MysteryBoxModalProps) => {
  const [priceRange, setPriceRange] = useState([10]);
  const [mode, setMode] = useState<SnackNarratorMode>("comical");

  const narratorModes: {
    value: SnackNarratorMode;
    label: string;
    description: string;
    example: string;
  }[] = [
    {
      value: "comical",
      label: "Comical",
      description: "Playful banter with punchlines and lighthearted comparisons.",
      example:
        "If Mystery A auditioned for a sitcom and Mystery B for a stand-up tour, which act steals your snacktime spotlight?",
    },
    {
      value: "spotic",
      label: "Spotic",
      description: "Energetic sports commentary that hypes every bite like a big play.",
      example:
        "In a flavour championship, does Mystery A sprint past the finish line or does Mystery B secure the match point?",
    },
    {
      value: "artistic",
      label: "Artistic",
      description: "Paints vivid imagery and poetic contrasts between the snacks.",
      example:
        "Which muse whispers louder: Mystery A composing a caramel sunrise or Mystery B sketching a salty skyline?",
    },
    {
      value: "haunted",
      label: "Haunted Halloween",
      description: "Ghostly storytelling with playful spooky twists and pumpkin-spiced suspense.",
      example:
        "Mystery A rattles like caramel-coated bones while Mystery B giggles like a ghostly popcorn. Which haunt do you invite?",
    },
  ];

  const selectedNarrator = narratorModes.find((item) => item.value === mode);

  const handleConfirm = async () => {
    try {
      await onConfirm({ budget: priceRange[0], mode });
      onOpenChange(false);
    } catch (error) {
      // Keep the modal open so the user can retry after an error toast.
      console.error("Failed to confirm mystery box", error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-primary to-secondary">
            {mode === "haunted" ? (
              <MoonStar className="h-8 w-8 text-white" />
            ) : (
              <Gift className="h-8 w-8 text-white" />
            )}
          </div>
          <DialogTitle className="text-center text-2xl">
            Mystery Snack Box
          </DialogTitle>
          <DialogDescription className="text-center">
            Get a surprise selection of delicious snacks! Choose your budget and
            we'll curate a box full of tasty treats for you.
          </DialogDescription>
        </DialogHeader>
        <div className="py-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Price Range:</span>
              <span className="text-2xl font-bold text-primary">
                £{priceRange[0]}
              </span>
            </div>
            <Slider
              value={priceRange}
              onValueChange={setPriceRange}
              min={1}
              max={20}
              step={1}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>£1</span>
              <span>£20</span>
            </div>
          </div>
          <div className="mt-6 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Narrator style:</span>
              <Badge variant="secondary">{selectedNarrator?.label}</Badge>
            </div>
            <Select value={mode} onValueChange={(value) => setMode(value as SnackNarratorMode)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a style" />
              </SelectTrigger>
              <SelectContent>
                {narratorModes.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedNarrator && (
              <p className="text-sm text-muted-foreground">
                {selectedNarrator.description}
              </p>
            )}
          </div>
          <div className="mt-6 rounded-lg bg-muted p-4">
            <h4 className="mb-2 font-semibold">What you'll get:</h4>
            <ul className="space-y-1 text-sm text-muted-foreground">
              <li>• A curated selection of surprise snacks</li>
              <li>• Mix of sweet, salty, and savory treats</li>
              <li>• Different tastes and textures</li>
              <li>• Perfect for discovering new favorites!</li>
            </ul>
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Maybe Later
          </Button>
          <Button onClick={handleConfirm} disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Summoning Snacks...
              </>
            ) : (
              "Add Mystery Box"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
