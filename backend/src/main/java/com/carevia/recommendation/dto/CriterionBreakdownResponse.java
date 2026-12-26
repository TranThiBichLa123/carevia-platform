package com.carevia.recommendation.dto;

import com.carevia.recommendation.model.TriangularFuzzyNumber;

public record CriterionBreakdownResponse(
	String criterionId,
	String criterionName,
	TriangularFuzzyNumber rawScore,
	TriangularFuzzyNumber normalizedScore,
	TriangularFuzzyNumber weightedScore
) {
}