import { createContext, useContext, useState } from 'react';
import type { Industry } from '../lib/tierConfig';

interface CustomerContextValue {
  industry: Industry;
  setIndustry: (ind: Industry) => void;
}

const CustomerContext = createContext<CustomerContextValue>({
  industry: 'finance',
  setIndustry: () => {},
});

export function CustomerProvider({ children }: { children: React.ReactNode }) {
  const [industry, setIndustry] = useState<Industry>('finance');

  return (
    <CustomerContext.Provider value={{ industry, setIndustry }}>
      {children}
    </CustomerContext.Provider>
  );
}

export function useCustomer() {
  return useContext(CustomerContext);
}
