package com.carevia.voucher.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;
import com.carevia.voucher.entity.Voucher;
import com.carevia.shared.constant.VoucherStatus;

import org.springframework.data.domain.Pageable;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public interface VoucherRepository extends JpaRepository<Voucher, Long>, JpaSpecificationExecutor<Voucher> {
    Optional<Voucher> findByCode(String code);

    List<Voucher> findByStatus(VoucherStatus status);

    boolean existsByCode(String code);

    List<Voucher> findByApplicableDeviceId(Long deviceId);

    @org.springframework.data.jpa.repository.Query("SELECT COUNT(v) FROM Voucher v WHERE v.status = com.carevia.shared.constant.VoucherStatus.ACTIVE AND v.endDate BETWEEN :now AND :threshold")
    long countExpiringBetween(@org.springframework.data.repository.query.Param("now") Instant now,
            @org.springframework.data.repository.query.Param("threshold") Instant threshold);

    @org.springframework.data.jpa.repository.Query("SELECT v FROM Voucher v WHERE v.status = com.carevia.shared.constant.VoucherStatus.ACTIVE AND v.endDate BETWEEN :now AND :threshold ORDER BY v.endDate ASC")
    List<Voucher> findExpiringBetween(@org.springframework.data.repository.query.Param("now") Instant now,
            @org.springframework.data.repository.query.Param("threshold") Instant threshold,
            Pageable pageable);

    // Tìm các voucher đang active và chưa quá hạn (endDate >= thời gian hiện tại)
    List<Voucher> findByStatusAndEndDateAfter(VoucherStatus status, Instant now);

    // Voucher còn hiệu lực mà brand có thể gửi trong chat: voucher toàn sàn hoặc gắn với sản phẩm của brand
    // LEFT JOIN tường minh để không loại mất voucher toàn sàn (applicableDevice = null)
    @org.springframework.data.jpa.repository.Query("""
            SELECT v FROM Voucher v
            LEFT JOIN v.applicableDevice d
            WHERE v.deletedAt IS NULL
              AND v.status = com.carevia.shared.constant.VoucherStatus.ACTIVE
              AND v.startDate <= :now
              AND v.endDate > :now
              AND COALESCE(v.usedQuantity, 0) < v.totalQuantity
              AND (d IS NULL OR d.brand.id = :brandId)
            ORDER BY v.endDate ASC
            """)
    List<Voucher> findSendableForBrand(
            @org.springframework.data.repository.query.Param("brandId") Long brandId,
            @org.springframework.data.repository.query.Param("now") Instant now);

}
