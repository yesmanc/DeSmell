import React from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './style.module.css';

export default function Landing() {
  const navigate = useNavigate();

  const handleGetStarted = () => {
    navigate('/auth');
  };

  const features = [
    {
      title: "Quality Analysis",
      description: "Monitor your code quality with detailed metrics",
      icon: "📊"
    },
    {
      title: "Intuitive Visualization",
      description: "Explore your projects through graphs and other visual resources",
      icon: "📈"
    },
    {
      title: "Git Integration",
      description: "Easily import your projects from GitLab or Github",
      icon: "🔗"
    }
  ];

  return (
    <div className={styles.container}>
      {/* Hero Section */}
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <div className={styles.heroText}>
            <div className={styles.logoContainer}>
              <img 
                src="/desmell.png" 
                alt="DeSmell Logo" 
                className={styles.logo}
              />
            </div>
            <p className={styles.heroSubtitle}>
              A modern tool for analyzing and visualizing code quality in Git projects. 
              Visualize your codebase through metrics and graphs.
            </p>
            <div className={styles.heroActions}>
              <button 
                className={styles.primaryButton}
                onClick={handleGetStarted}
              >
                Get Started
              </button>
              <button className={styles.secondaryButton}>
                Learn More
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className={styles.features}>
        <div className={styles.sectionContent}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Key Features</h2>
            <p className={styles.sectionDescription}>
              Discover how our platform can help you improve your code quality
            </p>
          </div>
          <div className={styles.featureGrid}>
            {features.map((feature, index) => (
              <div key={index} className={styles.featureCard}>
                <div className={styles.featureIcon}>
                  {feature.icon}
                </div>
                <h3 className={styles.featureTitle}>{feature.title}</h3>
                <p className={styles.featureDescription}>{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      
      {/* Footer */}
      <footer className={styles.footer}>
        <div className={styles.footerContent}>
          <div className={styles.credits}>
            <p className={styles.department}>
              Developed at <a href="https://ccsl.ime.usp.br/en/" target="_blank" rel="noopener noreferrer">IME-USP FLOSS Competence Center</a>
            </p>
            <div className={styles.team}>
              <p className={styles.supervisor}>
                <strong>Project supervisor:</strong> <a href="https://www.ime.usp.br/~kon/" target="_blank" rel="noopener noreferrer">Prof. Dr. Fabio Kon</a>
              </p>
              <p className={styles.developer}>
                <strong>Lead developer:</strong> <a href="https://gitlab.com/yesman-choque" target="_blank" rel="noopener noreferrer">Yesman Choque Mamani</a>
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
