// The preloaded bots: three legends, built from their public-domain games
// (scripts/legends.py, scripts/legend_bank.py). Their faces are made by the app's own photo
// path from free photographs (scripts/legend_faces.mjs: sources, licences, sha256); `parts`
// is the drawn face underneath, used if the pixels are ever missing.
// `opens`: the commonest first move as White in each bundled book (start position counts).
export const LEGENDS = [
  { slug: "morphy", name: "Paul Morphy", short: "Morphy", monogram: "M", place: "New Orleans", life: "1837–1884",
    bio: "In 1858 he beat the best players in Europe, then walked away from the game.", rating: 2500,
    opens: { move: "1.e4", uci: "e2e4", share: 1 },
    face: { ink: "#4E3116", ground: "#F5E7B8", accent: "#E2412B", parts: { head: "long", hair: "sides", hat: "tophat", eyes: "bead", brows: "arch", nose: "long", mouth: "line", beard: "none", wear: "bowtie", glasses: "none", cheeks: "none", ears: "plain" }, px: "AAAAAAAAAAAAAABVRQAAAAAAABVQBQAAAABAVVUVAAAAAEAVVVUAAAAAUERUFQAAAEAQVFUVAAAAUFUAQFUAAABQVREBUAUAAEBVVQFAFQAAUFVVFUAFAABQVQUAQAQAAFAVAABAEAAAUAUAAAAQAABURQFAARAAAFRFAUABBAAAVBUAAEABAABUFQABUAEAAFAVAAFQBAAAUBUAARAAAABAAAAEQAAAAEABAAAAAQAAAAFQBQAUAABAAAAAABAAAFQBAAAABAAAVQAAAAAUAEARBQAAABQAVEUEAAAAFAVVARAAAABEVUVFEAAAAERVVRAQAAAAFVVVRFVRAFBVVA==" } },
  { slug: "capablanca", name: "José Raúl Capablanca", short: "Capablanca", monogram: "C", place: "Havana", life: "1888–1942",
    bio: "World Champion from 1921 to 1927. He made the hardest positions look simple.", rating: 2650,
    opens: { move: "1.d4", uci: "d2d4", share: 0.542 },
    face: { ink: "#1B2B52", ground: "#D3E3F3", accent: "#E9A21F", parts: { head: "oval", hair: "slick", hat: "none", eyes: "dot", brows: "line", nose: "line", mouth: "smirk", beard: "none", wear: "tie", glasses: "none", cheeks: "none", ears: "plain" }, px: "AAAAEAAAAAAAAABVAAAAAAAAQFUBAAAAAAAAUBUAAAAAAEBVVQEAAAAAQFVVFQAAAABAVREUAAAAAEAFAFAAAAAAQAEAQAEAAABAAQBAAQAAAEABAEABAAAAQAEAAAEAAABAAQAAAQAAAFABAAAFAABAUAAAAAUAAEAVBUAFBQAAQAUFQFEFAABABAABQAEAAEAAAAFAAAAAAAUAARAAAAAABAAEQAAAAAAEAABAAAAAAAUAAEAAAABAAVAFQAAAABAAQFVQAQBAFUAABVAAAEAVAAEAVAAAVBVABAAVAAAFVQAAQAUAAABEABRVAQAAEAABQFABAAAQAAAAQAEAAA==" } },
  { slug: "tal", name: "Mikhail Tal", short: "Tal", monogram: "T", place: "Riga", life: "1936–1992",
    bio: "World Champion from 1960 to 1961. The Magician from Riga.", rating: 2600,
    opens: { move: "1.e4", uci: "e2e4", share: 0.606 },
    face: { ink: "#1E4A2E", ground: "#D2EBDA", accent: "#E2412B", parts: { head: "long", hair: "part", hat: "none", eyes: "stare", brows: "thick", nose: "long", mouth: "line", beard: "none", wear: "collar", glasses: "none", cheeks: "none", ears: "plain" }, px: "AAAAAAAAAAAAAAAAFQAAAAAAAFAQAAAAAAAABEAUAAAAAEABAAUAAAAAFQAAEQAAAEAAAAARAAAAAAEAABEAAAAAAQAAQAAAAAABAAAAAQAAQAAAAEABAAAUAAAAAAEAAAQAAAAFBAAAQAAAQAUBAABAQAFARQEAABBAAUAFBQAAEAAAAAARAAAQAEAAAAEAAAABQAAAAQAAAARAAEAAAAAARBAAEQAAAABQAAAEAAAAAFRRBQQAAAAAUVVERAAAAFBUVUUQBQAARFVVRQBQAQBBVVVBEAABUERVVUUQBBQFBVVVAVQEVQAFVFUVAABVAAEAVRUEUBUAUQBUBRRAVA==" } },
];
export const legend = slug => LEGENDS.find(l => l.slug === slug) || null;
