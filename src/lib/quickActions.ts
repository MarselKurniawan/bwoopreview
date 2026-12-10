import { CalendarCheck, RotateCw, Ticket, Share2, Wallet, ArrowUpFromLine, Download, Headphones, BookOpen } from '@/lib/icons';

// Both account surfaces render this ordered list through QuickActionGrid.
export const QUICK_ACTIONS = [
  { id: 'checkin', label: 'Check-in Harian', icon: CalendarCheck },
  { id: 'spin', label: 'Roda Hadiah', icon: RotateCw },
  { id: 'coupon', label: 'Kode Voucher', icon: Ticket },
  { id: 'referral', label: 'Undang Teman', icon: Share2 },
  { id: 'recharge', label: 'Deposit', icon: Wallet },
  { id: 'withdraw', label: 'Tarik Dana', icon: ArrowUpFromLine },
  { id: 'download', label: 'Unduh App', icon: Download },
  { id: 'support', label: 'Layanan', icon: Headphones },
  { id: 'company', label: 'Tentang Kami', icon: BookOpen },
] as const;
export type QuickActionId = typeof QUICK_ACTIONS[number]['id'];
