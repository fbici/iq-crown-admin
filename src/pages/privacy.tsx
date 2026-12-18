import React from 'react';

const SECTIONS: { title: string; content: string[] }[] = [
  {
    title: 'Introduction',
    content: [
      "La présente politique de confidentialité décrit comment IQ Crown collecte, utilise et protège les informations personnelles de ses utilisateurs. En utilisant l'application IQ Crown, vous acceptez les pratiques décrites dans cette politique.",
    ],
  },
  {
    title: 'Données collectées',
    content: [
      'Nous collectons les informations suivantes :',
      "• Données d'inscription : nom d'utilisateur, adresse e-mail et mot de passe hashé.",
      "• Données de profil : photographie de profil (facultative), préférences linguistiques et paramètres de l'application.",
      '• Données d\'utilisation : scores aux quiz, historique de parties, progression et statistiques de performance.',
      "• Données techniques : type d'appareil, système d'exploitation, version de l'application et identifiants uniques de l'appareil.",
      '• Données de connexion : adresse IP, heure de connexion et durée de session.',
    ],
  },
  {
    title: 'Utilisation des données',
    content: [
      'Vos données sont utilisées aux fins suivantes :',
      '• Fourniture et amélioration du service IQ Crown.',
      '• Personnalisation de votre expérience utilisateur.',
      '• Calcul des classements et statistiques de jeu.',
      "• Envoi de notifications relatives à votre compte et à l'activité de l'application.",
      '• Prévention de la fraude et assurer la sécurité du service.',
      '• Communication avec vous concernant des mises à jour ou des offres promotionnelles.',
    ],
  },
  {
    title: 'Partage des données',
    content: [
      'Nous ne vendons pas vos données personnelles à des tiers. Nous pouvons partager vos informations dans les cas suivants :',
      "• Avec les prestataires de services tiers qui nous aident à exploiter l'application (hébergement, analyse de données).",
      "• En réponse à une obligation légale ou à une demande d'une autorité compétente.",
      '• Pour protéger les droits, la sécurité ou la propriété de IQ Crown et de ses utilisateurs.',
      "• En cas de fusion, acquisition ou vente d'actifs, préalablement à la notification des utilisateurs concernés.",
    ],
  },
  {
    title: 'Sécurité',
    content: [
      'Nous mettons en œuvre des mesures techniques et organisationnelles appropriées pour protéger vos données personnelles contre l\'accès non autorisé, la modification, la divulgation ou la destruction. Ces mesures incluent :',
      '• Chiffrement des données sensibles en transit (TLS/SSL) et au repos.',
      "• Authentification sécurisée et gestion des tokens d'accès.",
      '• Surveillance régulière de nos systèmes de sécurité.',
      '• Formation de notre personnel aux bonnes pratiques de protection des données.',
    ],
  },
  {
    title: 'Cookies',
    content: [
      "L'application IQ Crown utilise des technologies similaires aux cookies pour :",
      '• Maintenir votre session de connexion.',
      '• Mémoriser vos préférences et paramètres.',
      "• Analyser l'utilisation de l'application afin d'améliorer nos services.",
      '',
      'Vous pouvez gérer les paramètres de traçabilité via les paramètres de votre appareil ou de votre navigateur.',
    ],
  },
  {
    title: 'Droits des utilisateurs',
    content: [
      'Conformément au Règlement Général sur la Protection des Données (RGPD) et aux réglementations locales applicables, vous disposez des droits suivants :',
      '• Droit d\'accès : obtenir une copie de vos données personnelles.',
      '• Droit de rectification : corriger des données inexactes ou incomplètes.',
      '• Droit à l\'effacement : demander la suppression de vos données personnelles.',
      '• Droit à la portabilité : recevoir vos données dans un format structuré et couramment utilisé.',
      '• Droit d\'opposition : vous opposer au traitement de vos données à des fins de prospection commerciale.',
      '• Droit de limitation : demander la limitation du traitement de vos données.',
      '',
      'Pour exercer ces droits, contactez-nous à l\'adresse indiquée ci-dessous.',
      '',
      "Vous pouvez également supprimer votre compte directement depuis l'application : Paramètres → Supprimer mon compte. Cette action supprime définitivement votre compte et toutes vos données associées.",
    ],
  },
  {
    title: 'Contact',
    content: [
      'Pour toute question relative à cette politique de confidentialité ou pour exercer vos droits, vous pouvez nous contacter :',
      '',
      '• Par e-mail : iqcrown.lsv@gmail.com',
      '• Via l\'application : rubrique Contact dans les paramètres',
    ],
  },
];

export const PrivacyPolicyPage: React.FC = () => {
  return (
    <div style={{ minHeight: '100vh', background: '#0a0a12', color: '#e2e8f0', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <div style={{ maxWidth: 800, margin: '0 auto', padding: '48px 24px 80px' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <img src="/logo.png" alt="IQ Crown" style={{ width: 64, height: 64, borderRadius: 14, objectFit: 'cover', marginBottom: 16, boxShadow: '0 8px 32px rgba(65,105,225,0.3)' }} />
          <h1 style={{ fontSize: 28, fontWeight: 700, color: '#f1f5f9', margin: 0 }}>Politique de confidentialité</h1>
          <p style={{ color: '#94a3b8', fontSize: 14, marginTop: 8 }}>IQ Crown — Application mobile de quiz</p>
        </div>

        {/* Banner */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(65,105,225,0.15), rgba(43,75,201,0.1))',
          border: '1px solid rgba(65,105,225,0.3)',
          borderRadius: 14, padding: '18px 22px', marginBottom: 32,
          color: '#cbd5e1', fontSize: 15, lineHeight: 1.6,
        }}>
          IQ Crown s'engage à protéger votre vie privée et vos données personnelles.
        </div>

        {/* Sections */}
        {SECTIONS.map((section) => (
          <section key={section.title} style={{ marginBottom: 32 }}>
            <h2 style={{ fontSize: 20, fontWeight: 600, color: '#f1f5f9', margin: '0 0 12px', paddingBottom: 8, borderBottom: '1px solid #1e293b' }}>
              {section.title}
            </h2>
            {section.content.map((line, i) => (
              <p key={i} style={{
                fontSize: 14.5,
                lineHeight: 1.7,
                color: line.startsWith('•') ? '#cbd5e1' : '#94a3b8',
                margin: line === '' ? 0 : '6px 0',
                whiteSpace: 'pre-wrap',
              }}>
                {line}
              </p>
            ))}
          </section>
        ))}

        {/* Footer */}
        <div style={{ borderTop: '1px solid #1e293b', paddingTop: 20, textAlign: 'center', color: '#64748b', fontSize: 13 }}>
          Dernière mise à jour : Décembre 2026
        </div>
      </div>
    </div>
  );
};
