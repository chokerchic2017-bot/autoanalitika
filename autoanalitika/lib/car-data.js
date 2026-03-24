export const BRANDS = {
  "Volkswagen": ["Golf", "Passat", "Polo", "Tiguan", "Touran", "T-Roc", "Arteon", "Caddy", "Touareg"],
  "Mercedes-Benz": ["C-Class", "E-Class", "A-Class", "B-Class", "GLC", "GLE", "CLA", "GLA", "S-Class"],
  "BMW": ["3 Series", "5 Series", "1 Series", "X1", "X3", "X5", "2 Series", "4 Series"],
  "Audi": ["A3", "A4", "A6", "Q3", "Q5", "Q7", "A1", "A5", "TT"],
  "Opel": ["Astra", "Corsa", "Insignia", "Mokka", "Crossland", "Grandland", "Zafira"],
  "Renault": ["Clio", "Megane", "Kadjar", "Captur", "Scenic", "Talisman"],
  "Peugeot": ["208", "308", "3008", "2008", "5008", "508"],
  "Toyota": ["Corolla", "Yaris", "RAV4", "C-HR", "Camry", "Hilux", "Auris"],
  "Škoda": ["Octavia", "Fabia", "Superb", "Kodiaq", "Karoq", "Kamiq", "Scala"],
  "Ford": ["Focus", "Fiesta", "Kuga", "Mondeo", "Puma", "EcoSport"],
  "Hyundai": ["Tucson", "i30", "i20", "Kona", "Santa Fe", "i10"],
  "Kia": ["Ceed", "Sportage", "Picanto", "Stonic", "Niro", "Sorento"],
  "Fiat": ["Punto", "500", "Panda", "Tipo", "500X", "500L"],
  "Citroën": ["C3", "C4", "C5 Aircross", "Berlingo"],
  "Seat": ["Leon", "Ibiza", "Arona", "Ateca", "Tarraco"],
  "Dacia": ["Duster", "Sandero", "Logan", "Jogger"],
  "Nissan": ["Qashqai", "Juke", "X-Trail", "Micra", "Leaf"],
  "Mazda": ["3", "6", "CX-3", "CX-5", "CX-30"],
};

export const YEARS = Array.from({ length: 26 }, (_, i) => 2025 - i);

export const FUELS = {
  mk: ["Дизел", "Бензин", "Хибрид", "Електричен", "LPG"],
  sq: ["Dizel", "Benzinë", "Hibrid", "Elektrik", "LPG"],
};

export const TRANSMISSIONS = {
  mk: ["Механички", "Автоматски"],
  sq: ["Manual", "Automatik"],
};

export const BODIES = {
  mk: ["Седан", "Хечбек", "СУВ", "Караван", "Купе", "Кабрио", "Мини Ван"],
  sq: ["Sedan", "Hatchback", "SUV", "Karavan", "Coupe", "Kabrio", "Minivan"],
};

export const ORIGINS = {
  mk: ["Германија", "Италија", "Швајцарија", "Холандија", "Франција", "Македонија", "Друго"],
  sq: ["Gjermani", "Itali", "Zvicër", "Holandë", "Francë", "Maqedoni", "Tjetër"],
};

export const CITIES = [
  "Скопје", "Битола", "Тетово", "Куманово", "Прилеп", 
  "Охрид", "Велес", "Штип", "Гостивар", "Кавадарци",
  "Струмица", "Кочани", "Кичево", "Струга", "Гевгелија"
];

export const SOURCES = ["manual", "dealer", "consumer", "scraped"];
