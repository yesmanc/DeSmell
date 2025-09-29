import React, { useState, useEffect } from 'react';
import { useOutletContext, useParams } from 'react-router-dom';
import styles from './style.module.css';

const VITE_API_URL = import.meta.env.VITE_API_URL

export default function QualitySettings() {
  const { project } = useOutletContext();
  const { projectId } = useParams();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [constants, setConstants] = useState({
    issues_weight: 0.6,
    class_size_weight: 0.25,
    function_size_weight: 0.15,
    issues_factor: 0.01,
    class_size_factor: 0.005,
    function_size_factor: 0.003
  });
  const [thresholds, setThresholds] = useState({
    quality_score: {
      good: 75,     // > 75% is good
      medium: 50    // 50-75% is medium, <50% is poor
    },
    duplicated_code: {
      good: 5,      // < 5% is good
      medium: 15    // 5-15% is medium, >15% is poor
    },
    avg_lines_per_function: {
      good: 20,     // < 20 lines is good
      medium: 40    // 20-40 lines is medium, >40 is poor
    },
    avg_lines_per_class: {
      good: 100,    // < 100 lines is good
      medium: 200   // 100-200 lines is medium, >200 is poor
    },
    treemap_density: {
      good: 0.02,   // < 2% code smell density is good (green)
      medium: 0.05  // 2-5% code smell density is medium (yellow), >5% is poor (red)
    },
    treemap_total_smells: {
      good: 5,      // < 5 total code smells is good (green)
      medium: 15    // 5-15 total code smells is medium (yellow), >15 is poor (red)
    }
  });

  // Fetch current quality constants and thresholds when component loads
  useEffect(() => {
    const fetchSettings = async () => {
      setLoading(true);
      try {
        // Fetch quality constants
        console.log(`Fetching quality constants from: ${VITE_API_URL}/project/${projectId}/quality-constants`);
        
        const constantsResponse = await fetch(`${VITE_API_URL}/project/${projectId}/quality-constants`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });

        if (constantsResponse.ok) {
          const constantsData = await constantsResponse.json();
          if (constantsData.success && constantsData.quality_constants) {
            setConstants(constantsData.quality_constants);
          }
        }

        // Fetch quality thresholds
        console.log(`Fetching quality thresholds from: ${VITE_API_URL}/project/${projectId}/quality-thresholds`);
        
        const thresholdsResponse = await fetch(`${VITE_API_URL}/project/${projectId}/quality-thresholds`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });

        if (thresholdsResponse.ok) {
          const thresholdsData = await thresholdsResponse.json();
          if (thresholdsData.success && thresholdsData.quality_thresholds) {
            // Merge with default thresholds to ensure all properties exist
            setThresholds(prevThresholds => ({
              ...prevThresholds,
              ...thresholdsData.quality_thresholds
            }));
          }
        }
        
      } catch (error) {
        console.error('Error fetching quality settings:', error);
        setMessage({ text: `Failed to load quality settings: ${error.message}`, type: 'error' });
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, [projectId]);

  // Handle input changes for constants
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setConstants({
      ...constants,
      [name]: parseFloat(value)
    });
  };

  // Handle input changes for thresholds
  const handleThresholdChange = (metric, level, value) => {
    setThresholds({
      ...thresholds,
      [metric]: {
        ...(thresholds[metric] || {}),
        [level]: parseFloat(value)
      }
    });
  };

  // Save updated constants and thresholds
  const handleSave = async () => {
    setSaving(true);
    setMessage({ text: '', type: '' });

    // Validate that weights sum to 1
    const weightSum = constants.issues_weight + constants.class_size_weight + constants.function_size_weight;
    if (Math.abs(weightSum - 1) > 0.001) {
      setMessage({ 
        text: `Weights must sum to 1. Current sum: ${weightSum.toFixed(2)}`, 
        type: 'error' 
      });
      setSaving(false);
      return;
    }

    // Validate thresholds
    for (const [metric, values] of Object.entries(thresholds)) {
      // Skip validation if values are undefined or incomplete
      if (!values || typeof values.good === 'undefined' || typeof values.medium === 'undefined') {
        continue;
      }
      
      if (metric === 'quality_score') {
        // For quality score: good > medium (higher is better)
        if (values.good <= values.medium) {
          setMessage({ 
            text: `For Quality Score: "Good" threshold must be greater than "Medium" threshold`, 
            type: 'error' 
          });
          setSaving(false);
          return;
        }
      } else {
        // For other metrics: good < medium (lower is better)
        if (values.good >= values.medium) {
          setMessage({ 
            text: `For ${metric.replace(/_/g, ' ')}: "Good" threshold must be less than "Medium" threshold`, 
            type: 'error' 
          });
          setSaving(false);
          return;
        }
      }
    }

    try {
      // Save quality constants
      console.log(`Saving quality constants to: ${VITE_API_URL}/project/${projectId}/quality-constants`);
      
      const constantsResponse = await fetch(`${VITE_API_URL}/project/${projectId}/quality-constants`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          quality_constants: constants
        })
      });

      if (!constantsResponse.ok) {
        const constantsText = await constantsResponse.text();
        throw new Error(`Failed to save quality constants: ${constantsResponse.status} ${constantsText}`);
      }

      // Save quality thresholds
      console.log(`Saving quality thresholds to: ${VITE_API_URL}/project/${projectId}/quality-thresholds`);
      
      const thresholdsResponse = await fetch(`${VITE_API_URL}/project/${projectId}/quality-thresholds`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          quality_thresholds: thresholds
        })
      });

      if (!thresholdsResponse.ok) {
        const thresholdsText = await thresholdsResponse.text();
        throw new Error(`Failed to save quality thresholds: ${thresholdsResponse.status} ${thresholdsText}`);
      }

      setMessage({ text: 'Quality settings saved successfully', type: 'success' });
    } catch (error) {
      console.error('Error saving quality settings:', error);
      setMessage({ text: error.message || 'Failed to save quality settings', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loadingIndicator}>
          Loading quality settings...
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {/* Header Section */}
      <div className={styles.header}>
        <h1 className={styles.title}>Quality Score Settings for {project && project['project-name'] || 'Project'}</h1>
        <p className={styles.description}>
          Customize how quality scores are calculated for {project && project['project-name'] || 'this project'}. These settings determine
          how code metrics affect the overall quality score calculation.
        </p>
      </div>

      {/* Status Messages */}
      {message.text && (
        <div className={`${styles.message} ${styles[message.type]}`}>
          <div className={styles.messageContent}>
            {message.type === 'success' && (
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
              </svg>
            )}
            {message.type === 'error' && (
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
            )}
            {message.text}
          </div>
        </div>
      )}

      {/* Weight Factors Section */}
      <div className={styles.settingsSection}>
        <h2>Weight Factors</h2>
        <p className={styles.sectionDescription}>
          Weight factors determine the importance of each metric in the quality score calculation. 
          The sum of all weights must equal 1.0 for proper calculation.
        </p>
        
        <div className={styles.formGrid}>
          <div className={styles.formGroup}>
            <label htmlFor="issues_weight">Code Issues Weight</label>
            <input 
              id="issues_weight"
              name="issues_weight" 
              type="number" 
              step="0.01" 
              min="0" 
              max="1"
              value={constants.issues_weight} 
              onChange={handleInputChange} 
            />
            <p className={styles.hint}>Importance of code issues in the quality score</p>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="class_size_weight">Class Size Weight</label>
            <input 
              id="class_size_weight"
              name="class_size_weight" 
              type="number" 
              step="0.01" 
              min="0" 
              max="1"
              value={constants.class_size_weight} 
              onChange={handleInputChange} 
            />
            <p className={styles.hint}>Importance of class size in the quality score</p>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="function_size_weight">Function Size Weight</label>
            <input 
              id="function_size_weight"
              name="function_size_weight" 
              type="number" 
              step="0.01" 
              min="0" 
              max="1"
              value={constants.function_size_weight} 
              onChange={handleInputChange} 
            />
            <p className={styles.hint}>Importance of function size in the quality score</p>
          </div>
        </div>

        <div className={styles.weightSum}>
          <div className={styles.weightIndicator}>
            <span>Weight Sum:</span>
            <strong className={
              Math.abs(constants.issues_weight + constants.class_size_weight + constants.function_size_weight - 1) > 0.001 
                ? styles.invalidWeight 
                : styles.validWeight
            }>
              {(constants.issues_weight + constants.class_size_weight + constants.function_size_weight).toFixed(2)}
            </strong>
          </div>
          {Math.abs(constants.issues_weight + constants.class_size_weight + constants.function_size_weight - 1) > 0.001 && (
            <span className={styles.error}>The sum of weights must equal 1.0</span>
          )}
        </div>
      </div>

      {/* Normalization Factors Section */}
      <div className={styles.settingsSection}>
        <h2>Normalization Factors</h2>
        <p className={styles.sectionDescription}>
          Normalization factors balance the relative impact of each metric in the quality score calculation, 
          ensuring that different measurement scales contribute proportionally to the final assessment.
        </p>
        
        <div className={styles.formGrid}>
          <div className={styles.formGroup}>
            <label htmlFor="issues_factor">Issues Normalization Factor</label>
            <input 
              id="issues_factor"
              name="issues_factor" 
              type="number" 
              step="0.001" 
              min="0.001" 
              max="0.1"
              value={constants.issues_factor} 
              onChange={handleInputChange} 
            />
            <p className={styles.hint}>Normalizes the impact of code issues on the quality score</p>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="class_size_factor">Class Size Normalization Factor</label>
            <input 
              id="class_size_factor"
              name="class_size_factor" 
              type="number" 
              step="0.001" 
              min="0.001" 
              max="0.1"
              value={constants.class_size_factor} 
              onChange={handleInputChange} 
            />
            <p className={styles.hint}>Normalizes how class size affects the quality score</p>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="function_size_factor">Function Size Normalization Factor</label>
            <input 
              id="function_size_factor"
              name="function_size_factor" 
              type="number" 
              step="0.001" 
              min="0.001" 
              max="0.1"
              value={constants.function_size_factor} 
              onChange={handleInputChange} 
            />
            <p className={styles.hint}>Normalizes how function size affects the quality score</p>
          </div>
        </div>
      </div>

      {/* Quality Thresholds Section */}
      <div className={styles.settingsSection}>
        <h2>Quality Thresholds</h2>
        <p className={styles.sectionDescription}>
          These thresholds determine the color coding for quality metrics in the dashboard. 
          Values below "Good" are shown in green, between "Good" and "Medium" in yellow, and above "Medium" in red.
        </p>
        
        <div className={styles.thresholdGrid}>
          <div className={styles.thresholdGroup}>
            <h3>Quality Score (%)</h3>
            <div className={styles.thresholdInputs}>
              <div className={styles.formGroup}>
                <label htmlFor="quality_score_good">Good Threshold</label>
                <input 
                  id="quality_score_good"
                  type="number" 
                  step="1" 
                  min="0" 
                  max="100"
                  value={thresholds.quality_score.good} 
                  onChange={(e) => handleThresholdChange('quality_score', 'good', e.target.value)} 
                />
                <p className={styles.hint}>Above this % is considered good</p>
              </div>
              <div className={styles.formGroup}>
                <label htmlFor="quality_score_medium">Medium Threshold</label>
                <input 
                  id="quality_score_medium"
                  type="number" 
                  step="1" 
                  min="0" 
                  max="100"
                  value={thresholds.quality_score.medium} 
                  onChange={(e) => handleThresholdChange('quality_score', 'medium', e.target.value)} 
                />
                <p className={styles.hint}>Below this % is considered poor</p>
              </div>
            </div>
          </div>

          <div className={styles.thresholdGroup}>
            <h3>Duplicated Code (%)</h3>
            <div className={styles.thresholdInputs}>
              <div className={styles.formGroup}>
                <label htmlFor="duplicated_code_good">Good Threshold</label>
                <input 
                  id="duplicated_code_good"
                  type="number" 
                  step="1" 
                  min="0" 
                  max="100"
                  value={thresholds.duplicated_code.good} 
                  onChange={(e) => handleThresholdChange('duplicated_code', 'good', e.target.value)} 
                />
                <p className={styles.hint}>Less than this % is considered good</p>
              </div>
              <div className={styles.formGroup}>
                <label htmlFor="duplicated_code_medium">Medium Threshold</label>
                <input 
                  id="duplicated_code_medium"
                  type="number" 
                  step="1" 
                  min="0" 
                  max="100"
                  value={thresholds.duplicated_code.medium} 
                  onChange={(e) => handleThresholdChange('duplicated_code', 'medium', e.target.value)} 
                />
                <p className={styles.hint}>Above this % is considered poor</p>
              </div>
            </div>
          </div>

          <div className={styles.thresholdGroup}>
            <h3>Avg Lines per Function</h3>
            <div className={styles.thresholdInputs}>
              <div className={styles.formGroup}>
                <label htmlFor="avg_lines_per_function_good">Good Threshold</label>
                <input 
                  id="avg_lines_per_function_good"
                  type="number" 
                  step="1" 
                  min="1" 
                  max="1000"
                  value={thresholds.avg_lines_per_function.good} 
                  onChange={(e) => handleThresholdChange('avg_lines_per_function', 'good', e.target.value)} 
                />
                <p className={styles.hint}>Less than this many lines is good</p>
              </div>
              <div className={styles.formGroup}>
                <label htmlFor="avg_lines_per_function_medium">Medium Threshold</label>
                <input 
                  id="avg_lines_per_function_medium"
                  type="number" 
                  step="1" 
                  min="1" 
                  max="1000"
                  value={thresholds.avg_lines_per_function.medium} 
                  onChange={(e) => handleThresholdChange('avg_lines_per_function', 'medium', e.target.value)} 
                />
                <p className={styles.hint}>Above this many lines is poor</p>
              </div>
            </div>
          </div>

          <div className={styles.thresholdGroup}>
            <h3>Avg Lines per Class</h3>
            <div className={styles.thresholdInputs}>
              <div className={styles.formGroup}>
                <label htmlFor="avg_lines_per_class_good">Good Threshold</label>
                <input 
                  id="avg_lines_per_class_good"
                  type="number" 
                  step="1" 
                  min="1" 
                  max="10000"
                  value={thresholds.avg_lines_per_class.good} 
                  onChange={(e) => handleThresholdChange('avg_lines_per_class', 'good', e.target.value)} 
                />
                <p className={styles.hint}>Less than this many lines is good</p>
              </div>
              <div className={styles.formGroup}>
                <label htmlFor="avg_lines_per_class_medium">Medium Threshold</label>
                <input 
                  id="avg_lines_per_class_medium"
                  type="number" 
                  step="1" 
                  min="1" 
                  max="10000"
                  value={thresholds.avg_lines_per_class.medium} 
                  onChange={(e) => handleThresholdChange('avg_lines_per_class', 'medium', e.target.value)} 
                />
                <p className={styles.hint}>Above this many lines is poor</p>
              </div>
            </div>
          </div>

                    <div className={styles.thresholdGroup}>
            <h3>Treemap Code Smell Density</h3>
            <div className={styles.thresholdInputs}>
              <div className={styles.formGroup}>
                <label htmlFor="treemap_density_good">Good Threshold (%)</label>
                <input 
                  id="treemap_density_good"
                  type="number" 
                  step="0.01" 
                  min="0" 
                  max="1"
                  value={(thresholds.treemap_density?.good || 0.02) * 100} 
                  onChange={(e) => handleThresholdChange('treemap_density', 'good', e.target.value / 100)} 
                />
                <p className={styles.hint}>Less than this % code smell density is good (green)</p>
              </div>
              <div className={styles.formGroup}>
                <label htmlFor="treemap_density_medium">Medium Threshold (%)</label>
                <input 
                  id="treemap_density_medium"
                  type="number" 
                  step="0.01" 
                  min="0" 
                  max="1"
                  value={(thresholds.treemap_density?.medium || 0.05) * 100} 
                  onChange={(e) => handleThresholdChange('treemap_density', 'medium', e.target.value / 100)} 
                />
                <p className={styles.hint}>Above this % density is poor (red)</p>
              </div>
            </div>
          </div>

          <div className={styles.thresholdGroup}>
            <h3>Treemap Total Code Smells</h3>
            <div className={styles.thresholdInputs}>
              <div className={styles.formGroup}>
                <label htmlFor="treemap_total_smells_good">Good Threshold</label>
                <input 
                  id="treemap_total_smells_good"
                  type="number" 
                  step="1" 
                  min="1" 
                  max="100"
                  value={thresholds.treemap_total_smells?.good || 5} 
                  onChange={(e) => handleThresholdChange('treemap_total_smells', 'good', e.target.value)} 
                />
                <p className={styles.hint}>Less than this total code smells is good (green)</p>
              </div>
              <div className={styles.formGroup}>
                <label htmlFor="treemap_total_smells_medium">Medium Threshold</label>
                <input 
                  id="treemap_total_smells_medium"
                  type="number" 
                  step="1" 
                  min="1" 
                  max="100"
                  value={thresholds.treemap_total_smells?.medium || 15} 
                  onChange={(e) => handleThresholdChange('treemap_total_smells', 'medium', e.target.value)} 
                />
                <p className={styles.hint}>Above this total code smells is poor (red)</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className={styles.buttonContainer}>
        <button 
          className={styles.saveButton} 
          onClick={handleSave}
          disabled={
            saving || 
            Math.abs(constants.issues_weight + constants.class_size_weight + constants.function_size_weight - 1) > 0.001 ||
            Object.entries(thresholds).some(([metric, threshold]) => 
              metric === 'quality_score' 
                ? threshold.good <= threshold.medium  // For quality score: good should be > medium
                : threshold.good >= threshold.medium  // For others: good should be < medium
            )
          }
        >
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      {/* Formula Explanation Card */}
      <div className={styles.infoCard}>
        <h3>Quality Score Formula</h3>
        <p className={styles.infoDescription}>
          The quality score is calculated using the following mathematical formula:
        </p>
        <pre className={styles.formula}>
          {`Quality Score = (
  e^(-${constants.issues_factor} × IssuesDensity) × ${constants.issues_weight} + 
  e^(-${constants.class_size_factor} × AvgLinesPerClass) × ${constants.class_size_weight} + 
  e^(-${constants.function_size_factor} × AvgLinesPerFunction) × ${constants.function_size_weight}
) × 100`}
        </pre>
        <div className={styles.formulaExplanation}>
          <h4>Where:</h4>
          <ul>
            <li><strong>Issues Density:</strong> Number of code issues per 100 lines of code</li>
            <li><strong>Avg Lines Per Class:</strong> Average number of lines per class</li>
            <li><strong>Avg Lines Per Function:</strong> Average number of lines per function</li>
            <li><strong>e:</strong> Mathematical constant (approximately 2.71828)</li>
          </ul>
          <p className={styles.infoNote}>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="16"></line>
              <line x1="12" y1="16" x2="12" y2="16"></line>
            </svg>
            Changes to these settings will affect how code quality is measured across your project. Normalization factors ensure balanced metric contributions to the overall quality assessment.
          </p>
        </div>
      </div>
    </div>
  );
}
