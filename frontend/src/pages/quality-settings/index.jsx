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

  // Fetch current quality constants when component loads
  useEffect(() => {
    const fetchConstants = async () => {
      setLoading(true);
      try {
        console.log(`Fetching quality constants from: ${VITE_API_URL}/project/${projectId}/quality-constants`);
        
        const response = await fetch(`${VITE_API_URL}/project/${projectId}/quality-constants`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });

        console.log('Response status:', response.status);
        const responseText = await response.text();
        console.log('Response text:', responseText);
        
        if (!response.ok) {
          throw new Error(`Failed to fetch quality constants: ${response.status} ${responseText}`);
        }

        let data;
        try {
          data = JSON.parse(responseText);
        } catch (parseError) {
          console.error('Failed to parse JSON response:', parseError);
          throw new Error('Invalid JSON response from server');
        }
        
        console.log('Parsed data:', data);
        
        if (data.success && data.quality_constants) {
          setConstants(data.quality_constants);
        } else {
          console.warn('Quality constants not found in response:', data);
        }
      } catch (error) {
        console.error('Error fetching quality constants:', error);
        setMessage({ text: `Failed to load quality settings: ${error.message}`, type: 'error' });
      } finally {
        setLoading(false);
      }
    };

    fetchConstants();
  }, [projectId]);

  // Handle input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setConstants({
      ...constants,
      [name]: parseFloat(value)
    });
  };

  // Save updated constants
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

    try {
      console.log(`Saving quality constants to: ${VITE_API_URL}/project/${projectId}/quality-constants`);
      console.log('Sending constants:', constants);
      
      const response = await fetch(`${VITE_API_URL}/project/${projectId}/quality-constants`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          quality_constants: constants
        })
      });

      console.log('Response status:', response.status);
      const responseText = await response.text();
      console.log('Response text:', responseText);
      
      if (!response.ok) {
        throw new Error(`Failed to save quality constants: ${response.status} ${responseText}`);
      }

      let data;
      try {
        data = JSON.parse(responseText);
      } catch (parseError) {
        console.error('Failed to parse JSON response:', parseError);
        throw new Error('Invalid JSON response from server');
      }
      
      console.log('Parsed data:', data);
      
      if (data.success) {
        setMessage({ text: 'Quality settings saved successfully', type: 'success' });
      } else {
        throw new Error(data.message || 'Failed to save quality settings');
      }
    } catch (error) {
      console.error('Error saving quality constants:', error);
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
        <h1 className={styles.title}>Quality Score Settings</h1>
        <p className={styles.description}>
          Customize how quality scores are calculated for {project?.name || 'this project'}. These settings determine 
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

      {/* Scaling Factors Section */}
      <div className={styles.settingsSection}>
        <h2>Scaling Factors</h2>
        <p className={styles.sectionDescription}>
          Scaling factors determine how sensitive the quality score is to each metric. 
          Higher values make the score more sensitive to problems in that area.
        </p>
        
        <div className={styles.formGrid}>
          <div className={styles.formGroup}>
            <label htmlFor="issues_factor">Issues Scaling Factor</label>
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
            <p className={styles.hint}>How much each code issue affects the quality score</p>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="class_size_factor">Class Size Factor</label>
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
            <p className={styles.hint}>How much class size affects the quality score</p>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="function_size_factor">Function Size Factor</label>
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
            <p className={styles.hint}>How much function size affects the quality score</p>
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className={styles.buttonContainer}>
        <button 
          className={styles.saveButton} 
          onClick={handleSave}
          disabled={saving || Math.abs(constants.issues_weight + constants.class_size_weight + constants.function_size_weight - 1) > 0.001}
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
            Changes to these settings will affect how code quality is measured across your project. Larger scaling factors increase sensitivity to issues.
          </p>
        </div>
      </div>
    </div>
  );
}
