import { createContext, useContext, useState } from 'react';

const TRANSLATIONS = {
  en: {
    dashboard: 'Dashboard',
    quizzes: 'Quizzes',
    liveBattle: 'Live Battle',
    retention: 'Retention & Mistakes',
    reverseQuiz: 'Reverse Quiz',
    knowledgeMap: 'Knowledge Map',
    analytics: 'Analytics & What-If',
    passport: 'Learning Passport',
    questionBank: 'Question Bank',
    quizBuilder: 'Quiz Builder',
    gradingQueue: 'Grading Queue',
    adminUsers: 'User Management',
    logout: 'Logout',
  },
  kn: {
    dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    quizzes: 'ಕ್ವಿಜ್‌ಗಳು',
    liveBattle: 'ಲೈವ್ ಬ್ಯಾಟಲ್',
    retention: 'ಪುನರಾವರ್ತನೆ ಮತ್ತು ತಪ್ಪುಗಳು',
    reverseQuiz: 'ರಿವರ್ಸ್ ಕ್ವಿಜ್',
    knowledgeMap: 'ಜ್ಞಾನ ನಕ್ಷೆ',
    analytics: 'ವಿಶ್ಲೇಷಣೆ ಮತ್ತು What-If',
    passport: 'ಲರ್ನಿಂಗ್ ಪಾಸ್‌ಪೋರ್ಟ್',
    questionBank: 'ಪ್ರಶ್ನೆ ಬ್ಯಾಂಕ್',
    quizBuilder: 'ಕ್ವಿಜ್ ಬಿಲ್ಡರ್',
    gradingQueue: 'ಗ್ರೇಡಿಂಗ್ ಕ್ಯೂ',
    adminUsers: 'ಬಳಕೆದಾರರ ನಿರ್ವಹಣೆ',
    logout: 'ಲಾಗ್ ಔಟ್',
  },
  hi: {
    dashboard: 'डैशबोर्ड',
    quizzes: 'क्विज़',
    liveBattle: 'लाइव बैटल',
    retention: 'रिवीजन और गलतियाँ',
    reverseQuiz: 'रिवर्स क्विज़',
    knowledgeMap: 'नॉलेज मैप',
    analytics: 'एनालिटिक्स व What-If',
    passport: 'लर्निंग पासपोर्ट',
    questionBank: 'प्रश्न बैंक',
    quizBuilder: 'क्विज़ बिल्डर',
    gradingQueue: 'ग्रेडिंग कतार',
    adminUsers: 'उपयोगकर्ता प्रबंधन',
    logout: 'लॉग आउट',
  },
};

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLang] = useState('en');
  const t = (key) => TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || key;

  return (
    <I18nContext.Provider value={{ lang, setLang, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
