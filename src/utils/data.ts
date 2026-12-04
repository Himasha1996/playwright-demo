import { randomUUID } from 'node:crypto';

/** Short unique id per call, so parallel runs and retries never collide on test data. */
export const uid = (): string => randomUUID().slice(0, 8);

export interface NewCustomer {
  first_name: string;
  last_name: string;
  address: { street: string; house_number: string; city: string; state: string; country: string; postal_code: string };
  phone: string;
  dob: string;
  email: string;
  password: string;
}

/**
 * Billing address used at checkout. The API validates that postcode, city and state belong
 * together, so checkout lets the app's postcode lookup fill street/city/state and only falls
 * back to these values if the lookup returns nothing.
 */
export const BILLING_ADDRESS = {
  country: 'NL',
  postal_code: '3511 AB',
  house_number: '42',
  street: 'Oudegracht',
  city: 'Utrecht',
  state: 'Utrecht',
};

export function buildCustomer(overrides: Partial<NewCustomer> = {}): NewCustomer {
  const id = uid();
  return {
    first_name: 'Auto',
    last_name: `Test${id}`.slice(0, 20),
    address: {
      street: 'Galle Road',
      house_number: '42',
      city: 'Colombo',
      state: 'Western',
      country: 'LK',
      postal_code: '00300',
    },
    phone: '0771234567',
    dob: '1990-05-15',
    email: `pw.auto.${id}@example.com`,
    password: `Pw!${id}Aa9#x`,
    ...overrides,
  };
}
