import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function getRiskColor(risk: string): string {
  switch (risk) {
    case 'critical': return 'text-red-700 bg-red-50 border-red-200';
    case 'high': return 'text-orange-700 bg-orange-50 border-orange-200';
    case 'medium': return 'text-yellow-700 bg-yellow-50 border-yellow-200';
    case 'low': return 'text-green-700 bg-green-50 border-green-200';
    default: return 'text-gray-700 bg-gray-50 border-gray-200';
  }
}

export function getStatusColor(status: string): string {
  switch (status) {
    case 'compliant':
    case 'active':
    case 'completed':
      return 'text-green-700 bg-green-50 border-green-200';
    case 'non-compliant':
    case 'overdue':
    case 'expired':
      return 'text-red-700 bg-red-50 border-red-200';
    case 'in-review':
    case 'in-progress':
    case 'draft':
      return 'text-blue-700 bg-blue-50 border-blue-200';
    case 'pending':
    case 'scheduled':
      return 'text-yellow-700 bg-yellow-50 border-yellow-200';
    case 'archived':
      return 'text-gray-500 bg-gray-50 border-gray-200';
    default:
      return 'text-gray-700 bg-gray-50 border-gray-200';
  }
}
