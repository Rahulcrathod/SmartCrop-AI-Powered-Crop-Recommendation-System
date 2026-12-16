"""
Explainable AI (XAI) Engine for SmartCrop.
Computes exact Random Forest decision-path feature contributions (Saabas method across
all trees in the trained RandomForestClassifier) plus empirical training-data envelope
comparisons (p10 - p90) without fabricating explanations or claiming causation.
"""

from typing import Any
import numpy as np


def compute_rf_tree_path_contributions(clf, x_row: np.ndarray, target_class_idx: int, feature_names: list[str]) -> dict[str, float]:
    """
    Computes exact local feature contributions by tracing the decision path from root to leaf
    across every decision tree in the RandomForestClassifier (Saabas / tree-path attribution).
    """
    total_contribs = np.zeros(len(feature_names), dtype=np.float64)
    n_trees = len(clf.estimators_)

    for tree in clf.estimators_:
        t = tree.tree_
        node_indicator = tree.decision_path(x_row)
        node_indices = node_indicator.indices

        # Compute class probability at each node along the path
        values = t.value  # shape: (n_nodes, 1, n_classes)
        for step_idx in range(len(node_indices) - 1):
            parent = node_indices[step_idx]
            child = node_indices[step_idx + 1]
            feat_idx = t.feature[parent]
            if feat_idx < 0:
                continue

            parent_counts = values[parent][0]
            child_counts = values[child][0]
            p_sum = parent_counts.sum()
            c_sum = child_counts.sum()
            if p_sum <= 0 or c_sum <= 0:
                continue

            p_prob = float(parent_counts[target_class_idx] / p_sum)
            c_prob = float(child_counts[target_class_idx] / c_sum)
            total_contribs[feat_idx] += (c_prob - p_prob)

    avg_contribs = total_contribs / max(n_trees, 1)
    return {
        feat: round(float(val), 4)
        for feat, val in zip(feature_names, avg_contribs)
    }


def build_xai_explanation(
    clf,
    x_df,
    feature_names: list[str],
    top_crop: str,
    top_class_idx: int,
    top_confidence: float,
    top_3: list[dict[str, Any]],
    crop_stats: dict[str, Any],
    global_importance: dict[str, float],
) -> dict[str, Any]:
    x_row = x_df.to_numpy(dtype=np.float64)
    local_contribs = compute_rf_tree_path_contributions(clf, x_row, top_class_idx, feature_names)
    crop_profile = crop_stats.get(top_crop, {})

    feature_details = []
    positive_drivers = []
    attention_notes = []

    for feat in feature_names:
        val = round(float(x_df[feat].iloc[0]), 2)
        f_stats = crop_profile.get(feat, {})
        p10 = f_stats.get("p10")
        p90 = f_stats.get("p90")
        median = f_stats.get("median")
        local_delta = local_contribs.get(feat, 0.0)
        g_imp = global_importance.get(feat, 0.0)

        if p10 is not None and p90 is not None:
            if p10 <= val <= p90:
                alignment = "within_typical_range"
            elif val < p10:
                alignment = "below_typical_range"
            else:
                alignment = "above_typical_range"
        else:
            alignment = "unknown"

        feature_details.append({
            "feature": feat,
            "input_value": val,
            "typical_range_p10_p90": [p10, p90] if p10 is not None else None,
            "typical_median": median,
            "alignment": alignment,
            "local_contribution": local_delta,
            "global_importance": g_imp,
        })

        if local_delta > 0.01:
            positive_drivers.append((feat, local_delta, val, p10, p90))
        elif alignment in ("below_typical_range", "above_typical_range"):
            attention_notes.append((feat, alignment, val, p10, p90))

    feature_details_sorted = sorted(
        feature_details, key=lambda d: abs(d["local_contribution"]), reverse=True
    )
    top_driver = feature_details_sorted[0]["feature"]

    # Plain-language summary avoiding causal overclaims (states model associations & range alignments)
    positive_drivers.sort(key=lambda item: item[1], reverse=True)
    driver_phrases = [
        f"{feat} ({val}, tree contribution {delta:+.3f})"
        for feat, delta, val, _, _ in positive_drivers[:3]
    ]
    drivers_text = ", ".join(driver_phrases) if driver_phrases else f"{top_driver}"

    runner_up_text = ""
    if len(top_3) > 1:
        runner_up_text = f" The second closest option was {top_3[1]['crop'].title()} ({top_3[1]['confidence_percent']}%)."

    summary = (
        f"Based on the trained Random Forest model, {top_crop.title()} had the highest predicted match "
        f"({round(top_confidence * 100, 1)}%). In the model's decision paths, {drivers_text} showed the strongest "
        f"positive association with {top_crop.title()} patterns in the training data.{runner_up_text} "
        f"Note: feature contributions reflect statistical patterns learned by the model rather than proven biological causation."
    )

    simple_points = []
    for item in feature_details_sorted:
        feat = item["feature"]
        val = item["input_value"]
        rng = item["typical_range_p10_p90"]
        delta = item["local_contribution"]
        align = item["alignment"]
        if rng:
            if align == "within_typical_range":
                simple_points.append(
                    f"{feat}: {val} falls within the typical {top_crop.title()} training range ({rng[0]} - {rng[1]}), contributing {delta:+.3f} to model probability."
                )
            elif align == "below_typical_range":
                simple_points.append(
                    f"{feat}: {val} is lower than the typical {top_crop.title()} range ({rng[0]} - {rng[1]}) (model contribution {delta:+.3f})."
                )
            else:
                simple_points.append(
                    f"{feat}: {val} is higher than the typical {top_crop.title()} range ({rng[0]} - {rng[1]}) (model contribution {delta:+.3f})."
                )

    return {
        "method": "RandomForest Tree-Path Feature Contribution + Empirical Range Alignment",
        "top_driving_feature": top_driver,
        "summary": summary,
        "simple_points": simple_points,
        "feature_contributions": feature_details_sorted,
        "global_feature_importance": global_importance,
    }
