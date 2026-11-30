
package com.zidio.keystones.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.zidio.keystones.entity.UserAuth;

public interface UserAuthRepo
        extends JpaRepository<UserAuth, Long> {

    Optional<UserAuth> findByEmail(String email);

    Optional<UserAuth> findByResetToken(String token);

    boolean existsByEmail(String email);
}
