import { create } from 'zustand';
import { format, subMonths } from 'date-fns';

interface FilterState {
  dateFrom: string;
  dateTo: string;
  propertyType: string;
  lga: string;
  suburb: string;
  setFilter: (key: 'dateFrom' | 'dateTo' | 'propertyType' | 'lga' | 'suburb', value: string) => void;
  resetFilters: () => void;
}

const defaultDateFrom = format(subMonths(new Date(), 12), 'yyyy-MM-dd');
const defaultDateTo = format(new Date(), 'yyyy-MM-dd');

export const useFilters = create<FilterState>((set) => ({
  dateFrom: defaultDateFrom,
  dateTo: defaultDateTo,
  propertyType: '',
  lga: '',
  suburb: '',
  setFilter: (key, value) => set({ [key]: value }),
  resetFilters: () => set({ dateFrom: defaultDateFrom, dateTo: defaultDateTo, propertyType: '', lga: '', suburb: '' }),
}));
