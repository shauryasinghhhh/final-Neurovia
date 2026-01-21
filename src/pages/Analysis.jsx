import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

export default function Analysis() {
  const navigate = useNavigate();

  const graphs = [
    {
      title: "Individual-Level Cognitive Drift Distribution",
      description: "Histogram showing the distribution of drift scores across all 300 individuals.",
      image: "01_individual_drift_distribution.png",
    },
    {
      title: "Average Cognitive Drift by Age Group",
      description: "Bar chart showing how cognitive drift varies significantly by age. Older adults (46-60) show ~3x more drift than younger adults (18-30).",
      image: "02_drift_by_age_group.png",
    },
    {
      title: "Baseline Cognitive States by Education Level",
      description: "Baseline performance across 5 cognitive domains (memory, attention, executive, reaction_time, decision) by education level at T1.",
      image: "03_baseline_by_education.png",
    },
    {
      title: "Example Individual Trajectory (Person 10)",
      description: "Cognitive drift trajectory for one example individual from T1 to T2, showing changes across all 5 cognitive features.",
      image: "04_example_trajectory.png",
    },
    {
      title: "Average Cognitive Drift by Gender and Region",
      description: "Comparison of drift across gender (minimal effect) and geographic region (semi-urban slightly higher).",
      image: "05_drift_by_gender_and_region.png",
    },
  ];

  const keyFindings = [
    {
      title: "Age is the Strongest Predictor",
      detail: "Drift increases dramatically with age: 18-30 (0.65) → 31-45 (1.15) → 46-60 (1.89)",
      color: "from-red-500 to-orange-500",
    },
    {
      title: "Education Predicts Baseline, Not Drift Rate",
      detail: "Masters/PhD show 0.4-0.7 higher baseline scores but similar drift rates as others.",
      color: "from-blue-500 to-indigo-500",
    },
    {
      title: "Gender & Region Minimal Impact",
      detail: "Female vs Male drift: 1.25 vs 1.15 (~9% difference); Semi-urban slightly higher than rural/urban.",
      color: "from-green-500 to-teal-500",
    },
  ];

  return (
    <div>
      <Navbar />
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white pt-28 pb-12">
        <div className="mx-auto max-w-6xl px-8">
          {/* Header */}
          <div className="mb-12 text-center">
            <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Cognitive Drift Analysis
            </h1>
            <p className="mt-4 text-lg text-slate-600">
              Comprehensive analysis of cognitive performance trends across demographics
            </p>
          </div>

          {/* Key Findings Cards */}
          <div className="mb-16 grid grid-cols-1 gap-6 md:grid-cols-3">
            {keyFindings.map((finding, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md"
              >
                <div
                  className={`mb-4 inline-block rounded-lg bg-gradient-to-r ${finding.color} p-2 text-white`}
                >
                  <span className="text-xl">📊</span>
                </div>
                <h3 className="text-lg font-semibold text-slate-900">
                  {finding.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600">{finding.detail}</p>
              </div>
            ))}
          </div>

          {/* Analysis Graphs */}
          <div className="space-y-12">
            <h2 className="text-2xl font-bold text-slate-900">Detailed Analysis</h2>

            {graphs.map((graph, idx) => (
              <div key={idx} className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
                <h3 className="mb-2 text-xl font-semibold text-slate-900">
                  {idx + 1}. {graph.title}
                </h3>
                <p className="mb-6 text-slate-600">{graph.description}</p>

                {/* Image Placeholder */}
                <div className="overflow-hidden rounded-lg bg-slate-100">
                  <img
                    src={`/analysis/${graph.image}`}
                    alt={graph.title}
                    className="h-auto w-full object-cover"
                    onError={(e) => {
                      e.target.src = '/analysis/01_individual_drift_distribution.png';
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Methodology Section */}
          <div className="mt-16 rounded-2xl bg-indigo-50 p-8">
            <h2 className="mb-4 text-xl font-bold text-indigo-900">Methodology</h2>
            <ul className="space-y-2 text-indigo-800">
              <li>
                <strong>Sample:</strong> 300 individuals tracked across 2 timepoints (T1, T2)
              </li>
              <li>
                <strong>Features:</strong> 5 normalized cognitive domains (memory, attention, executive function, reaction time, decision-making)
              </li>
              <li>
                <strong>Drift Metric:</strong> Euclidean distance between T1 and T2 cognitive profiles
              </li>
              <li>
                <strong>Demographics:</strong> Age group (18-30, 31-45, 46-60), education level (High School, Bachelors, Masters, PhD), gender, and region
              </li>
              <li>
                <strong>Analysis:</strong> Individual-level drift calculation and population-level aggregation by demographic groups
              </li>
            </ul>
          </div>

          {/* Download Section */}
          <div className="mt-8 text-center">
            <p className="text-sm text-slate-600">
              📥 Full dataset and analysis outputs available in{" "}
              <code className="rounded bg-slate-100 px-2 py-1 text-slate-700">
                backend/analysis/outputs/
              </code>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
