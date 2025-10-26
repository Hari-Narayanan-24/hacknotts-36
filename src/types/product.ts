export interface Product {
  id: string;
  name: string;
  price: number;
  category: string;
  image: string;
  description: string;
  taste?: string;
  type?: string;
}

export type CartItem = Product & {
  quantity: number;
};
