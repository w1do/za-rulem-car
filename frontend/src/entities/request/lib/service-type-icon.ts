import { Fuel, Wrench } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export function serviceTypeIcon(serviceType: string): LucideIcon {
  return serviceType.includes('fuel') ? Fuel : Wrench;
}
