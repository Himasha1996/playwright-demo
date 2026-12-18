import { expect } from '@playwright/test';
import { ApiClient } from './ApiClient';
import { NewCustomer } from '../utils/data';

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  in_stock: boolean;
  is_rental: boolean;
  is_eco_friendly: boolean;
  co2_rating: string;
  brand: { id: string; name: string };
  category: { id: string; name: string };
}
export interface Category { id: string; name: string; slug: string; parent_id: string | null; sub_categories: Category[] }
export interface Brand { id: string; name: string; slug: string }

/** The price range the overview page sends with every listing request until the slider is moved. */
export const DEFAULT_PRICE_RANGE = { min: 1, max: 100 } as const;
export interface Page<T> { current_page: number; data: T[]; last_page: number; per_page: number; total: number }

/** Domain-level helpers for the Toolshop API, built on ApiClient. */
export class ToolshopApi {
  constructor(readonly client: ApiClient) {}

  async login(email: string, password: string): Promise<string> {
    const res = await this.client.post('/users/login', { data: { email, password } });
    expect(res.status(), `login as ${email}`).toBe(200);
    return (await res.json()).access_token;
  }

  async register(customer: NewCustomer): Promise<{ id: string; email: string }> {
    const res = await this.client.post('/users/register', { data: customer });
    expect(res.status(), `register ${customer.email}`).toBe(201);
    return res.json();
  }

  async products(params: Record<string, string | number> = {}): Promise<Page<Product>> {
    const res = await this.client.get('/products', { params });
    expect(res.status()).toBe(200);
    return res.json();
  }

  async product(id: string): Promise<Product> {
    const res = await this.client.get(`/products/${id}`);
    expect(res.status()).toBe(200);
    return res.json();
  }

  async categoryTree(): Promise<Category[]> {
    const res = await this.client.get('/categories/tree');
    expect(res.status()).toBe(200);
    return res.json();
  }

  /** A category (top-level or sub-category) by its exact name. */
  async category(name: string, parent?: string): Promise<Category> {
    const tree = await this.categoryTree();
    const parents = parent ? tree.filter((c) => c.name === parent) : tree;
    const match = [...parents, ...parents.flatMap((c) => c.sub_categories)].find((c) => c.name === name);
    expect(match, `category "${name}"`).toBeTruthy();
    return match!;
  }

  async brands(): Promise<Brand[]> {
    const res = await this.client.get('/brands');
    expect(res.status()).toBe(200);
    return res.json();
  }

  async brand(name: string): Promise<Brand> {
    const match = (await this.brands()).find((b) => b.name === name);
    expect(match, `brand "${name}"`).toBeTruthy();
    return match!;
  }

  /**
   * The product listing exactly as the overview page requests it: non-rental products,
   * the given price range (the page always sends one) and any other filters.
   */
  async listing(filters: { by_category?: string; by_brand?: string; eco_friendly?: boolean; q?: string; min?: number; max?: number; page?: number } = {}): Promise<Page<Product>> {
    const { min = DEFAULT_PRICE_RANGE.min, max = DEFAULT_PRICE_RANGE.max, eco_friendly, q, page = 1, ...rest } = filters;
    const params: Record<string, string | number> = { ...rest, page, is_rental: 'false', between: `price,${min},${max}` };
    if (eco_friendly) params.eco_friendly = 'true';
    if (q) params.q = q;
    return this.products(params);
  }

  /** First in-stock, non-rental product whose name matches. */
  async findProduct(name: string): Promise<Product> {
    const res = await this.client.get('/products/search', { params: { q: name } });
    expect(res.status()).toBe(200);
    const page: Page<Product> = await res.json();
    const match = page.data.find((p) => p.in_stock && !p.is_rental && p.name.toLowerCase().includes(name.toLowerCase()));
    expect(match, `an in-stock product named like "${name}"`).toBeTruthy();
    return match!;
  }

  async createCart(): Promise<string> {
    const res = await this.client.post('/carts');
    expect(res.status()).toBe(201);
    return (await res.json()).id;
  }

  async addToCart(cartId: string, productId: string, quantity: number): Promise<void> {
    const res = await this.client.post(`/carts/${cartId}`, { data: { product_id: productId, quantity } });
    expect(res.status()).toBe(200);
  }

  async deleteCart(cartId: string): Promise<void> {
    await this.client.delete(`/carts/${cartId}`);
  }
}
