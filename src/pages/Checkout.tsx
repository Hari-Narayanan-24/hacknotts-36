import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Ghost, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MysteryBoxModal } from "@/components/MysteryBoxModal";
import { runSnackBoxSimulation } from "@/lib/snackBox";
import { cn } from "@/lib/utils";
import { products } from "@/data/products";
import type { CartItem, Product } from "@/types/product";
import type {
  SnackBoxExperience,
  SnackBoxQuestion,
  SnackNarratorMode,
} from "@/types/snackBox";

const MYSTERY_EXPERIENCE_KEY = "mysteryBoxExperience";

const MODE_BADGES: Record<SnackNarratorMode, string> = {
  comical: "Comical narrator",
  spotic: "Sportscaster hype",
  artistic: "Artistic muse",
  haunted: "Haunted Halloween",
};

const MODE_DUEL_TAGLINES: Record<SnackNarratorMode, string> = {
  comical: "Punchline duel",
  spotic: "Sideline standoff",
  artistic: "Gallery duel",
  haunted: "Moonlit matchup",
};

const MODE_LABELS: Record<SnackNarratorMode, string> = {
  comical: "Comical narrator",
  spotic: "Sportscaster hype",
  artistic: "Artistic muse",
  haunted: "Haunted Halloween",
};

const MODE_HEADLINES: Record<SnackNarratorMode, string[]> = {
  comical: [
    "Punchline duel",
    "Stand-up showdown",
    "Giggles in the shadows",
  ],
  spotic: [
    "Overtime face-off",
    "Sideline spectacle",
    "Final whistle mystery",
  ],
  artistic: [
    "Gallery standoff",
    "Palette versus palette",
    "Muse under moonlight",
  ],
  haunted: [
    "Graveyard grudge match",
    "Moonlit masquerade",
    "Cauldron clash",
  ],
};

const MODE_OPENERS: Record<SnackNarratorMode, string[]> = {
  comical: ["Sneaky", "Whimsical", "Cheeky", "Plot-twisting"],
  spotic: ["Racing", "Crowd-roaring", "Locker room", "Buzzer-beating"],
  artistic: ["Velvet", "Watercolour", "Chiaroscuro", "Pastel"],
  haunted: ["Moonlit", "Lanternlit", "Candlelit", "Phantom"],
};

const MODE_CLOSERS: Record<SnackNarratorMode, string[]> = {
  comical: ["waiting for a punchline", "plotting a wink", "ready to steal the spotlight"],
  spotic: ["charging the highlight reel", "stretching for the win", "buzzing for overtime"],
  artistic: ["fading into twilight", "sketching in secret", "ready to waltz across the canvas"],
  haunted: ["haunting the candy bowl", "rustling through fog", "waiting behind the velvet curtain"],
};

const MODE_SPARKS: Record<SnackNarratorMode, string[]> = {
  comical: ["prank", "punchline", "wink", "giggle"],
  spotic: ["sprint", "comeback", "highlight", "hustle"],
  artistic: ["brushstroke", "harmony", "daydream", "glimmer"],
  haunted: ["spell", "whisper", "shiver", "enchantment"],
};

const DELIVERY_FEE = 3.99;
const DEFAULT_ROUND_PROMPT = "Which mystery nibble earns a spot in your crate?";

const hashString = (value: string) => {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
};

const pickFromPalette = <T,>(seed: string, palette: T[], fallback: T): T => {
  if (palette.length === 0) {
    return fallback;
  }
  const index = hashString(seed) % palette.length;
  return palette[index] ?? fallback;
};

const tokenise = (value: string) =>
  value
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 2);

const removeNameTokens = (tokens: string[], product: Product) => {
  const nameTokens = tokenise(product.name);
  return tokens.filter((token) => !nameTokens.includes(token));
};

const flavourPhrase = (product: Product) => {
  const baseTokens = product.description ? tokenise(product.description) : [];
  const augmented = removeNameTokens(baseTokens, product);
  if (product.taste) {
    augmented.unshift(product.taste.toLowerCase());
  }
  if (product.type) {
    augmented.push(product.type.toLowerCase());
  }
  const unique = Array.from(new Set(augmented));
  if (unique.length === 0) {
    return "secret treat";
  }
  return unique.slice(0, 3).join(" ");
};

const limitLength = (value: string, limit: number) => {
  if (value.length <= limit) {
    return value;
  }
  return `${value.slice(0, limit - 1).trimEnd()}…`;
};

const cleanQuestionText = (prompt?: string) => {
  if (!prompt) {
    return DEFAULT_ROUND_PROMPT;
  }

  let text = prompt.trim();
  if (!text.length) {
    return DEFAULT_ROUND_PROMPT;
  }

  text = text.replace(/\([^)]*<[^)]*\)/g, "");
  text = text.replace(/\[[^\]]*<[^\]]*\]/g, "");
  text = text.replace(/\s{2,}/g, " ");
  text = text.replace(/\s+([?!.,])/g, "$1");
  text = text.trim();

  if (!text.length) {
    return DEFAULT_ROUND_PROMPT;
  }

  return text.charAt(0).toUpperCase() + text.slice(1);
};

const buildMystiqueDescriptor = (product: Product, mode: SnackNarratorMode) => {
  const spark = pickFromPalette(
    `${mode}-${product.id}`,
    MODE_SPARKS[mode],
    MODE_SPARKS.comical[0],
  );
  const flavour = flavourPhrase(product);
  return limitLength(`${spark} ${flavour}`, 90);
};

const buildNarrativeTeaser = (
  product: Product,
  mode: SnackNarratorMode,
  label: string,
) => {
  const opener = pickFromPalette(
    `${product.id}-${label}-open`,
    MODE_OPENERS[mode],
    MODE_OPENERS.comical[0],
  );
  const closer = pickFromPalette(
    `${product.id}-${label}-close`,
    MODE_CLOSERS[mode],
    MODE_CLOSERS.comical[0],
  );
  const body = flavourPhrase(product);
  return limitLength(`${opener} ${body} ${closer}`.replace(/\s+/g, " ").trim(), 140);
};

const buildMysteryQuestion = (
  rawQuestion: string | undefined,
  productA: Product | undefined,
  productB: Product | undefined,
  mode: SnackNarratorMode,
) => {
  const base = cleanQuestionText(rawQuestion);
  const descriptors: string[] = [];

  if (productA) {
    descriptors.push(`Mystery A teases ${buildMystiqueDescriptor(productA, mode)}`);
  }
  if (productB) {
    descriptors.push(`Mystery B hides ${buildMystiqueDescriptor(productB, mode)}`);
  }

  if (descriptors.length === 0) {
    return base;
  }

  const descriptorText = descriptors.join(" while ");
  const suffix = descriptorText.endsWith(".") ? descriptorText : `${descriptorText}.`;

  if (base.endsWith("?") || base.endsWith("!")) {
    return `${base} ${suffix}`;
  }

  return `${base}. ${suffix}`;
};

const buildFallbackHeadline = (
  mode: SnackNarratorMode,
  index: number,
  productA: Product | undefined,
  productB: Product | undefined,
) => {
  const headline = pickFromPalette(
    `${mode}-${index}`,
    MODE_HEADLINES[mode],
    MODE_HEADLINES.comical[0],
  );
  if (!productA || !productB) {
    return headline;
  }
  return `${headline}: ${flavourPhrase(productA)} vs ${flavourPhrase(productB)}`;
};

const calculateCartTotals = (items: CartItem[]) => {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return {
    subtotal,
    delivery: items.length > 0 ? DELIVERY_FEE : 0,
    total: subtotal + (items.length > 0 ? DELIVERY_FEE : 0),
  };
};

type AggregatedRoundOption = {
  id: string;
  alias: string;
  descriptor: string;
  name: string;
  price?: number;
  description?: string;
};

type AggregatedRound = {
  index: number;
  question: string;
  options: AggregatedRoundOption[];
  chosenId?: string;
};

const aggregateQuestionsByProduct = (
  questions: SnackBoxQuestion[],
  productCatalog: Map<string, Product>,
  mode: SnackNarratorMode,
  userSelections: string[] = [],
): AggregatedRound[] =>
  questions.map((question, index) => {
    const comparedProducts = question.compared_ids.map((id) => productCatalog.get(id));

    const options = question.compared_ids.map((id, optionIndex) => {
      const product = comparedProducts[optionIndex];
      const alias = product
        ? buildMystiqueDescriptor(product, mode)
        : `Mystery ${String.fromCharCode(65 + optionIndex)}`;
      const rawDescription = question.descriptions?.[id];
      const trimmedDescription = rawDescription?.replace(/\s+/g, " ").trim();
      return {
        id,
        alias,
        descriptor: alias,
        name: product?.name ?? alias,
        price: product?.price,
        description: trimmedDescription ? limitLength(trimmedDescription, 160) : undefined,
      };
    });
    const chosenId = userSelections.find((id) => question.compared_ids.includes(id));

    return {
      index: index + 1,
      question: buildMysteryQuestion(
        question.question,
        comparedProducts[0],
        comparedProducts[1],
        mode,
      ),
      options,
      chosenId,
    };
  });

const loadCartFromStorage = (): CartItem[] => {
  const stored = localStorage.getItem("cart");
  if (!stored) {
    return [];
  }
  try {
    const parsed = JSON.parse(stored) as CartItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const loadExperienceFromStorage = (): SnackBoxExperience | null => {
  const stored = localStorage.getItem(MYSTERY_EXPERIENCE_KEY);
  if (!stored) {
    return null;
  }
  try {
    const parsed = JSON.parse(stored) as SnackBoxExperience;
    if (!parsed || typeof parsed !== "object") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

const persistCart = (items: CartItem[]) => {
  localStorage.setItem("cart", JSON.stringify(items));
};

const persistExperience = (experience: SnackBoxExperience | null) => {
  if (!experience) {
    localStorage.removeItem(MYSTERY_EXPERIENCE_KEY);
    return;
  }
  localStorage.setItem(MYSTERY_EXPERIENCE_KEY, JSON.stringify(experience));
};

const MysteryRound = ({
  question,
  index,
  mode,
  selectedId,
  onSelect,
  reveal,
  productLookup,
}: {
  question: SnackBoxQuestion;
  index: number;
  mode: SnackNarratorMode;
  selectedId?: string;
  onSelect: (productId: string) => void;
  reveal: boolean;
  productLookup: Map<string, Product>;
}) => {
  const [firstId, secondId] = question.compared_ids;
  const optionA = productLookup.get(firstId);
  const optionB = productLookup.get(secondId);

  const options = [
    {
      label: "Mystery A",
      productId: firstId,
      product: optionA,
      descriptor: optionA ? buildMystiqueDescriptor(optionA, mode) : "Hidden treat",
    },
    {
      label: "Mystery B",
      productId: secondId,
      product: optionB,
      descriptor: optionB ? buildMystiqueDescriptor(optionB, mode) : "Hidden treat",
    },
  ];

  const headline = question.caption?.trim().length
    ? question.caption
    : buildFallbackHeadline(mode, index, optionA, optionB);
  const questionPrompt = buildMysteryQuestion(question.question, optionA, optionB, mode);

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-lg shadow-black/40">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle className="text-lg font-semibold text-white">
            {headline}
          </CardTitle>
          <CardDescription className="mt-1 text-sm text-white/70">
            Narrator whispers: pick the treat that fits your vibe.
          </CardDescription>
        </div>
        <Badge variant="secondary" className="bg-white/15 text-white">
          {MODE_DUEL_TAGLINES[mode] ?? "Mystery showdown"}
        </Badge>
      </div>

      <p className="mt-4 text-base font-semibold text-primary-100">
        “{questionPrompt}”
      </p>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {options.map((option) => {
          const description = question.descriptions?.[option.productId];
          const narrative = description && description.trim().length
            ? limitLength(description.trim(), 150)
            : option.product
            ? buildNarrativeTeaser(option.product, mode, option.label)
            : "A secret snack cloaked in fog.";
          const narratorPick = question.chosen_id === option.productId;
          const isSelected = selectedId === option.productId;
          const revealLabel =
            reveal && option.product
              ? `${option.product.name} · £${option.product.price.toFixed(2)}`
              : undefined;

          return (
            <button
              key={option.productId}
              type="button"
              onClick={() => onSelect(option.productId)}
              className={cn(
                "group relative flex h-full flex-col justify-between rounded-xl border border-white/15 bg-black/40 p-4 text-left transition", 
                "hover:border-white/40 hover:bg-black/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-black",
                isSelected && "border-primary bg-primary/20 shadow-lg shadow-primary/30",
              )}
            >
              <div>
                <div className="flex items-center justify-between text-xs uppercase tracking-[0.25em] text-white/60">
                  <span>{option.label}</span>
                  {narratorPick && (
                    <span className="rounded-full bg-primary/80 px-2 py-0.5 text-[10px] font-semibold text-primary-foreground">
                      Narrator's pick
                    </span>
                  )}
                </div>
                <p className="mt-3 text-sm text-white/80">{narrative}</p>
              </div>

              {revealLabel && (
                <div className="mt-4 rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold text-white">
                  {revealLabel}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

const Checkout = () => {
  const navigate = useNavigate();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [mysteryBoxOpen, setMysteryBoxOpen] = useState(false);
  const [experience, setExperience] = useState<SnackBoxExperience | null>(null);
  const [isSummoning, setIsSummoning] = useState(false);
  const [roundSelections, setRoundSelections] = useState<Record<number, string>>({});
  const [revealMystery, setRevealMystery] = useState(false);

  const productLookup = useMemo(() => {
    const map = new Map<string, Product>();
    products.forEach((item) => map.set(item.id, item));
    return map;
  }, []);

  useEffect(() => {
    setCartItems(loadCartFromStorage());
    const storedExperience = loadExperienceFromStorage();
    if (storedExperience) {
      setExperience(storedExperience);
      setRoundSelections(() => {
        const selections: Record<number, string> = {};
        storedExperience.userSelections?.forEach((productId, idx) => {
          selections[idx] = productId;
        });
        return selections;
      });
      setRevealMystery(Boolean(storedExperience.appliedSelections));
    }

    const timer = window.setTimeout(() => {
      setMysteryBoxOpen(true);
    }, 600);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    persistCart(cartItems);
  }, [cartItems]);

  useEffect(() => {
    persistExperience(experience);
  }, [experience]);

  const handleMysteryBoxConfirm = async ({
    budget,
    mode,
  }: {
    budget: number;
    mode: SnackNarratorMode;
  }) => {
    setIsSummoning(true);
    try {
      const snackCatalogue = products.filter((product) => product.category === "Snacks");
      const payload = snackCatalogue.map((product) => ({
        id: product.id,
        name: product.name,
        price: product.price,
        mystique: buildMystiqueDescriptor(product, mode),
      }));

      const response = await runSnackBoxSimulation({
        budget,
        mode,
        products: payload,
      });

      const nextExperience: SnackBoxExperience = {
        ...response,
        budget,
        mode,
        userSelections: [],
        appliedSelections: false,
      };

      setExperience(nextExperience);
      setRoundSelections({});
      setRevealMystery(false);
      toast.success("The narrator conjured a new duel!");
      setMysteryBoxOpen(false);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to summon the mystery showdown.";
      toast.error(message);
    } finally {
      setIsSummoning(false);
    }
  };

  const handleSelect = (roundIndex: number, productId: string) => {
    let blocked = false;
    setRoundSelections((prev) => {
      const current = prev[roundIndex];

      if (current === productId) {
        const next = { ...prev };
        delete next[roundIndex];
        return next;
      }

      const chosen = Object.values(prev).filter(
        (value): value is string => Boolean(value && value.length),
      );

      const alreadySelected = chosen.includes(productId);
      if (!alreadySelected && chosen.length >= 5) {
        blocked = true;
        return prev;
      }

      return {
        ...prev,
        [roundIndex]: productId,
      };
    });

    if (blocked) {
      toast.warning("Only five mysteries fit in the crate—deselect one to add a new pick.");
    }
  };

  const selectedProductIds = useMemo(
    () =>
      Object.values(roundSelections)
        .filter((value): value is string => Boolean(value && value.length))
        .slice(0, 5),
    [roundSelections],
  );

  const selectionTotal = useMemo(() => {
    return selectedProductIds.reduce((sum, id) => {
      const product = productLookup.get(id);
      return sum + (product ? product.price : 0);
    }, 0);
  }, [productLookup, selectedProductIds]);

  const handleApplySelections = () => {
    if (!experience) {
      return;
    }
    if (selectedProductIds.length === 0) {
      toast.info("Pick at least one mystery snack to reveal it.");
      return;
    }

    const updatedCart = [...cartItems];
    selectedProductIds.forEach((productId) => {
      const product = productLookup.get(productId);
      if (!product) {
        return;
      }
      const existing = updatedCart.find((item) => item.id === product.id);
      if (existing) {
        existing.quantity += 1;
      } else {
        updatedCart.push({ ...product, quantity: 1 });
      }
    });

    setCartItems(updatedCart);
    setExperience((prev) =>
      prev
        ? {
            ...prev,
            userSelections: selectedProductIds,
            appliedSelections: true,
          }
        : prev,
    );
    setRevealMystery(true);
    toast.success("Mystery picks revealed and added to your cart!");
  };

  const handleClearExperience = () => {
    setExperience(null);
    setRoundSelections({});
    setRevealMystery(false);
  };

  const { subtotal, delivery, total } = calculateCartTotals(cartItems);
  const summarySpend = experience ? experience.budget - experience.remaining_budget : 0;
  const summaryRemaining = experience ? experience.remaining_budget : 0;
  const mysterySelectionApplied = Boolean(experience?.appliedSelections);
  const selectionSummary = useMemo(
    () =>
      experience
        ? aggregateQuestionsByProduct(
            experience.questions,
            productLookup,
            experience.mode,
            experience.userSelections ?? [],
          )
        : [],
    [experience, productLookup],
  );
  const matchupCount = experience ? experience.questions.length : 0;

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0b0412] via-[#14051f] to-[#1b0c2c] text-white">
      <div className="container mx-auto px-4 py-8">
        <Button variant="ghost" className="mb-6 gap-2 text-white" onClick={() => navigate("/")}>
          <ArrowLeft className="h-4 w-4" />
          Back to Shop
        </Button>

        <h1 className="mb-2 text-3xl font-bold text-white">Checkout</h1>
        <p className="mb-8 max-w-2xl text-sm text-white/70">
          Let our narrator pit Mystery A against Mystery B until your snack crate feels just
          right. Choose a budget, pick the whispers you love, then reveal the treats when
          you're ready.
        </p>

        <div className="grid gap-8 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Card className="border-white/10 bg-white/5 text-white">
              <CardHeader>
                <CardTitle>Delivery Information</CardTitle>
                <CardDescription className="text-white/70">
                  We use these details to deliver your snacks and update you about the order.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="firstName" className="text-white/80">
                      First Name
                    </Label>
                    <Input id="firstName" placeholder="John" className="bg-black/30 text-white" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName" className="text-white/80">
                      Last Name
                    </Label>
                    <Input id="lastName" placeholder="Doe" className="bg-black/30 text-white" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-white/80">
                    Email
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="john@example.com"
                    className="bg-black/30 text-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address" className="text-white/80">
                    Address
                  </Label>
                  <Input id="address" placeholder="123 Main St" className="bg-black/30 text-white" />
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="city" className="text-white/80">
                      City
                    </Label>
                    <Input id="city" placeholder="London" className="bg-black/30 text-white" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="postcode" className="text-white/80">
                      Postcode
                    </Label>
                    <Input id="postcode" placeholder="SW1A 1AA" className="bg-black/30 text-white" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone" className="text-white/80">
                      Phone
                    </Label>
                    <Input id="phone" placeholder="+44 20 1234 5678" className="bg-black/30 text-white" />
                  </div>
                </div>
              </CardContent>
            </Card>

            {experience ? (
              <Card className="border-primary/40 bg-gradient-to-br from-[#1d082d] via-[#1a123f] to-[#240d3f] text-white">
                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-2xl font-semibold">
                      <Ghost className="h-6 w-6 text-primary" />
                      Mystery showdown
                    </CardTitle>
                    <CardDescription className="text-white/70">
                      {MODE_BADGES[experience.mode]} · Budget £{experience.budget.toFixed(2)} ·
                      {" "}
                      Up to 5 picks
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline" className="border-white/30 text-white">
                      {experience.rounds_completed} rounds conjured
                    </Badge>
                    <Badge variant="outline" className="border-white/30 text-white">
                      Remaining £{experience.remaining_budget.toFixed(2)}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  {experience.questions.map((question, index) => (
                    <MysteryRound
                      key={`${question.compared_ids.join("-")}-${index}`}
                      question={question}
                      index={index}
                      mode={experience.mode}
                      selectedId={roundSelections[index]}
                      onSelect={(productId) => handleSelect(index, productId)}
                      reveal={revealMystery}
                      productLookup={productLookup}
                    />
                  ))}

                  <div className="rounded-xl border border-white/10 bg-black/40 p-4 text-sm text-white/80">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p>
                          Selected mysteries:{" "}
                          <span className="font-semibold text-white">{selectedProductIds.length}</span>
                        </p>
                        <p>
                          Estimated cost:{" "}
                          <span
                            className={cn(
                              "font-semibold",
                              selectionTotal > experience.budget ? "text-red-300" : "text-emerald-300",
                            )}
                          >
                            £{selectionTotal.toFixed(2)}
                          </span>
                          {selectionTotal > experience.budget && (
                            <span className="ml-2 text-xs text-red-200/80">
                              Above your budget—swap a pick to stay on target.
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="secondary"
                          className="bg-white/15 text-white hover:bg-white/25"
                          onClick={() => setRevealMystery(true)}
                        >
                          Reveal without adding
                        </Button>
                        <Button onClick={handleApplySelections}>
                          Add mysteries to cart
                        </Button>
                      </div>
                    </div>
                  </div>

                  {revealMystery && (
                    <div className="rounded-xl border border-white/10 bg-black/50 p-5">
                      <div className="flex items-center gap-3 text-white">
                        <Sparkles className="h-5 w-5 text-primary" />
                        <h3 className="text-lg font-semibold">Narrator's story</h3>
                      </div>
                      <p className="mt-3 text-sm text-white/80">
                        {experience.summary ||
                          "Your crate awaits a reveal—summon a fresh duel to weave a new story."}
                      </p>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" className="border-white/30 text-white" onClick={() => setMysteryBoxOpen(true)}>
                      Summon a new showdown
                    </Button>
                    <Button variant="ghost" className="text-white/70 hover:text-white" onClick={handleClearExperience}>
                      Clear mystery data
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="border-dashed border-white/20 bg-black/30 text-white">
                <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="text-lg font-semibold">Summon a Mystery Snack Box</h3>
                    <p className="text-sm text-white/70">
                      Choose a budget, pick a narrator tone, and let the AI spin suspenseful duels.
                    </p>
                  </div>
                  <Button onClick={() => setMysteryBoxOpen(true)}>Start a showdown</Button>
                </CardContent>
              </Card>
            )}
          </div>

          <div>
            <Card className="sticky top-4 border-white/10 bg-white/10 text-white">
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
                <CardDescription className="text-white/70">
                  Review your snacks before placing the order.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3 text-sm">
                  {cartItems.length === 0 ? (
                    <p className="text-white/60">Your cart is empty—add some mysteries!</p>
                  ) : (
                    cartItems.map((item) => (
                      <div key={item.id} className="flex justify-between">
                        <span className="text-white/70">
                          {item.name} × {item.quantity}
                        </span>
                        <span className="font-medium text-white">
                          £{(item.price * item.quantity).toFixed(2)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
                <div className="space-y-2 border-t border-white/10 pt-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-white/70">Subtotal</span>
                    <span className="font-medium text-white">£{subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/70">Delivery</span>
                    <span className="font-medium text-white">£{delivery.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between border-t border-white/10 pt-2 text-lg font-semibold">
                    <span>Total</span>
                    <span className="text-primary">£{total.toFixed(2)}</span>
                  </div>
                </div>
                <Button
                  className="w-full"
                  size="lg"
                  onClick={() => {
                    toast.success("Order placed successfully!");
                    localStorage.removeItem("cart");
                    setCartItems([]);
                    setTimeout(() => navigate("/"), 1200);
                  }}
                  disabled={cartItems.length === 0}
                >
                  Place Order
                </Button>
              </CardContent>
            </Card>
            {experience && mysterySelectionApplied && (
              <Card className="mt-6">
                <CardHeader>
                  <CardTitle>Mystery Basket Recap</CardTitle>
                  <CardDescription>
                    Budget £{experience.budget.toFixed(2)} · Spent £
                    {summarySpend.toFixed(2)} · Remaining £
                    {summaryRemaining.toFixed(2)}
                  </CardDescription>
                  <div className="flex flex-wrap gap-2 pt-2">
                    <Badge
                      variant="secondary"
                      className={cn(
                        experience.mode === "haunted"
                          ? "bg-orange-500/20 text-orange-900"
                          : undefined,
                      )}
                    >
                      {MODE_LABELS[experience.mode]}
                    </Badge>
                    <Badge variant="outline">Basket locked in</Badge>
                    <Badge variant="outline">
                      {matchupCount} matchup
                      {matchupCount === 1 ? "" : "s"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {experience.summary}
                  </p>
                  {experience.selected_products.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                        Your mystery picks
                      </h4>
                      <div className="grid gap-2">
                        {experience.selected_products.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/30 px-3 py-2 text-sm"
                          >
                            <span className="font-medium">
                              {productLookup.get(item.id)?.name ?? item.name}
                            </span>
                            <span className="text-muted-foreground">
                              £{item.price.toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="space-y-3">
                    {selectionSummary.map((round) => (
                      <div
                        key={`round-${round.index}-${round.options.map((option) => option.id).join("-")}`}
                        className="rounded-lg border border-border/60 bg-muted/40 p-3"
                      >
                        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                          Round {round.index}
                        </p>
                        <p className="mt-1 text-sm font-semibold">
                          {round.question}
                        </p>
                        <div className="mt-3 grid gap-2 sm:grid-cols-2">
                          {round.options.map((option) => {
                            const isChosen = round.chosenId === option.id;
                            return (
                              <div
                                key={option.id}
                                className={cn(
                                  "rounded-lg border border-border/60 bg-black/40 p-3 transition",
                                  isChosen && "border-primary/60 bg-primary/10 shadow-sm shadow-primary/30",
                                )}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-medium">{option.name}</span>
                                  {typeof option.price === "number" && (
                                    <span className="text-xs text-muted-foreground">
                                      £{option.price.toFixed(2)}
                                    </span>
                                  )}
                                </div>
                                {option.description && (
                                  <p className="mt-1 text-xs text-muted-foreground">
                                    {option.description}
                                  </p>
                                )}
                                <p
                                  className={cn(
                                    "mt-2 text-xs font-semibold",
                                    isChosen ? "text-primary" : "text-muted-foreground/80",
                                  )}
                                >
                                  {isChosen
                                    ? "Chosen for your basket"
                                    : `${option.descriptor} in the duel`}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                        {!round.chosenId && (
                          <p className="mt-3 text-xs font-semibold text-muted-foreground/80">
                            Awaiting your pick
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      <MysteryBoxModal
        open={mysteryBoxOpen}
        onOpenChange={(open) => setMysteryBoxOpen(open)}
        onConfirm={handleMysteryBoxConfirm}
        isLoading={isSummoning}
      />
    </div>
  );
};

export default Checkout;
