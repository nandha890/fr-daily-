import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, Star, Shield, Zap, Sparkles } from 'lucide-react';
import { platformApi } from '../../../services/api';
import { Badge } from '../../../components/common/Badge';

export const SubscriptionsPage: React.FC = () => {
  const { data: plansResponse, isLoading } = useQuery({
    queryKey: ['platform-plans'],
    queryFn: () => platformApi.listPlans(),
  });

  const plans = plansResponse?.data?.data || [];

  const tierIcons = {
    FR_DAILY_ESSENTIAL: Shield,
    FR_DAILY_CORE: Star,
    FR_DAILY_PREMIUM: Zap,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Subscription Plans &amp; Tiers</h1>
        <p className="text-xs text-slate-500 mt-1">
          Configure FR DAILY subscription tiers, active module allocations, and commercial quotas.
        </p>
      </div>

      {isLoading ? (
        <div className="p-8 text-center text-xs text-slate-500">Loading subscription plans...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan) => {
            const Icon = (tierIcons as any)[plan.planCode] || Sparkles;
            const isPopular = plan.planCode === 'FR_DAILY_CORE';

            return (
              <div
                key={plan.id}
                className={`fr-card p-6 flex flex-col justify-between relative ${
                  isPopular ? 'border-2 border-emerald-500 shadow-md ring-4 ring-emerald-500/5' : ''
                }`}
              >
                {isPopular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="bg-emerald-600 text-white text-[10px] font-extrabold uppercase tracking-wider px-3 py-0.5 rounded-full shadow-sm">
                      Most Popular
                    </span>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="h-10 w-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-800">
                      <Icon className="h-5 w-5 text-emerald-600" />
                    </div>
                    <Badge variant={isPopular ? 'emerald' : 'slate'}>
                      Max {plan.maxEmployees} Employees
                    </Badge>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
                  <p className="text-xs text-slate-500 mt-1 min-h-[32px]">{plan.description}</p>

                  <div className="mt-4 pb-4 border-b border-slate-100">
                    <span className="text-3xl font-extrabold text-slate-900">${plan.priceMonthly}</span>
                    <span className="text-xs text-slate-500"> / month</span>
                    <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">
                      Or ${plan.priceYearly}/year (Save 18%)
                    </p>
                  </div>

                  <div className="mt-4 space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Included Modules ({plan.includedModules.length})
                    </p>
                    <ul className="space-y-1.5 text-xs text-slate-600">
                      {plan.includedModules.map((mod) => (
                        <li key={mod} className="flex items-center gap-2">
                          <Check className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                          <span className="capitalize">{mod.toLowerCase().replace(/_/g, ' ')}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100">
                  <span className="text-xs font-semibold text-slate-400 block text-center">
                    Plan Code: <code className="text-slate-700">{plan.planCode}</code>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

