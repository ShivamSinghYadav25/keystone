
package com.zidio.keystones.security;

import java.nio.charset.StandardCharsets;
import java.util.Collection;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.zidio.keystones.entity.UserAuth;
import com.zidio.keystones.enums.Permission;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.security.Keys;

@Component
public class JWTTokenUtil {

    private final SecretKey key;
    private final long validToken;

    public JWTTokenUtil(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.expiration-ms:43200000}") long validToken) {

        if (secret == null ||
                secret.getBytes(StandardCharsets.UTF_8).length < 32) {

            throw new IllegalStateException(
                    "JWT secret must contain at least 32 bytes"
            );
        }

        this.key = Keys.hmacShaKeyFor(
                secret.getBytes(StandardCharsets.UTF_8)
        );

        this.validToken = validToken;
    }

    // ================= GENERATE TOKEN =================

    public String generateToken(UserAuth user) {

        if (user.getRole() == null) {
            throw new IllegalArgumentException(
                    "User role cannot be null"
            );
        }

        Map<String, Object> claims = new HashMap<>();

        claims.put("role", user.getRole().name());

        Set<Permission> permissions =
                RoleBasedPermission.getRoleBasedPermission()
                        .get(user.getRole());

        if (permissions != null) {
            claims.put(
                    "permissions",
                    permissions.stream()
                            .map(Enum::name)
                            .collect(Collectors.toSet())
            );
        }

        Date now = new Date();

        Date expiry = new Date(now.getTime() + validToken);

        return Jwts.builder()
                .claims(claims)
                .subject(user.getEmail())
                .issuedAt(now)
                .expiration(expiry)
                .signWith(key)
                .compact();
    }

    // ================= VALIDATE TOKEN =================

    public boolean validateToken(String token) {

        if (token == null || token.isBlank()) {
            return false;
        }

        try {
            Jwts.parser()
                    .verifyWith(key)
                    .build()
                    .parseSignedClaims(token);

            return true;

        } catch (JwtException | IllegalArgumentException e) {
            return false;
        }
    }

    // ================= GET CLAIMS =================

    public Claims getClaims(String token) {

        return Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    // ================= GET EMAIL =================

    public String getEmailFromToken(String token) {

        return getClaims(token).getSubject();
    }

    // ================= GET ROLE =================

    public String getRoleFromToken(String token) {

        return getClaims(token).get("role", String.class);
    }

    // ================= GET PERMISSIONS =================

    public Set<String> getPermissionsFromToken(String token) {

        Object permissionClaim =
                getClaims(token).get("permissions");

        if (!(permissionClaim instanceof Collection<?> permissions)) {
            return Set.of();
        }

        return permissions.stream()
                .filter(String.class::isInstance)
                .map(String.class::cast)
                .collect(Collectors.toUnmodifiableSet());
    }

    // ================= EXTRACT TOKEN =================

    public String extractToken(String header) {

        if (header != null &&
                header.startsWith("Bearer ") &&
                header.length() > 7) {

            return header.substring(7).trim();
        }

        return null;
    }

    // Backward compatibility with your existing service.
    // Update old callers to extractToken() and remove this later.
    @Deprecated
    public String exractToken(String header) {
        return extractToken(header);
    }
}
