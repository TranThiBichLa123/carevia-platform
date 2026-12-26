package com.carevia.chat.repository;

import com.carevia.chat.entity.CannedReplyEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CannedReplyRepository extends JpaRepository<CannedReplyEntity, Long> {

    List<CannedReplyEntity> findByBrand_IdOrderByCreatedAtDesc(Long brandId);
}
