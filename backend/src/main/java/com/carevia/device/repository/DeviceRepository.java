package com.carevia.device.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import com.carevia.device.entity.Device;
import com.carevia.shared.constant.DeviceStatus;

import java.util.List;
import java.util.Optional;

@Repository
public interface DeviceRepository extends JpaRepository<Device, Long>, JpaSpecificationExecutor<Device> {
    Optional<Device> findBySlug(String slug);

    Page<Device> findByStatus(DeviceStatus status, Pageable pageable);

    Page<Device> findByCategoryId(Long categoryId, Pageable pageable);

    Page<Device> findByBrandId(Long brandId, Pageable pageable);

    @Query("SELECT d FROM Device d WHERE d.status = 'AVAILABLE' AND d.deletedAt IS NULL")
    Page<Device> findAllAvailable(Pageable pageable);

    @Query("SELECT d FROM Device d WHERE LOWER(d.name) LIKE LOWER(CONCAT('%', :keyword, '%')) OR LOWER(d.description) LIKE LOWER(CONCAT('%', :keyword, '%'))")
    Page<Device> searchByKeyword(@Param("keyword") String keyword, Pageable pageable);

    @Query("""
            SELECT d FROM Device d
            WHERE LOWER(d.skinType) LIKE LOWER(CONCAT('%', :skinType, '%'))
            AND d.status = com.carevia.shared.constant.DeviceStatus.AVAILABLE
            AND d.deletedAt IS NULL
            AND d.stock > 0
            """)
    List<Device> findBySkinType(@Param("skinType") String skinType);

    @Query("SELECT d FROM Device d WHERE d.isBookingAvailable = true AND d.status = 'AVAILABLE'")
    List<Device> findBookableDevices();

    @Query("SELECT d FROM Device d WHERE d.status = 'AVAILABLE' ORDER BY d.viewCount DESC")
    List<Device> findPopularDevices(Pageable pageable);

    @Query("SELECT d FROM Device d WHERE d.status = 'AVAILABLE' ORDER BY d.sold DESC")
    List<Device> findBestSellingDevices(Pageable pageable);

    @Query("SELECT d FROM Device d WHERE d.category.id = :categoryId AND d.id != :deviceId AND d.status = 'AVAILABLE'")
    List<Device> findSimilarDevices(@Param("categoryId") Long categoryId, @Param("deviceId") Long deviceId,
            Pageable pageable);

    boolean existsBySlug(String slug);

    @Query("SELECT DISTINCT d.skinType FROM Device d WHERE d.skinType IS NOT NULL AND d.skinType <> '' AND d.status = 'AVAILABLE' AND d.deletedAt IS NULL ORDER BY d.skinType ASC")
    List<String> findDistinctSkinTypes();

    @Query("SELECT d.brand.id, MAX(d.discountPercentage) FROM Device d WHERE d.brand IS NOT NULL AND d.status = 'AVAILABLE' AND d.deletedAt IS NULL GROUP BY d.brand.id")
    List<Object[]> findMaxDiscountPerBrand();

    @Query("SELECT COUNT(d) FROM Device d WHERE d.deletedAt IS NULL AND d.status <> com.carevia.shared.constant.DeviceStatus.INACTIVE AND d.stock <= :threshold")
    long countLowStockDevices(@Param("threshold") Integer threshold);

    @Query("SELECT COUNT(d) FROM Device d WHERE d.deletedAt IS NULL AND d.status = com.carevia.shared.constant.DeviceStatus.MAINTENANCE")
    long countDevicesInMaintenance();
}
