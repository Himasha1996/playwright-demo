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
  brand: { id: string; name: string };
  category: { id: string; name: string };
}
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
