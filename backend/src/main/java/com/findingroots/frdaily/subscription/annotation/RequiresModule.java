package com.findingroots.frdaily.subscription.annotation;

import com.findingroots.frdaily.subscription.domain.ModuleType;

import java.lang.annotation.*;

@Target({ElementType.METHOD, ElementType.TYPE})
@Retention(RetentionPolicy.RUNTIME)
@Documented
public @interface RequiresModule {
    ModuleType value();
}

