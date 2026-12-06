// The preloaded bots: three legends, built from their public-domain games
// (scripts/legends.py, scripts/legend_bank.py). No portraits of real faces: a monogram.
export const LEGENDS = [
  { slug: "morphy", name: "Paul Morphy", short: "Morphy", monogram: "M", place: "New Orleans", life: "1837–1884",
    bio: "In 1858 he beat the best players in Europe, then walked away from the game.", rating: 2500 },
  { slug: "capablanca", name: "José Raúl Capablanca", short: "Capablanca", monogram: "C", place: "Havana", life: "1888–1942",
    bio: "World Champion from 1921 to 1927. He made the hardest positions look simple.", rating: 2650 },
  { slug: "tal", name: "Mikhail Tal", short: "Tal", monogram: "T", place: "Riga", life: "1936–1992",
    bio: "World Champion from 1960 to 1961. The Magician from Riga.", rating: 2600 },
];
export const legend = slug => LEGENDS.find(l => l.slug === slug) || null;
