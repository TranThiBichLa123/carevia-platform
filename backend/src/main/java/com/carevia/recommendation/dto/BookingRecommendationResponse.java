package com.carevia.recommendation.dto;

import com.carevia.recommendation.model.TriangularFuzzyNumber;

import java.util.List;

public record BookingRecommendationResponse(
	String algorithm,
	String scenarioName,
	String serviceId,
	TriangularFuzzyNumber positiveIdealSolution,
	TriangularFuzzyNumber negativeIdealSolution,
	List<CriterionConfigurationResponse> criteria,
	List<RankedBookingOptionResponse> rankings
) {
}