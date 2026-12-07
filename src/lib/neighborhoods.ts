export type LangCode = 'en' | 'es' | 'pt';

export interface ServiceDefinition {
  id: string;
  basePriceCents: number;
  maxPriceCents: number;
  durationMinutes: number;
  name: Record<LangCode, string>;
  summary: Record<LangCode, string>;
  deliverables: Record<LangCode, string[]>;
}

export interface NeighborhoodDefinition {
  slug: string;
  name: string;
  county: string;
  zipCodes: string[];
  lat: number;
  lng: number;
  turfFocus: string;
  palmFocus: string;
  tagline: Record<LangCode, string>;
  description: Record<LangCode, string>;
  hoaNote: Record<LangCode, string>;
  faqs: Array<{
    q: Record<LangCode, string>;
    a: Record<LangCode, string>;
  }>;
}

export const SERVICE_CATALOG: ServiceDefinition[] = [
  {
    id: 'weekly_lawn_care',
    basePriceCents: 4500,
    maxPriceCents: 9500,
    durationMinutes: 45,
    name: {
      en: 'Weekly Lawn & Turf Care',
      es: 'Mantenimiento Semanal de Césped',
      pt: 'Manutenção Semanal de Gramado',
    },
    summary: {
      en: 'Precision mowing for St. Augustine & Zoysia turf, concrete edging, string trimming, and driveway blow-off.',
      es: 'Corte de precisión para césped St. Augustine y Zoysia, perfilado de concreto, recorte y limpieza con soplador.',
      pt: 'Corte de precisão para grama St. Augustine e Zoysia, acabamento em calçadas, aparagem e limpeza total.',
    },
    deliverables: {
      en: ['3.5–4.0" St. Augustine blade height', 'Crisp hard-surface edging', 'Before & after yard photo verification'],
      es: ['Altura de corte 3.5–4.0" para St. Augustine', 'Perfilado limpio en entradas', 'Verificación fotográfica antes y después'],
      pt: ['Altura ideal de 3,5–4,0" para St. Augustine', 'Acabamento fino nas bordas', 'Registro fotográfico antes e depois'],
    },
  },
  {
    id: 'palm_hurricane_trim',
    basePriceCents: 16500,
    maxPriceCents: 45000,
    durationMinutes: 120,
    name: {
      en: 'Palm & Hurricane Prep Trimming',
      es: 'Poda de Palmeras y Preparación Huracanes',
      pt: 'Poda de Palmeiras e Preparação Furacões',
    },
    summary: {
      en: 'Safe frond shaping, seed-pod removal, canopy thinning for Central Florida storm resilience, and full haul-away.',
      es: 'Poda segura de palmeras, limpieza de vainas, aclareo de copas contra tormentas y retiro total de ramas.',
      pt: 'Poda segura de palmeiras, remoção de cachos, desbaste contra tempestades e remoção completa dos resíduos.',
    },
    deliverables: {
      en: ['Royal, Queen & Roebelenii specialists', '9-and-3 o-clock healthy canopy cut', 'Same-day green debris haul-away'],
      es: ['Especialistas en Palmas Reales y Roebelenii', 'Corte saludable estilo reloj 9-y-3', 'Retiro de escombros el mismo día'],
      pt: ['Especialistas em Palmeiras Reais e Roebelenii', 'Poda saudável padrão 9-e-3 horas', 'Remoção de galhos no mesmo dia'],
    },
  },
  {
    id: 'sod_mulch_refresh',
    basePriceCents: 38000,
    maxPriceCents: 185000,
    durationMinutes: 240,
    name: {
      en: 'Sod Install & Cypress Mulch Refresh',
      es: 'Instalación de Césped y Mulch de Ciprés',
      pt: 'Instalação de Grama e Cobertura de Cipreste',
    },
    summary: {
      en: 'Fresh farm-cut Floratam St. Augustine or Empire Zoysia pallets, bed weeding, dark mulch edging, and root-starter feed.',
      es: 'Paletas frescas de St. Augustine Floratam o Zoysia, limpieza de canteros, mulch oscuro y fertilizante inicial.',
      pt: 'Placas frescas de St. Augustine Floratam ou Zoysia, limpeza de canteiros, mulch escuro e adubação de raiz.',
    },
    deliverables: {
      en: ['Fresh-cut Central FL farm pallets', 'Deep trench bed edging', 'Pre-emergent weed barrier prep'],
      es: ['Rollos frescos de fincas de Florida Central', 'Zanja profunda en bordes de jardín', 'Barrera preventiva contra malezas'],
      pt: ['Grama fresca de fazendas da Flórida Central', 'Vala profunda nos canteiros', 'Preparação preventiva contra ervas daninhas'],
    },
  },
  {
    id: 'full_estate_landscape',
    basePriceCents: 65000,
    maxPriceCents: 350000,
    durationMinutes: 360,
    name: {
      en: 'Estate Hardscape & Tropical Design',
      es: 'Diseño Tropical y Adoquines de Lujo',
      pt: 'Paisagismo Tropical e Pisos Intertravados',
    },
    summary: {
      en: 'Custom Florida-friendly beds, travertine walkways, low-voltage accent lighting, and lakefront curb-appeal overhauls.',
      es: 'Jardines tropicales a medida, caminos de travertino, iluminación LED y renovación total frente al lago.',
      pt: 'Jardins tropicais sob medida, caminhos de travertino, iluminação LED e renovação completa à beira do lago.',
    },
    deliverables: {
      en: ['HOA-ready architectural plans', 'Florida-native drought-tolerant plantings', 'Multi-point drainage & border grading'],
      es: ['Planos listos para aprobación HOA', 'Plantas nativas resistentes al calor', 'Nivelación y drenaje profesional'],
      pt: ['Projetos prontos para aprovação de HOA', 'Plantas nativas resistentes ao clima', 'Nivelamento e drenagem profissional'],
    },
  },
];

export const NEIGHBORHOODS: NeighborhoodDefinition[] = [
  {
    slug: 'st-cloud',
    name: 'St. Cloud',
    county: 'Osceola County',
    zipCodes: ['34769', '34771', '34772', '34773'],
    lat: 28.2489,
    lng: -81.2812,
    turfFocus: 'St. Augustine Floratam & Lakefront Bahia Transitions',
    palmFocus: 'Queen Palms, Sabal Cabbage Palms & Robellini Clusters',
    tagline: {
      en: 'Home Base Since 2006 — East Lake Toho & Downtown St. Cloud Specialists',
      es: 'Nuestra Sede Desde 2006 — Especialistas en East Lake Toho y St. Cloud',
      pt: 'Nossa Base Desde 2006 — Especialistas em East Lake Toho e St. Cloud',
    },
    description: {
      en: 'Serving St. Cloud lakefront residences, historic downtown bungalows, and Canoe Creek estates for nearly two decades with punctual weekly routes and storm-ready palm care.',
      es: 'Sirviendo residencias frente al lago en St. Cloud, el centro histórico y Canoe Creek por casi dos décadas con rutas semanales puntuales.',
      pt: 'Atendendo residências à beira do lago em St. Cloud, centro histórico e Canoe Creek há quase duas décadas com rotas semanais pontuais.',
    },
    hoaNote: {
      en: 'Full compliance with St. Cloud & Osceola County lakeside fertilizer ordinances and Canoe Creek HOA curb standards.',
      es: 'Cumplimiento total con ordenanzas de fertilización frente al lago en Osceola y estándares de HOA.',
      pt: 'Conformidade total com normas ambientais de lagos do Condado de Osceola e padrões de HOA.',
    },
    faqs: [
      {
        q: {
          en: 'How much does weekly lawn service cost in St. Cloud, FL?',
          es: '¿Cuánto cuesta el corte semanal en St. Cloud, FL?',
          pt: 'Quanto custa o corte semanal em St. Cloud, FL?',
        },
        a: {
          en: 'Standard quarter-acre St. Cloud lots range from $45 to $65 per visit including mowing, crisp edging, trimming, and full blow-off.',
          es: 'Los lotes estándar en St. Cloud van de $45 a $65 por visita, incluyendo corte, perfilado y limpieza completa.',
          pt: 'Lotes padrão em St. Cloud variam de $45 a $65 por visita, incluindo corte, acabamento e limpeza completa.',
        },
      },
      {
        q: {
          en: 'What happens if afternoon thunderstorms hit St. Cloud on my service day?',
          es: '¿Qué pasa si llueve fuerte en St. Cloud el día de mi servicio?',
          pt: 'O que acontece se chover forte em St. Cloud no dia do meu serviço?',
        },
        a: {
          en: 'Our live radar monitor shifts affected routes automatically and sends a polite update to your phone with your exact next window.',
          es: 'Nuestro monitor de radar ajusta la ruta automáticamente y le envía un aviso con su próximo horario exacto.',
          pt: 'Nosso monitor de radar ajusta a rota automaticamente e envia um aviso com seu novo horário exato.',
        },
      },
    ],
  },
  {
    slug: 'lake-nona',
    name: 'Lake Nona',
    county: 'Orange County',
    zipCodes: ['32827', '32832'],
    lat: 28.3879,
    lng: -81.2797,
    turfFocus: 'Empire Zoysia & St. Augustine Palmetto Precision Cuts',
    palmFocus: 'Sculpted Sylvester, Royal & Multi-Trunk Roebelenii Palms',
    tagline: {
      en: 'Architectural Curb Appeal for Laureate Park, Eagle Creek & Lake Nona Estates',
      es: 'Estética Arquitectónica para Laureate Park, Eagle Creek y Lake Nona',
      pt: 'Estética Arquitetônica para Laureate Park, Eagle Creek e Lake Nona',
    },
    description: {
      en: 'Strict HOA precision mowing, clean travertine border detailing, and designer palm trimming engineered for Lake Nona master-planned communities.',
      es: 'Corte de precisión para HOA exigentes, detallado junto a adoquines y poda estética de palmeras en Lake Nona.',
      pt: 'Corte de precisão para HOAs exigentes, acabamento em pedras e poda estética de palmeiras em Lake Nona.',
    },
    hoaNote: {
      en: 'Engineered to pass Laureate Park, VillageWalk, and NorthLake Park HOA architectural inspections effortlessly.',
      es: 'Diseñado para aprobar inspecciones de HOA en Laureate Park, VillageWalk y NorthLake Park sin inconvenientes.',
      pt: 'Projetado para atender rigorosamente às inspeções de HOA em Laureate Park, VillageWalk e NorthLake Park.',
    },
    faqs: [
      {
        q: {
          en: 'Do you service Laureate Park and Eagle Creek HOAs in Lake Nona?',
          es: '¿Atienden comunidades HOA como Laureate Park y Eagle Creek en Lake Nona?',
          pt: 'Vocês atendem condomínios como Laureate Park e Eagle Creek em Lake Nona?',
        },
        a: {
          en: 'Yes. We run dedicated Tuesday and Thursday routes in 32827 and 32832 with exact Zoysia and St. Augustine blade heights.',
          es: 'Sí. Tenemos rutas dedicadas los martes y jueves en 32827 y 32832 con altura exacta de corte.',
          pt: 'Sim. Temos rotas dedicadas às terças e quintas em 32827 e 32832 com altura exata de corte.',
        },
      },
    ],
  },
  {
    slug: 'kissimmee',
    name: 'Kissimmee',
    county: 'Osceola County',
    zipCodes: ['34741', '34743', '34744', '34746', '34747'],
    lat: 28.2919,
    lng: -81.4076,
    turfFocus: 'St. Augustine Floratam & High-Traffic Vacation Home Turf',
    palmFocus: 'Bismarck, Foxtail & Canary Island Date Palms',
    tagline: {
      en: 'Reliable Residential & Resort-Corridor Grounds Care Across Kissimmee',
      es: 'Cuidado Confiable para Hogares y Propiedades en Kissimmee',
      pt: 'Cuidado Confiável para Residências e Condomínios em Kissimmee',
    },
    description: {
      en: 'Consistent scheduled care with photo proof after every visit—ideal for primary homeowners and busy property managers in Kissimmee and Buena Ventura Lakes.',
      es: 'Servicio puntual con fotos verificadas tras cada visita—ideal para familias y administradores de propiedades en Kissimmee.',
      pt: 'Atendimento pontual com fotos verificadas após cada visita—ideal para famílias e gestores de imóveis em Kissimmee.',
    },
    hoaNote: {
      en: 'Zero-hassle photo proof records after every cut so remote owners and HOA boards always stay informed.',
      es: 'Registro fotográfico tras cada corte para que propietarios y juntas HOA estén siempre informados.',
      pt: 'Registro fotográfico após cada corte para que proprietários e associações HOA tenham tranquilidade total.',
    },
    faqs: [
      {
        q: {
          en: 'Do I receive before and after photos if I am traveling or manage a Kissimmee home?',
          es: '¿Recibo fotos de antes y después si estoy de viaje o administro una casa en Kissimmee?',
          pt: 'Recebo fotos de antes e depois se estiver viajando ou gerenciando um imóvel em Kissimmee?',
        },
        a: {
          en: 'Every completed visit includes timestamped Before & After photos visible right in your Client Portal or via your property gate tag.',
          es: 'Cada visita completada incluye fotos de Antes y Después con hora exacta en su Portal de Cliente.',
          pt: 'Cada visita concluída inclui fotos de Antes e Depois com horário registrado no seu Portal do Cliente.',
        },
      },
    ],
  },
  {
    slug: 'harmony',
    name: 'Harmony',
    county: 'Osceola County',
    zipCodes: ['34773'],
    lat: 28.1912,
    lng: -81.1445,
    turfFocus: 'Florida-Friendly Native Buffers & Zoysia Lawns',
    palmFocus: 'Native Sabal Palms & Low-Water Ornamentals',
    tagline: {
      en: 'Eco-Minded Lawn & Native Bed Care Tailored for Harmony Estates',
      es: 'Cuidado Ecológico de Césped y Jardines Nativos para Harmony',
      pt: 'Cuidado Ecológico de Gramados e Jardins Nativos para Harmony',
    },
    description: {
      en: 'Gentle, precision turf maintenance and Florida-native mulch bed restoration built around Harmony’s dark-sky conservation guidelines.',
      es: 'Mantenimiento preciso de césped y canteros nativos respetando las normas de conservación de Harmony.',
      pt: 'Manutenção precisa de gramados e canteiros nativos seguindo as diretrizes ambientais de Harmony.',
    },
    hoaNote: {
      en: 'Supports Harmony CDD & HOA native-plant buffer standards and low-impact edge control.',
      es: 'Cumple con las normas de vegetación nativa del CDD y HOA de Harmony.',
      pt: 'Atende integralmente às normas de preservação nativa do CDD e HOA de Harmony.',
    },
    faqs: [
      {
        q: {
          en: 'Can you maintain Florida-native beds without heavy chemical herbicides in Harmony?',
          es: '¿Pueden mantener jardines nativos en Harmony sin químicos agresivos?',
          pt: 'Vocês mantêm canteiros nativos em Harmony sem uso excessivo de químicos?',
        },
        a: {
          en: 'Yes, we hand-weed ornamental beds and apply clean cypress mulch layers for natural moisture retention.',
          es: 'Sí, deshierbamos manualmente los canteros y aplicamos mulch de ciprés para retener humedad.',
          pt: 'Sim, fazemos capina manual nos canteiros e aplicamos mulch de cipreste para retenção natural de umidade.',
        },
      },
    ],
  },
  {
    slug: 'narcoossee',
    name: 'Narcoossee',
    county: 'Osceola County',
    zipCodes: ['34771'],
    lat: 28.3134,
    lng: -81.2392,
    turfFocus: 'Acreage St. Augustine, Bahia & Large-Lot Zero-Turn Routes',
    palmFocus: 'Oak Canopy Clearance, Pine Straw & Palm Clusters',
    tagline: {
      en: 'Acreage Mowing, Oak Trimming & Sod Restoration Along Narcoossee Rd',
      es: 'Corte de Parcelas Amplias, Poda y Césped en el Corredor Narcoossee',
      pt: 'Corte de Grandes Áreas, Podas e Grama no Corredor Narcoossee',
    },
    description: {
      en: 'Commercial-grade 60-inch zero-turn striping, driveway culvert clearing, and sod installation for Narcoossee acreage and new-construction homes.',
      es: 'Equipos comerciales de 60 pulgadas, limpieza de desagües e instalación de césped para terrenos amplios en Narcoossee.',
      pt: 'Equipamentos comerciais de 60 polegadas, limpeza de valas e instalação de grama para terrenos amplos em Narcoossee.',
    },
    hoaNote: {
      en: 'Equipped for both half-acre to multi-acre lots and new Narcoossee gated subdivisions.',
      es: 'Equipados tanto para lotes de medio acre como para nuevas urbanizaciones cerradas en Narcoossee.',
      pt: 'Equipados tanto para lotes amplos quanto para novos condomínios fechados em Narcoossee.',
    },
    faqs: [
      {
        q: {
          en: 'Do you handle new-construction sod and mulch upgrades in Narcoossee?',
          es: '¿Realizan mejoras de césped y mulch en casas nuevas de Narcoossee?',
          pt: 'Vocês fazem melhorias de grama e paisagismo em casas novas de Narcoossee?',
        },
        a: {
          en: 'Yes—we upgrade builder-grade yards with fresh Floratam pallets, dark mulch beds, and specimen palms.',
          es: 'Sí—transformamos patios básicos de constructora con césped Floratam fresco, mulch y palmeras.',
          pt: 'Sim—transformamos quintais padrão de construtora com placas frescas de Floratam, mulch e palmeiras.',
        },
      },
    ],
  },
  {
    slug: 'hunters-creek',
    name: 'Hunters Creek',
    county: 'Orange County',
    zipCodes: ['32837'],
    lat: 28.3568,
    lng: -81.4258,
    turfFocus: 'St. Augustine Lawn Striping & Mature Shade-Bed Care',
    palmFocus: 'Queen Palms, Crape Myrtles & Hedge Sculpting',
    tagline: {
      en: 'Award-Worthy Curb Appeal for Hunters Creek Villages Since 2006',
      es: 'Imagen Impecable para las Villas de Hunters Creek Desde 2006',
      pt: 'Aparência Impecável para as Vilas de Hunters Creek Desde 2006',
    },
    description: {
      en: 'Quiet, detail-driven crews keeping Hunters Creek front lawns, sculpted hedges, and oak-shaded beds pristine year-round.',
      es: 'Cuadrillas detallistas manteniendo céspedes, setos esculpidos y jardines bajo robles impecables todo el año.',
      pt: 'Equipes detalhistas mantendo gramados, cercas vivas esculpidas e jardins impecáveis o ano todo.',
    },
    hoaNote: {
      en: 'Tailored to Hunters Creek Community Association standards for hedge height, driveway edging, and weed-free beds.',
      es: 'Adaptado a las normas de la Asociación Comunitaria de Hunters Creek.',
      pt: 'Adaptado às normas da Associação Comunitária de Hunters Creek.',
    },
    faqs: [
      {
        q: {
          en: 'Can you sculpt tall privacy hedges and clean oak leaves in Hunters Creek?',
          es: '¿Podan setos altos de privacidad y recogen hojas de roble en Hunters Creek?',
          pt: 'Vocês podam cercas vivas altas e recolhem folhas de carvalho em Hunters Creek?',
        },
        a: {
          en: 'Yes—seasonal hedge shaping and spring oak-leaf cleanups are available as one-tap add-ons or bundled plans.',
          es: 'Sí—la poda de setos y limpieza de hojas de roble están disponibles como adicionales o en planes mensuales.',
          pt: 'Sim—poda de cercas vivas e limpeza de folhas estão disponíveis como adicionais ou em planos mensais.',
        },
      },
    ],
  },
  {
    slug: 'winter-park',
    name: 'Winter Park',
    county: 'Orange County',
    zipCodes: ['32789', '32792'],
    lat: 28.5999,
    lng: -81.3392,
    turfFocus: 'Fine Zoysia Estates, Brick-Street Borders & Shade Gardens',
    palmFocus: 'Specimen Sylvester Palms, Camellias & Podocarpus Hedges',
    tagline: {
      en: 'White-Glove Estate Grounds & Brick-Border Precision in Winter Park',
      es: 'Cuidado Exclusivo de Residencias y Jardines Clásicos en Winter Park',
      pt: 'Cuidado Exclusivo de Residências e Jardins Clássicos em Winter Park',
    },
    description: {
      en: 'Boutique estate maintenance respecting brick avenues, mature azaleas, manicured podocarpus privacy walls, and fine-bladed turf.',
      es: 'Mantenimiento boutique respetando avenidas de ladrillo, azaleas maduras, setos de podocarpus y césped fino.',
      pt: 'Manutenção boutique respeitando ruas históricas, azaleias maduras, cercas de podocarpus e gramados finos.',
    },
    hoaNote: {
      en: 'Careful hand-trimming around historic brick walkways, wrought-iron gates, and specimen ornamentals.',
      es: 'Recorte cuidadoso alrededor de caminos de ladrillo histórico y portones ornamentales.',
      pt: 'Acabamento cuidadoso ao redor de calçadas históricas de tijolos e jardins ornamentais.',
    },
    faqs: [
      {
        q: {
          en: 'Do you offer bi-weekly or weekly white-glove estate care in Winter Park?',
          es: '¿Ofrecen cuidado semanal o quincenal para residencias en Winter Park?',
          pt: 'Vocês oferecem manutenção semanal ou quinzenal em Winter Park?',
        },
        a: {
          en: 'Yes—weekly summer cuts (April–October) transitioning smoothly to bi-weekly winter maintenance.',
          es: 'Sí—cortes semanales en verano (abril–octubre) con transición quincenal en invierno.',
          pt: 'Sim—cortes semanais no verão (abril–outubro) com transição quinzenal no inverno.',
        },
      },
    ],
  },
];

export function getNeighborhoodBySlug(slug: string): NeighborhoodDefinition | undefined {
  return NEIGHBORHOODS.find((n) => n.slug === slug);
}

export function getServiceById(id: string): ServiceDefinition {
  return SERVICE_CATALOG.find((s) => s.id === id) || SERVICE_CATALOG[0];
}

export function estimateQuoteCents(
  serviceId: string,
  lotSizeTier: 'compact' | 'standard' | 'estate' | 'acreage',
): { minCents: bigint; maxCents: bigint } {
  const svc = getServiceById(serviceId);
  const multiplierPct: Record<typeof lotSizeTier, bigint> = {
    compact: 100n,
    standard: 120n,
    estate: 165n,
    acreage: 225n,
  };
  const mult = multiplierPct[lotSizeTier] || 120n;
  const minCents = (BigInt(svc.basePriceCents) * mult) / 100n;
  const maxCents = (BigInt(svc.maxPriceCents) * mult) / 100n;
  return { minCents, maxCents };
}
