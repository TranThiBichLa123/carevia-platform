package com.carevia.recommendation.dto;

import com.carevia.recommendation.model.TriangularFuzzyNumber;

public record CriterionConfigurationResponse(
	String id,
	String name,
	CriterionPreference preference,
	TriangularFuzzyNumber weight
) {
}