export interface Address {
  streetNumber: string;
  unit?: string;
  streetName: string;
  city: string;
  province: string;
  postalCode: string;
  country: string;
}

export interface BusinessHours {
  open?: string;
  close?: string;
  closed?: boolean;
}

export interface Salon {
  salonId: string;
  name: string;
  address: Address;
  businessHours: Record<string, BusinessHours>;
}
