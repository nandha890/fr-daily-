package com.findingroots.frdaily.security.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.HashSet;
import java.util.Set;

@Getter
@Builder
@AllArgsConstructor
public class UserPrincipal implements UserDetails {

    private static final long serialVersionUID = 1L;

    private final String id;
    private final String email;
    private final String phone;
    private final String password;
    private final String tenantId;
    private final String employeeId;
    private final String fullName;
    private final Set<Role> roles;
    private final boolean enabled;

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        Set<GrantedAuthority> authorities = new HashSet<>();
        if (roles != null) {
            for (Role role : roles) {
                authorities.add(new SimpleGrantedAuthority("ROLE_" + role.name()));
                Set<Permission> permissions = RolePermissionMapping.getPermissions(role);
                for (Permission perm : permissions) {
                    authorities.add(new SimpleGrantedAuthority("PERM_" + perm.name()));
                }
            }
        }
        return authorities;
    }

    public boolean isPlatformUser() {
        return roles != null && roles.stream().anyMatch(Role::isPlatformRole);
    }

    public boolean isClientUser() {
        return roles != null && roles.stream().anyMatch(Role::isClientRole);
    }

    public boolean isEmployeeOnly() {
        return roles != null && roles.size() == 1 && (roles.contains(Role.CLIENT_EMPLOYEE) || roles.contains(Role.FR_EMPLOYEE));
    }

    public boolean hasRole(Role role) {
        return roles != null && roles.contains(role);
    }

    public boolean hasPermission(Permission permission) {
        if (roles == null) return false;
        return roles.stream().anyMatch(role -> RolePermissionMapping.hasPermission(role, permission));
    }

    @Override
    public String getUsername() {
        return email != null ? email : phone;
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return enabled;
    }
}

