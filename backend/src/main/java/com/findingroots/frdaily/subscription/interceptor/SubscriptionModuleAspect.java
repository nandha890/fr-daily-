package com.findingroots.frdaily.subscription.interceptor;

import com.findingroots.frdaily.subscription.annotation.RequiresModule;
import com.findingroots.frdaily.subscription.domain.ModuleType;
import com.findingroots.frdaily.subscription.exception.ModuleNotSubscribedException;
import com.findingroots.frdaily.subscription.service.SubscriptionService;
import com.findingroots.frdaily.tenant.TenantContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.JoinPoint;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.annotation.Before;
import org.aspectj.lang.reflect.MethodSignature;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.lang.reflect.Method;

@Slf4j
@Aspect
@Component
@Order(10)
@RequiredArgsConstructor
public class SubscriptionModuleAspect {

    private final SubscriptionService subscriptionService;

    @Before("@within(com.findingroots.frdaily.subscription.annotation.RequiresModule) || @annotation(com.findingroots.frdaily.subscription.annotation.RequiresModule)")
    public void checkModuleSubscription(JoinPoint joinPoint) {
        RequiresModule annotation = extractAnnotation(joinPoint);
        if (annotation == null) return;

        ModuleType requiredModule = annotation.value();
        String tenantId = TenantContext.getTenantId();

        // Platform users have access to all modules
        if (TenantContext.isPlatformTenant()) {
            return;
        }

        boolean enabled = subscriptionService.isModuleEnabledForTenant(tenantId, requiredModule);
        if (!enabled) {
            log.warn("Subscription gating blocked request: Tenant [{}] does not have module [{}] enabled",
                    tenantId, requiredModule);
            throw new ModuleNotSubscribedException(requiredModule, determineTierForModule(requiredModule));
        }
    }

    private RequiresModule extractAnnotation(JoinPoint joinPoint) {
        MethodSignature signature = (MethodSignature) joinPoint.getSignature();
        Method method = signature.getMethod();
        RequiresModule annotation = method.getAnnotation(RequiresModule.class);
        if (annotation != null) {
            return annotation;
        }
        return method.getDeclaringClass().getAnnotation(RequiresModule.class);
    }

    private String determineTierForModule(ModuleType module) {
        return switch (module) {
            case TRAIN_ACCELERATE, PROGRESS, EXIT_ALUMNI -> "FR DAILY Premium";
            case TASK_MANAGEMENT, PERFORMANCE, PAYROLL, HIRING, ONBOARDING, PEOPLE -> "FR DAILY Core";
            default -> "FR DAILY Essential";
        };
    }
}

