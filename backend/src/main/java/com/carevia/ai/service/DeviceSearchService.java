package com.carevia.ai.service;

import com.carevia.device.entity.Device;
import com.carevia.device.repository.DeviceRepository;
import com.carevia.shared.constant.DeviceStatus;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;

@Service
public class DeviceSearchService {

        private final DeviceRepository deviceRepository;

        public DeviceSearchService(DeviceRepository deviceRepository) {
                this.deviceRepository = deviceRepository;
        }

        public List<Device> search(DeviceSearchCriteria criteria) {

                Specification<Device> spec = Specification
                                .where(notDeleted())
                                .and(hasStatus(DeviceStatus.AVAILABLE))
                                .and(inStock())
                                .and(hasSkinType(criteria.getSkinType()))
                                .and(hasSkinConcern(criteria.getSkinConcern()))
                                .and(hasBrand(criteria.getBrand()))
                                .and(hasKeyword(criteria.getKeyword()))
                                .and(hasMinPrice(criteria.getMinPrice()))
                                .and(hasMaxPrice(criteria.getMaxPrice()));

                List<Device> devices = deviceRepository.findAll(spec);

                sortDevices(devices, criteria.getSort());

                // Không gửi quá nhiều dữ liệu cho Gemini
                return devices.stream()
                                .limit(5)
                                .toList();
        }

        private Specification<Device> hasKeyword(String keyword) {

                if (keyword == null || keyword.isBlank()) {
                        return null;
                }

                return (root, query, cb) -> {

                        String pattern = "%" + keyword.toLowerCase() + "%";

                        return cb.or(
                                        cb.like(
                                                        cb.lower(root.get("name")),
                                                        pattern),
                                        cb.like(
                                                        cb.lower(root.get("description")),
                                                        pattern));
                };
        }

        private Specification<Device> notDeleted() {
                return (root, query, cb) -> cb.isNull(root.get("deletedAt"));
        }

        private Specification<Device> hasStatus(DeviceStatus status) {
                return (root, query, cb) -> cb.equal(root.get("status"), status);
        }

        private Specification<Device> inStock() {
                return (root, query, cb) -> cb.greaterThan(root.get("stock"), 0);
        }

        private Specification<Device> hasSkinType(String skinType) {

                if (skinType == null || skinType.isBlank()) {
                        return null;
                }

                return (root, query, cb) -> cb.like(
                                cb.lower(root.get("skinType")),
                                "%" + skinType.toLowerCase() + "%");
        }

        private Specification<Device> hasSkinConcern(String concern) {

                if (concern == null || concern.isBlank()) {
                        return null;
                }

                return (root, query, cb) -> cb.like(
                                cb.lower(root.get("skinConcerns")),
                                "%" + concern.toLowerCase() + "%");
        }

        private Specification<Device> hasBrand(String brand) {

                if (brand == null || brand.isBlank()) {
                        return null;
                }

                return (root, query, cb) -> cb.like(
                                cb.lower(root.get("brand").get("name")),
                                "%" + brand.toLowerCase() + "%");
        }

        private Specification<Device> hasMinPrice(BigDecimal minPrice) {

                if (minPrice == null) {
                        return null;
                }

                return (root, query, cb) -> cb.greaterThanOrEqualTo(
                                root.get("price"),
                                minPrice);
        }

        private Specification<Device> hasMaxPrice(BigDecimal maxPrice) {

                if (maxPrice == null) {
                        return null;
                }

                return (root, query, cb) -> cb.lessThanOrEqualTo(
                                root.get("price"),
                                maxPrice);
        }

        private void sortDevices(
                        List<Device> devices,
                        DeviceSearchCriteria.SortType sort) {

                if (sort == null) {
                        return;
                }

                switch (sort) {

                        case PRICE_ASC ->
                                devices.sort(
                                                (a, b) -> a.getPrice().compareTo(b.getPrice()));

                        case PRICE_DESC ->
                                devices.sort(
                                                (a, b) -> b.getPrice().compareTo(a.getPrice()));

                        case RATING_DESC ->
                                devices.sort(
                                                (a, b) -> Double.compare(
                                                                b.getAverageRating(),
                                                                a.getAverageRating()));

                        case POPULAR ->
                                devices.sort(
                                                (a, b) -> Long.compare(
                                                                b.getViewCount(),
                                                                a.getViewCount()));
                }
        }
}