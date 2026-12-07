export type LangCode = 'en' | 'es' | 'pt';
export type ThemeMode = 'alabaster' | 'obsidian';

export interface Dictionary {
  brand: {
    name: string;
    heritageBadge: string;
    subtitle: string;
    serviceArea: string;
    phoneDisplay: string;
  };
  nav: {
    home: string;
    portal: string;
    crew: string;
    admin: string;
    quoteCta: string;
    themeLight: string;
    themeDark: string;
  };
  weather: {
    liveLabel: string;
    rainDelayActive: string;
    clearRouting: string;
    rainProb: string;
    wind: string;
    humidity: string;
    unavailable: string;
  };
  hero: {
    eyebrow: string;
    headline: string;
    subheadline: string;
    primaryCta: string;
    secondaryCta: string;
    statYearsLabel: string;
    statYearsVal: string;
    statCountiesLabel: string;
    statCountiesVal: string;
    statProofLabel: string;
    statProofVal: string;
  };
  slider: {
    eyebrow: string;
    title: string;
    subtitle: string;
    beforeLabel: string;
    afterLabel: string;
    dragHint: string;
  };
  services: {
    eyebrow: string;
    title: string;
    subtitle: string;
    fromLabel: string;
  };
  quote: {
    eyebrow: string;
    title: string;
    subtitle: string;
    nameLabel: string;
    phoneLabel: string;
    emailLabel: string;
    addressLabel: string;
    neighborhoodLabel: string;
    serviceLabel: string;
    lotSizeLabel: string;
    lotCompact: string;
    lotStandard: string;
    lotEstate: string;
    lotAcreage: string;
    photoLabel: string;
    photoHint: string;
    submitBtn: string;
    submittingBtn: string;
    successTitle: string;
    successBody: string;
    estimatedRange: string;
  };
  areas: {
    eyebrow: string;
    title: string;
    subtitle: string;
    exploreBtn: string;
  };
  faq: {
    eyebrow: string;
    title: string;
  };
  portal: {
    title: string;
    subtitle: string;
    lookupPlaceholder: string;
    lookupBtn: string;
    loadDemoHint: string;
    serviceStatusTitle: string;
    verifiedBadge: string;
    beforePhoto: string;
    afterPhoto: string;
    invoicesTitle: string;
    tipLabel: string;
    payNowBtn: string;
    paidBadge: string;
    referralTitle: string;
    referralBody: string;
    addOnTitle: string;
    requestAddOnBtn: string;
  };
  crew: {
    title: string;
    subtitle: string;
    clockIn: string;
    clockOut: string;
    navigateGps: string;
    startRoute: string;
    markEnRoute: string;
    markInProgress: string;
    markCompleted: string;
    uploadBefore: string;
    uploadAfter: string;
    offlineQueued: string;
    nfcScanBtn: string;
    equipmentCheckTitle: string;
  };
  admin: {
    title: string;
    subtitle: string;
    connectionsBtn: string;
    loadSandboxBtn: string;
    clearSandboxBtn: string;
    runWeatherShiftBtn: string;
    kpiScheduled: string;
    kpiCompleted: string;
    kpiLeads: string;
    kpiApprovals: string;
    kpiRevenue: string;
    approvalsTitle: string;
    approveCommandPlaceholder: string;
    approveCommandBtn: string;
    approveBtn: string;
    rejectBtn: string;
    promoEditorTitle: string;
    savePromoBtn: string;
    nfcTagsTitle: string;
    vaultTitle: string;
    vaultSubtitle: string;
    saveKeysBtn: string;
    testConnectionBtn: string;
  };
  tap: {
    crewTitle: string;
    equipTitle: string;
    yardNeighborTitle: string;
    yardHomeownerTitle: string;
    verifiedTagBadge: string;
  };
}
