package com.findingroots.frdaily.subscription.exception;

import com.findingroots.frdaily.subscription.domain.ModuleType;
import lombok.Getter;

@Getter
public class ModuleNotSubscribedException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    private final ModuleType moduleType;
    private final String requiredPlanTier;

    public ModuleNotSubscribedException(ModuleType moduleType, String requiredPlanTier) {
        super(String.format("Module [%s] is not included in your organization's subscription plan. Upgrade to [%s] to unlock.",
                moduleType.getDisplayName(), requiredPlanTier));
        this.moduleType = moduleType;
        this.requiredPlanTier = requiredPlanTier;
    }
}

