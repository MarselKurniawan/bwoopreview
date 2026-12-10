import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { QUICK_ACTIONS, QuickActionId } from '@/lib/quickActions';
import { ChevronRight } from '@/lib/icons';
import { useAuth } from '@/hooks/useAuth';
import DailyCheckinDialog from './DailyCheckinDialog';
import SpinWheelDialog from './SpinWheelDialog';
import CouponDialog from './CouponDialog';
import RechargeDialog from './RechargeDialog';
import WithdrawDialog from './WithdrawDialog';
import DownloadAppDialog from './DownloadAppDialog';
import CustomerServiceDialog from './CustomerServiceDialog';
import CompanyProfileDialog from './CompanyProfileDialog';

export default function QuickActionGrid() {
  const [active, setActive] = useState<QuickActionId | null>(null);
  const { refreshProfile, profile } = useAuth();
  const navigate = useNavigate();
  const close = (open: boolean) => { if (!open) setActive(null); };
  return <>
    <div className="grid grid-cols-2 gap-2.5" data-testid="quick-actions">
      {QUICK_ACTIONS.map(item => <button key={item.id} onClick={() => item.id === 'referral' ? navigate('/team') : setActive(item.id)} className="flex items-center gap-3 rounded-2xl bg-card p-3 text-left shadow-card transition-transform hover:-translate-y-0.5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary"><item.icon className="h-5 w-5" /></span>
        <span className="min-w-0 flex-1 text-[13px] leading-tight text-foreground">{item.label}</span><ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
      </button>)}
    </div>
    <DailyCheckinDialog open={active === 'checkin'} onOpenChange={close} onSuccess={refreshProfile} />
    <SpinWheelDialog open={active === 'spin'} onOpenChange={close} onSuccess={refreshProfile} />
    <CouponDialog open={active === 'coupon'} onOpenChange={close} onSuccess={refreshProfile} />
    <RechargeDialog open={active === 'recharge'} onOpenChange={close} onSuccess={refreshProfile} />
    <WithdrawDialog balance={profile?.balance || 0} open={active === 'withdraw'} onOpenChange={close} onSuccess={refreshProfile} />
    <DownloadAppDialog open={active === 'download'} onOpenChange={close} />
    <CustomerServiceDialog open={active === 'support'} onOpenChange={close} />
    <CompanyProfileDialog open={active === 'company'} onOpenChange={close} />
  </>;
}
