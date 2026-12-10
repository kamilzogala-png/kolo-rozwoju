// Stałe aplikacji: obszary, aktywności startowe, pytania.

export const AREAS = [
  { id: 'przyjazn', name: 'Przyjaźń', q: 'Czy miałem czas dla przyjaciół?', color: '#FFD23F' },
  { id: 'cialo', name: 'Ciało', q: 'Trening, sen, jedzenie?', color: '#FF8A3D' },
  { id: 'umysl', name: 'Umysł', q: 'Skupienie, spokój, odpoczynek?', color: '#5EEAD4' },
  { id: 'duch', name: 'Duch', q: 'Chwile ciszy i refleksji?', color: '#C4B5FD' },
  { id: 'misja', name: 'Misja', q: 'Czy robiłem coś, co ma dla mnie sens?', color: '#7DD3FC' },
  { id: 'finanse', name: 'Finanse', q: 'Oszczędności i budżet zgodnie z planem?', color: '#A3E635' },
  { id: 'rozwoj', name: 'Rozwój', q: 'Czego nowego się nauczyłem?', color: '#F9A8D4' },
  { id: 'rodzina', name: 'Rodzina', q: 'Czas i uwaga dla rodziny?', color: '#FDBA74' },
  { id: 'milosc', name: 'Miłość', q: 'Jakość czasu we dwoje?', color: '#FF8FA3' },
];
export const AREA_IDS = AREAS.map((a) => a.id);
export const areaName = (id) => (AREAS.find((a) => a.id === id) || { name: id }).name;

export const BUDGET_TYPE_ID = 'budzet';

// tiers: [ile po 100%, ile po 50%], dalej 20%. hardCap: powyżej = 0 XP.
export const DEFAULT_TYPES = [
  { id: 'trening', name: 'Trening', xp: 10, shares: [{ area: 'cialo', w: 1 }], rhythm: 'week', tiers: [4, 2], hardCap: null },
  { id: 'ksiazka', name: 'Przeczytana książka', xp: 60, shares: [{ area: 'umysl', w: 2 }, { area: 'rozwoj', w: 1 }], rhythm: 'month', tiers: [2, 2], hardCap: null },
  { id: 'przyjaciele', name: 'Czas z przyjaciółmi', xp: 15, shares: [{ area: 'przyjazn', w: 1 }], rhythm: 'week', tiers: [2, 2], hardCap: null },
  { id: 'rodzina', name: 'Czas z rodziną', xp: 15, shares: [{ area: 'rodzina', w: 1 }], rhythm: 'week', tiers: [3, 2], hardCap: null },
  { id: 'randka', name: 'Randka', xp: 20, shares: [{ area: 'milosc', w: 1 }], rhythm: 'week', tiers: [2, 1], hardCap: null },
  { id: 'medytacja', name: 'Medytacja lub cisza', xp: 5, shares: [{ area: 'duch', w: 1 }], rhythm: 'day', tiers: [1, 1], hardCap: null },
  { id: 'krok', name: 'Krok ku celowi', xp: 30, shares: [{ area: 'misja', w: 1 }], rhythm: 'week', tiers: [3, 2], hardCap: null },
  { id: BUDGET_TYPE_ID, name: 'Miesiąc zgodny z budżetem', xp: 50, shares: [{ area: 'finanse', w: 1 }], rhythm: 'month', tiers: [1, 0], hardCap: 1, hidden: true },
];

export const CUSTOM_TIERS = { day: [1, 1], week: [3, 2], month: [12, 8] };
export const RHYTHM_LABEL = { day: 'dziennie', week: 'tygodniowo', month: 'miesięcznie' };
export const RHYTHM_PERIOD = { day: 'dziś', week: 'w tym tygodniu', month: 'w tym miesiącu' };
export const XP_CHOICES = [5, 15, 30, 60];

export const MONTHLY_QUESTIONS = ['Co się udało?', 'Co przeszkodziło?', 'Czego się nauczyłem?'];
export const YEARLY_QUESTIONS = ['Z czego jestem najbardziej dumny w tym roku?', 'Z czym chcę skończyć?'];

export const SUGGESTED = {
  monthly: ['Co dało mi najwięcej energii?', 'Co mnie najbardziej zmęczyło?', 'Za co jestem wdzięczny?',
    'Komu poświęciłem za mało czasu?', 'Co zrobię inaczej za miesiąc?', 'Z czego mogę zrezygnować?'],
  yearly: ['Jaka decyzja zmieniła najwięcej?', 'Którą relację chcę pogłębić?', 'Czego bałem się niepotrzebnie?',
    'Jak ma wyglądać mój zwykły dzień za rok?', 'Jedno słowo na przyszły rok?'],
};

export const WEEKLY_QUESTIONS = [
  'Co dało Ci w tym tygodniu najwięcej energii?',
  'Za co jesteś dziś wdzięczny?',
  'Co w tym tygodniu poszło lepiej, niż myślałeś?',
  'Komu chcesz poświęcić więcej uwagi w przyszłym tygodniu?',
  'Co odłożyłeś i dlaczego?',
  'Kiedy w tym tygodniu czułeś spokój?',
  'Czego się nauczyłeś w tym tygodniu?',
  'Jaki jeden mały krok zrobisz w przyszłym tygodniu?',
  'Co Cię w tym tygodniu zaskoczyło?',
  'Z czego jesteś dumny w tym tygodniu?',
];

// Kolory karty PDF i kafelków kolekcji (ze szkicu).
export const CARD = { bg: '#3B22A8', track: '#5B45C2', avg: '#BE185D', level: '#C2410C', xp: '#0F766E', badge: '#FFD23F', badgeText: '#2A1B00' };
export const COLLECTION_COLORS = ['#BE185D', '#C2410C', '#0F766E', '#3446C8', '#6D28D9', '#15803D'];
