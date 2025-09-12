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
      title: "Análise de Qualidade",
      description: "Monitore a qualidade do seu código com métricas detalhadas",
      icon: "📊"
    },
    {
      title: "Visualização Intuitiva",
      description: "Explore seus projetos através de gráficos e outros recursos visuais",
      icon: "📈"
    },
    {
      title: "Integração Git",
      description: "Importe facilmente seus projetos do GitLab ou Github",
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
              Uma ferramenta moderna para análise e visualização de qualidade de código em projetos Git. 
              Visualize sua base de código através de métricas e gráficos.
            </p>
            <div className={styles.heroActions}>
              <button 
                className={styles.primaryButton}
                onClick={handleGetStarted}
              >
                Começar Agora
              </button>
              <button className={styles.secondaryButton}>
                Saiba Mais
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className={styles.features}>
        <div className={styles.sectionContent}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Principais Funcionalidades</h2>
            <p className={styles.sectionDescription}>
              Descubra como nossa plataforma pode ajudar você a melhorar a qualidade do seu código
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

      {/* CTA Section */}
      <section className={styles.cta}>
        <div className={styles.ctaContent}>
          <h2 className={styles.ctaTitle}>Pronto para começar?</h2>
          <p className={styles.ctaDescription}>
            Comece a analisar seus projetos GitLab hoje mesmo
          </p>
          <button 
            className={styles.ctaButton}
            onClick={handleGetStarted}
          >
            Acessar Dashboard
          </button>
        </div>
      </section>
      
      {/* Footer */}
      <footer className={styles.footer}>
        <div className={styles.footerContent}>
          <div className={styles.credits}>
            <p className={styles.department}>
              Desenvolvido no Departamento de Computação IME USP
            </p>
            <div className={styles.team}>
              <p className={styles.supervisor}>
                <strong>Supervisor do projeto:</strong> Prof. Dr. Fabio Kon
              </p>
              <p className={styles.developer}>
                <strong>Lead developer:</strong> Yesman Choque Mamani
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
