package com.carevia.recommendation.dto;

import com.carevia.recommendation.model.TriangularFuzzyNumber;

import java.util.List;

public record DeviceRecommendationResponse(
	String algorithm,
	String scenarioName,
	TriangularFuzzyNumber positiveIdeal,
	TriangularFuzzyNumber negativeIdeal,
	List<CriterionConfigurationResponse> criteria,
	List<RankedDeviceOptionResponse> rankings
) {
}
