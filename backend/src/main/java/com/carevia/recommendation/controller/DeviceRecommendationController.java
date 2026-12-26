package com.carevia.recommendation.controller;

import com.carevia.recommendation.service.FuzzyTopsisService;
import com.carevia.recommendation.dto.DeviceRecommendationRequest;
import com.carevia.recommendation.dto.DeviceRecommendationResponse;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/recommendations/devices/fuzzy-topsis")
@Tag(name = "Device Recommendation", description = "APIs for recommending devices using Fuzzy Topsis method")

public class DeviceRecommendationController {

	private final FuzzyTopsisService fuzzyTopsisService;

	public DeviceRecommendationController(FuzzyTopsisService fuzzyTopsisService) {
		this.fuzzyTopsisService = fuzzyTopsisService;
	}

	@PostMapping("/rank")
	public ResponseEntity<DeviceRecommendationResponse> rankDeviceOptions(
		@Valid @RequestBody DeviceRecommendationRequest request
	) {
		return ResponseEntity.ok(fuzzyTopsisService.rankDeviceOptions(request));
	}
}
