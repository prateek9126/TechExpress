/* ==========================================================================
   PawRakshak AI — Command Center Multilingual Support (EN / HI / OR)
   ========================================================================== */

window.PawI18n = {
  currentLang: localStorage.getItem('pawrakshak_lang') || 'en',
  dict: {
    en: {
      hdrMain: 'PAWRAKSHAK AI',
      hdrSub: 'Odisha Animal Health & Zoonotic Risk Surveillance System',
      tabOverview: 'Overview',
      tabRegistry: 'Animal Registry',
      tabPassport: 'QR Passport',
      tabGis: 'GIS Surveillance',
      tabAi: 'AI Verification',
      tabVax: 'Vaccination & Sterilization',
      tabRescue: 'Rescue Operations',
      tabAnalytics: 'Analytics',
      tabAudit: 'Audit Trail'
    },
    hi: {
      hdrMain: 'PAWRAKSHAK AI',
      hdrSub: 'ओडिशा पशु स्वास्थ्य एवं जूनोटिक जोखिम निगरानी प्रणाली',
      tabOverview: 'अवलोकन',
      tabRegistry: 'पशु पंजीकरण',
      tabPassport: 'QR पासपोर्ट',
      tabGis: 'GIS निगरानी',
      tabAi: 'AI सत्यापन',
      tabVax: 'टीकाकरण एवं नसबंदी',
      tabRescue: 'बचाव अभियान',
      tabAnalytics: 'विश्लेषण',
      tabAudit: 'ऑडिट ट्रेल'
    },
    or: {
      hdrMain: 'PAWRAKSHAK AI',
      hdrSub: 'ଓଡ଼ିଶା ପଶୁ ସ୍ୱାସ୍ଥ୍ୟ ଓ ଜୁନୋଟିକ୍ ବିପଦ ସର୍ଭେଲାନ୍ସ ପ୍ରଣାଳୀ',
      tabOverview: 'ସମୀକ୍ଷା',
      tabRegistry: 'ପଶୁ ପଞ୍ଜୀକରଣ',
      tabPassport: 'QR ପାସପୋର୍ଟ',
      tabGis: 'GIS ସର୍ଭେଲାନ୍ସ',
      tabAi: 'AI ଯାଞ୍ଚ',
      tabVax: 'ଟୀକାକରଣ ଓ ବନ୍ଧ୍ୟାକରଣ',
      tabRescue: 'ଉଦ୍ଧାର ଅଭିଯାନ',
      tabAnalytics: 'ବିଶ୍ଳେଷଣ',
      tabAudit: 'ଅଡିଟ୍ ଟ୍ରେଲ୍'
    }
  },
  t(key) {
    return (this.dict[this.currentLang] && this.dict[this.currentLang][key]) || this.dict.en[key] || key;
  },
  setLang(lang) {
    if (!this.dict[lang]) return;
    this.currentLang = lang;
    localStorage.setItem('pawrakshak_lang', lang);
    this.apply();
  },
  apply() {
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = this.t(el.getAttribute('data-i18n'));
    });
    document.querySelectorAll('.cc-lang-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.lang === this.currentLang);
    });
  }
};
