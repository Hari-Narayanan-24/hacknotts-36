import { Product } from "@/types/product";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { ShoppingCart } from "lucide-react";

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
}

export const ProductCard = ({ product, onAddToCart }: ProductCardProps) => {
  return (
    <Card className="group overflow-hidden border border-white/10 bg-black/40 text-white transition-all hover:border-orange-400/60 hover:shadow-[0_20px_45px_-20px_rgba(255,140,0,0.45)]">
      <div className="relative aspect-square overflow-hidden bg-black/60">
        <img
          src={product.image}
          alt={product.name}
          className="h-full w-full object-cover transition-transform group-hover:scale-105"
        />
        {product.taste && (
          <span className="absolute top-2 right-2 rounded-full bg-orange-500/90 px-2 py-1 text-xs font-medium text-black shadow">
            {product.taste}
          </span>
        )}
      </div>
      <CardContent className="p-4">
        <h3 className="font-semibold line-clamp-1">{product.name}</h3>
        <p className="text-sm text-purple-100/70 line-clamp-2">{product.description}</p>
        <p className="mt-2 text-xl font-bold text-orange-300">£{product.price.toFixed(2)}</p>
      </CardContent>
      <CardFooter className="p-4 pt-0">
        <Button
          onClick={() => onAddToCart(product)}
          className="w-full gap-2 bg-orange-500 text-black hover:bg-orange-500/90"
          size="sm"
        >
          <ShoppingCart className="h-4 w-4" />
          Add to Cart
        </Button>
      </CardFooter>
    </Card>
  );
};
