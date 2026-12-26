package com.carevia.auth.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import com.carevia.user.entity.Account;
import com.carevia.auth.entity.RefreshToken;

import java.time.Instant;
import java.util.Optional;

@Repository
public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long>, JpaSpecificationExecutor<RefreshToken> {

    Optional<RefreshToken> findByAccountAndRevokedFalse(Account account);
    Optional<RefreshToken> findByTokenHash(String tokenHash);

    @Transactional
    void deleteAllByExpiresAtBefore(Instant time);
}

