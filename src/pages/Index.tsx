import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Ghost, MoonStar, Search } from "lucide-react";
import { toast } from "sonner";

import { products, categories } from "@/data/products";
import { CartItem, Product } from "@/types/product";
import { ProductCard } from "@/components/ProductCard";
import { CategoryFilter } from "@/components/CategoryFilter";
import { Cart } from "@/components/ShoppingCart";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const Index = () => {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem("cart");
    if (stored) {
      setCartItems(JSON.parse(stored));
    }
  }, []);

  const updateCart = (newCart: CartItem[]) => {
    setCartItems(newCart);
    localStorage.setItem("cart", JSON.stringify(newCart));
  };

  const handleAddToCart = (product: Product) => {
    const existingItem = cartItems.find((item) => item.id === product.id);
    if (existingItem) {
      updateCart(
        cartItems.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );
    } else {
      updateCart([...cartItems, { ...product, quantity: 1 }]);
    }
    toast.success(`${product.name} added to cart!`);
  };

  const handleUpdateQuantity = (id: string, quantity: number) => {
    if (quantity <= 0) {
      handleRemoveItem(id);
    } else {
      updateCart(
        cartItems.map((item) =>
          item.id === id ? { ...item, quantity } : item
        )
      );
    }
  };

  const handleRemoveItem = (id: string) => {
    updateCart(cartItems.filter((item) => item.id !== id));
    toast.success("Item removed from cart");
  };

  const filteredProducts = products.filter((product) => {
    const matchesCategory =
      selectedCategory === "All" || product.category === selectedCategory;
    const matchesSearch = product.name
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0b0412] via-[#190828] to-[#220b33] text-white">
      <header className="sticky top-0 z-50 border-b border-white/10 bg-black/60 backdrop-blur supports-[backdrop-filter]:bg-black/50">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-500/90 text-black shadow-lg">
              <MoonStar className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-xl font-bold text-orange-100 drop-shadow">
                Haunted Snack Market
              </h1>
              <p className="text-xs uppercase tracking-[0.4em] text-orange-200/70">
                Seasonal delights
              </p>
            </div>
          </div>
          <Cart
            items={cartItems}
            onUpdateQuantity={handleUpdateQuantity}
            onRemoveItem={handleRemoveItem}
          />
        </div>
      </header>

      <div className="container mx-auto px-4 py-10">
        <section className="relative mb-10 overflow-hidden rounded-3xl border border-white/10 bg-black/40 p-8 shadow-2xl shadow-purple-950/30">
          <div className="absolute inset-0 bg-gradient-to-br from-orange-500/15 via-transparent to-purple-600/20" aria-hidden />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-5">
              <p className="text-xs font-semibold uppercase tracking-[0.45em] text-orange-200/80">
                Haunted harvest special
              </p>
              <h2 className="text-3xl font-bold sm:text-4xl">
                Welcome to the Midnight Snack Bazaar
              </h2>
              <p className="max-w-xl text-sm text-purple-100/80">
                Stock your cauldron with sweet, salty, and savoury treasures curated for Halloween night.
                Every bite is infused with a playful spooky twist and ready to delight trick-or-treaters of all ages.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button
                  asChild
                  className="bg-orange-500 text-black shadow-lg shadow-orange-500/30 hover:bg-orange-500/90"
                >
                  <Link to="/checkout">Summon a mystery crate</Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="border-white/40 text-white hover:bg-white/10"
                >
                  <Link to="#catalogue">Browse the treats</Link>
                </Button>
              </div>
            </div>
            <div className="flex items-center gap-3 self-start rounded-2xl border border-white/20 bg-black/50 px-5 py-4 text-left text-sm text-purple-100 shadow-lg shadow-purple-900/20 sm:self-center">
              <Ghost className="h-6 w-6 text-orange-300" />
              <div>
                <p className="font-semibold">Limited-time Halloween curation</p>
                <p className="text-xs text-purple-100/70">
                  Handpicked delights to keep spirits high all October long.
                </p>
              </div>
            </div>
          </div>
        </section>

        <div className="mb-8 space-y-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-purple-100/60" />
            <Input
              type="search"
              placeholder="Search haunted goodies..."
              className="border-white/20 bg-black/40 pl-10 text-white placeholder:text-purple-100/60"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <CategoryFilter
            categories={categories}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
          />
        </div>

        <div
          id="catalogue"
          className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        >
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onAddToCart={handleAddToCart}
            />
          ))}
        </div>

        {filteredProducts.length === 0 && (
          <div className="py-20 text-center text-purple-100/70">
            <p className="text-lg">
              No enchanted treats found. Try adjusting your filters.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Index;
