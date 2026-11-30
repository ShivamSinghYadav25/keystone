package com.zidio.keystones.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import com.zidio.keystones.entity.UserAuth;
import com.zidio.keystones.enums.Role;

/**
 * Small helper around SecurityContextHolder so services can read the caller
 * without repeating the null checks.
 */
public final class SecurityUtils {

    private SecurityUtils() {
    }

    /**
     * @return the authenticated UserAuth principal, or null when the request
     *         is anonymous.
     */
    public static UserAuth currentUser() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null || !authentication.isAuthenticated()) {
            return null;
        }

        Object principal = authentication.getPrincipal();

        if (principal instanceof UserAuth userAuth) {
            return userAuth;
        }

        return null;
    }

    /**
     * @return the caller email, falling back to the authentication name and
     *         finally to "system" for internal/scheduled flows.
     */
    public static String currentUserEmail() {

        UserAuth user = currentUser();

        if (user != null && user.getEmail() != null && !user.getEmail().isBlank()) {
            return user.getEmail();
        }

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication != null
                && authentication.isAuthenticated()
                && authentication.getName() != null
                && !"anonymousUser".equals(authentication.getName())) {

            return authentication.getName();
        }

        return "system";
    }

    /**
     * @return the caller role or null when the request is anonymous.
     */
    public static Role currentRole() {

        UserAuth user = currentUser();

        return user == null ? null : user.getRole();
    }

    public static boolean isAdmin() {
        return Role.ADMIN.equals(currentRole());
    }

    public static boolean isCustomer() {
        return Role.CUSTOMER.equals(currentRole());
    }

    public static boolean isTechnician() {
        return Role.TECHNICIAN.equals(currentRole());
    }
}
