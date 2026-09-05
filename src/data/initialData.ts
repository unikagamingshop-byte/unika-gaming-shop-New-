import { PaymentMethodItem } from '../types';

export const AVATAR_OPTIONS = [
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Oliver',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Bella',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Max',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Luna'
];

export const DEFAULT_PAYMENT_METHODS: PaymentMethodItem[] = [
  { id: 'bkash', name: 'bKash', number: '01410537867', numbers: ['01410537867'], rotationIntervalHours: 1, type: 'Personal (Send Money)', isActive: true },
  { id: 'nagad', name: 'Nagad', number: '01410537867', numbers: ['01410537867'], rotationIntervalHours: 1, type: 'Personal (Send Money)', isActive: true },
  { id: 'upay', name: 'Upay', number: '01410537867', numbers: ['01410537867'], rotationIntervalHours: 1, type: 'Personal (Send Money)', isActive: true }
];

export function getPaymentNumbersList(pm: PaymentMethodItem): string[] {
  if (pm.numbers && Array.isArray(pm.numbers) && pm.numbers.length > 0) {
    const cleaned = pm.numbers.map(n => String(n).trim()).filter(Boolean);
    if (cleaned.length > 0) return cleaned;
  }
  if (pm.number && String(pm.number).trim()) {
    return [String(pm.number).trim()];
  }
  return [];
}

export function getActivePaymentNumber(pm: PaymentMethodItem, nowTime: number = Date.now()): {
  activeNumber: string;
  allNumbers: string[];
  isRotating: boolean;
  rotationIntervalHours: number;
  currentIndex: number;
} {
  const allNumbers = getPaymentNumbersList(pm);
  const rotationIntervalHours = pm.rotationIntervalHours && pm.rotationIntervalHours > 0 ? pm.rotationIntervalHours : 1;
  
  if (allNumbers.length === 0) {
    return {
      activeNumber: pm.number || '',
      allNumbers: [],
      isRotating: false,
      rotationIntervalHours,
      currentIndex: 0
    };
  }

  if (allNumbers.length === 1) {
    return {
      activeNumber: allNumbers[0],
      allNumbers,
      isRotating: false,
      rotationIntervalHours,
      currentIndex: 0
    };
  }

  // Rotate based on time epoch in hours
  const hoursEpoch = Math.floor(nowTime / (1000 * 60 * 60 * rotationIntervalHours));
  const currentIndex = hoursEpoch % allNumbers.length;
  const activeNumber = allNumbers[currentIndex];

  return {
    activeNumber,
    allNumbers,
    isRotating: true,
    rotationIntervalHours,
    currentIndex
  };
}
