package com.carevia.payment.repository;

import com.carevia.payment.entity.PaymentTransaction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PaymentTransactionRepository extends JpaRepository<PaymentTransaction, Long> {
    Optional<PaymentTransaction> findByExternalTransactionId(String externalTransactionId);
    Optional<PaymentTransaction> findTopByOrderIdOrderByTransactionAtDesc(Long orderId);
    List<PaymentTransaction> findByOrderId(Long orderId);
}
