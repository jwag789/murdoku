/* Hand-authored crime scenes. The generator scatters the props and writes the clues. */

export const MAPS = [
  {
    id: 'bakery',
    roles: ['Baker', 'Customer'],
    title: 'Trouble at the Bakery',
    difficulty: 'easy',
    blurb: 'The morning bake was ruined. So was {victim}.',
    areas: { K: 'Kitchen', C: 'Shop Front', S: 'Storeroom' },
    layout: [
      'KKKKCC',
      'KKKCCC',
      'KKCCCC',
      'SSSCCC',
      'SSSSCC',
      'SSSSSC'
    ],
    props: ['oven', 'table', 'sack', 'box', 'trolley', 'mixer', 'chair', 'stool', 'carpet'],
    cast: [
      ['Agatha', 'f'], ['Bertram', 'm'], ['Cecily', 'f'],
      ['Desmond', 'm'], ['Esme', 'f'], ['Fergus', 'm']
    ]
  },
  {
    id: 'campsite',
    roles: ['Scout', 'Visitor'],
    title: 'The Campsite',
    difficulty: 'easy',
    blurb: 'Six friends, one lake, and {victim} never coming back to the fire.',
    areas: { W: 'Woods', C: 'Clearing', L: 'Lakeshore' },
    layout: [
      'WWWCCC',
      'WWCCCC',
      'WWCCCL',
      'WCCCLL',
      'WCCLLL',
      'WCCLLL'
    ],
    props: ['tree', 'shrub', 'boulder', 'tent', 'campfire', 'bench', 'chair', 'boat'],
    cast: [
      ['Agnes', 'f'], ['Barnaby', 'm'], ['Clara', 'f'],
      ['Dermot', 'm'], ['Elspeth', 'f'], ['Felix', 'm']
    ]
  },

  {
    id: 'dinner-party',
    roles: ['Resident', 'Guest'],
    title: 'Death at the Dinner Party',
    difficulty: 'medium',
    blurb: 'The soup course was served. The fish course never was.',
    areas: { K: 'Kitchen', H: 'Hall', D: 'Dining Room', P: 'Parlour', C: 'Conservatory' },
    layout: [
      'KKKKHHDDD',
      'KKKHHHDDD',
      'KKHHHDDDD',
      'PPHHHHDDD',
      'PPPHHHHDD',
      'PPPPHHCCC',
      'PPPPHCCCC',
      'PPPPCCCCC',
      'PPPCCCCCC'
    ],
    props: ['table', 'vase', 'piano', 'clock', 'fireplace', 'shelf', 'plant', 'statue', 'chair', 'armchair', 'carpet'],
    cast: [
      ['Arthur', 'm'], ['Bridget', 'f'], ['Colm', 'm'],
      ['Daphne', 'f'], ['Elliot', 'm'], ['Fenella', 'f'],
      ['Godfrey', 'm'], ['Hilda', 'f'], ['Ira', 'm']
    ]
  },
  {
    id: 'walled-garden',
    roles: ['Gardener', 'Visitor'],
    title: 'The Walled Garden',
    difficulty: 'medium',
    blurb: 'Eight gardeners, one prize marrow, and {victim} face-down among them.',
    areas: { R: 'Rose Garden', G: 'Greenhouse', O: 'Orchard', T: 'Terrace' },
    layout: [
      'RRRRGGGG',
      'RRRRGGGG',
      'RRROOGGG',
      'RROOOOGG',
      'TTOOOOOG',
      'TTTOOOOO',
      'TTTTOOOO',
      'TTTTTOOO'
    ],
    props: ['tree', 'shrub', 'fountain', 'statue', 'plant', 'boulder', 'flowers', 'bench', 'chair'],
    cast: [
      ['Adele', 'f'], ['Bruno', 'm'], ['Constance', 'f'],
      ['Duncan', 'm'], ['Eloise', 'f'], ['Fitz', 'm'],
      ['Golda', 'f'], ['Hamish', 'm']
    ]
  },
  {
    id: 'wexford',
    roles: ['Railwayman', 'Passenger'],
    title: 'Last Train to Wexford',
    difficulty: 'medium',
    blurb: 'The 11:42 was delayed. One passenger was delayed permanently.',
    areas: { T: 'Ticket Hall', W: 'Waiting Room', C: 'Café', H: 'Concourse', P: 'Platform' },
    layout: [
      'TTTTWWWWW',
      'TTTTWWWWW',
      'TTTWWWWCC',
      'TTHHHHCCC',
      'HHHHHHCCC',
      'HHHHHHHCC',
      'HHHPPPPPP',
      'PPPPPPPPP',
      'PPPPPPPPP'
    ],
    props: ['bench', 'suitcase', 'clock', 'trolley', 'plant', 'box', 'chair', 'lamp'],
    cast: [
      ['Agatha', 'f'], ['Bertram', 'm'], ['Cecily', 'f'],
      ['Desmond', 'm'], ['Esme', 'f'], ['Fergus', 'm'],
      ['Greta', 'f'], ['Horace', 'm'], ['Ignatius', 'm']
    ]
  },
  {
    id: 'rooftop-pool',
    roles: ['Member', 'Guest'],
    title: 'The Rooftop Pool',
    difficulty: 'medium',
    blurb: 'Thirty floors up, and someone finally cooled off for good.',
    areas: { B: 'Bar', S: 'Sun Terrace', P: 'Pool', C: 'Cabanas', D: 'Deck' },
    layout: [
      'BBBBSSSS',
      'BBBSSSSS',
      'BBPPPPSS',
      'CCPPPPSS',
      'CCPPPPSS',
      'CCPPPPDD',
      'CCCPPDDD',
      'CCCDDDDD'
    ],
    props: ['lounger', 'parasol', 'cooler', 'plant', 'barrel', 'statue', 'chair', 'carpet'],
    cast: [
      ['Agnes', 'f'], ['Barnaby', 'm'], ['Clara', 'f'],
      ['Dermot', 'm'], ['Elspeth', 'f'], ['Felix', 'm'],
      ['Georgina', 'f'], ['Hugo', 'm']
    ]
  },
  {
    id: 'observatory',
    roles: ['Astronomer', 'Visitor'],
    title: 'Midnight at the Observatory',
    difficulty: 'medium',
    blurb: 'They came to watch the eclipse. Someone watched something else.',
    areas: { D: 'Dome', C: 'Control Room', A: 'Archive', T: 'Terrace' },
    layout: [
      'DDDDDCCCC',
      'DDDDDCCCC',
      'DDDDDCCCC',
      'DDDDCCCCA',
      'TTDDCCCAA',
      'TTTDCCAAA',
      'TTTTCCAAA',
      'TTTTTAAAA',
      'TTTTTAAAA'
    ],
    props: ['telescope', 'desk', 'globe', 'shelf', 'box', 'plant', 'armchair', 'chair', 'carpet'],
    cast: [
      ['Annika', 'f'], ['Basil', 'm'], ['Cosima', 'f'],
      ['Dmitri', 'm'], ['Edda', 'f'], ['Finn', 'm'],
      ['Giselle', 'f'], ['Halvor', 'm'], ['Iris', 'f']
    ]
  },
  {
    id: 'ski-lodge',
    roles: ['Instructor', 'Guest'],
    title: 'The Ski Lodge',
    difficulty: 'medium',
    blurb: 'Snowed in since Tuesday. Down one guest \u2014 {victim} \u2014 since Wednesday.',
    areas: { B: 'Boot Room', L: 'Lounge', K: 'Kitchen', T: 'Terrace', F: 'Fireside' },
    layout: [
      'BBBBLLLLL',
      'BBBLLLLLL',
      'BBBLLLLKK',
      'BBLLLLLKK',
      'TTLLLLLKK',
      'TTTLLLKKK',
      'TTTTLLKKK',
      'TTTTFFFKK',
      'TTTTFFFFK'
    ],
    props: ['firewood', 'skis', 'fireplace', 'armchair', 'table', 'plant', 'box', 'chair', 'carpet', 'boulder'],
    cast: [
      ['Adele', 'f'], ['Bruno', 'm'], ['Constance', 'f'],
      ['Duncan', 'm'], ['Eloise', 'f'], ['Fitz', 'm'],
      ['Golda', 'f'], ['Hamish', 'm'], ['Isolde', 'f']
    ]
  },
  {
    id: 'opera-house',
    roles: ['Performer', 'Patron'],
    title: 'Interval at the Opera',
    difficulty: 'hard',
    blurb: 'The second act never began. {victim} was found before the curtain.',
    areas: { F: 'Foyer', S: 'Stalls', B: 'Boxes', G: 'Backstage', D: 'Dressing Room' },
    layout: [
      'FFFFBBBBBB',
      'FFFFBBBBBB',
      'FFFFFSSBBB',
      'FFFSSSSSBB',
      'SSSSSSSSSB',
      'SSSSSSSSSS',
      'SSSSSSSGGG',
      'DDDSSSGGGG',
      'DDDDGGGGGG',
      'DDDDGGGGGG'
    ],
    props: ['chair', 'bench', 'armchair', 'carpet', 'rug', 'stool', 'table', 'vase',
            'shelf', 'box', 'suitcase', 'lamp', 'barrel',
            'piano', 'statue', 'clock', 'fireplace', 'easel', 'desk'],
    cast: [
      ['Agatha', 'f'], ['Bertram', 'm'], ['Cecily', 'f'],
      ['Desmond', 'm'], ['Esme', 'f'], ['Fergus', 'm'],
      ['Greta', 'f'], ['Horace', 'm'], ['Imogen', 'f'], ['Jasper', 'm']
    ]
  },
  {
    id: 'night-ferry',
    roles: ['Deckhand', 'Passenger'],
    title: 'The Night Ferry',
    difficulty: 'hard',
    blurb: 'Ten passengers boarded at dusk. {victim} did not walk off at dawn.',
    areas: { B: 'Bridge', D: 'Deck', S: 'Saloon', G: 'Galley', C: 'Cabins' },
    layout: [
      'BBBBDDDDDD',
      'BBBBDDDDDD',
      'SSSSSDDDDD',
      'SSSSSSSDDD',
      'SSSSSSSSDD',
      'GGGSSSSSDD',
      'GGGGSSSDDD',
      'GGGGCCCDDD',
      'CCCCCCCDDD',
      'CCCCCCCDDD'
    ],
    props: ['bench', 'chair', 'stool', 'table', 'barrel', 'box', 'suitcase', 'lounger',
            'carpet', 'shelf', 'lamp', 'parasol', 'boat',
            'bed', 'clock', 'cooler', 'sack', 'oven', 'trolley'],
    cast: [
      ['Agnes', 'f'], ['Barnaby', 'm'], ['Clara', 'f'],
      ['Dermot', 'm'], ['Elspeth', 'f'], ['Felix', 'm'],
      ['Georgina', 'f'], ['Hugo', 'm'], ['Iris', 'f'], ['Jules', 'm']
    ]
  },
  {
    id: 'museum',
    roles: ['Curator', 'Visitor'],
    title: 'Closing Time at the Museum',
    difficulty: 'hard',
    blurb: 'The alarm was never raised. {victim} was found under the great skeleton.',
    areas: { H: 'Great Hall', G: 'Gallery', M: 'Mineral Room', W: 'Workshop', Y: 'Courtyard' },
    layout: [
      'HHHHHGGGGG',
      'HHHHHGGGGG',
      'HHHHGGGGGG',
      'HHHHGGGMMM',
      'YYYHHHHMMM',
      'YYYYHHHMMM',
      'YYYYHHMMMM',
      'YYYWWWMMMM',
      'YYWWWWWMMM',
      'WWWWWWWMMM'
    ],
    props: ['bench', 'chair', 'carpet', 'table', 'vase', 'shelf', 'boulder', 'plant',
            'tree', 'shrub', 'box', 'barrel', 'stool', 'lamp',
            'statue', 'fountain', 'globe', 'telescope', 'easel', 'desk'],
    cast: [
      ['Annika', 'f'], ['Basil', 'm'], ['Cosima', 'f'],
      ['Dmitri', 'm'], ['Edda', 'f'], ['Finn', 'm'],
      ['Giselle', 'f'], ['Halvor', 'm'], ['Iris', 'f'], ['Joachim', 'm']
    ]
  },
  {
    id: 'grand-hotel',
    roles: ['Porter', 'Guest'],
    title: 'The Grand Hotel',
    difficulty: 'expert',
    blurb: 'The night porter found the door ajar. {victim} had not rung for anyone.',
    areas: { L: 'Lobby', B: 'Ballroom', T: 'Terrace', S: 'Suites', K: 'Kitchen', C: 'Cellar' },
    layout: [
      'LLLLLBBBBBBB',
      'LLLLLBBBBBBB',
      'LLLLLBBBBBBB',
      'LLLLLLBBBBBB',
      'TTTLLLLBBBBB',
      'TTTTLLLLSSSS',
      'TTTTTLLLSSSS',
      'TTTTTKKKSSSS',
      'TTTTKKKKSSSS',
      'CCCKKKKKSSSS',
      'CCCCKKKKSSSS',
      'CCCCCKKKSSSS'
    ],
    props: ['chair', 'armchair', 'bench', 'stool', 'carpet', 'rug', 'table', 'vase',
            'shelf', 'lamp', 'plant', 'parasol', 'barrel', 'box', 'suitcase', 'flowers',
            'piano', 'clock', 'fireplace', 'statue', 'bed', 'trolley', 'tv', 'desk'],
    cast: [
      ['Anneke', 'f'], ['Bertram', 'm'], ['Cosima', 'f'], ['Dermot', 'm'],
      ['Esme', 'f'], ['Fergus', 'm'], ['Greta', 'f'], ['Hugo', 'm'],
      ['Iris', 'f'], ['Jonas', 'm'], ['Katya', 'f'], ['Konrad', 'm']
    ]
  },
  {
    id: 'night-market',
    roles: ['Trader', 'Shopper'],
    title: 'The Night Market',
    difficulty: 'expert',
    blurb: 'The lanterns were still lit when they found {victim} behind the stalls.',
    areas: { S: 'Stalls', F: 'Food Court', A: 'Alley', C: 'Courtyard', W: 'Warehouse', D: 'Dock' },
    layout: [
      'SSSSSSFFFFFF',
      'SSSSSSFFFFFF',
      'SSSSSFFFFFFF',
      'SSSSSFFFFFFF',
      'AASSSSFFFFFF',
      'AAASSSSFFFFF',
      'AAAACCCCDDDD',
      'AAAACCCCDDDD',
      'AAACCCCCDDDD',
      'WWWCCCCCDDDD',
      'WWWWCCCCDDDD',
      'WWWWWCCCDDDD'
    ],
    props: ['stool', 'bench', 'chair', 'carpet', 'table', 'barrel', 'box', 'sack',
            'suitcase', 'parasol', 'lamp', 'plant', 'flowers', 'shrub', 'vase', 'boat',
            'trolley', 'oven', 'mixer', 'cooler', 'campfire', 'firewood'],
    cast: [
      ['Agnes', 'f'], ['Basil', 'm'], ['Clara', 'f'], ['Duncan', 'm'],
      ['Edda', 'f'], ['Felix', 'm'], ['Golda', 'f'], ['Halvor', 'm'],
      ['Ingrid', 'f'], ['Idris', 'm'], ['Lenore', 'f'], ['Laszlo', 'm']
    ]
  },
  {
    id: 'country-house',
    roles: ['Servant', 'Guest'],
    title: 'A Weekend in the Country',
    difficulty: 'expert',
    blurb: 'The shooting party came back one short. {victim} never left the house.',
    areas: { H: 'Hall', D: 'Drawing Room', L: 'Library', C: 'Conservatory', K: 'Kitchen', G: 'Gardens' },
    layout: [
      'HHHHDDDDDDDD',
      'HHHHDDDDDDDD',
      'HHHHHDDDDDDD',
      'LLHHHHDDDDDD',
      'LLLHHHHDDDDD',
      'LLLLHHHCCCCC',
      'LLLLHHHCCCCC',
      'LLLLKKKCCCCC',
      'LLLKKKKCCCCC',
      'GGGKKKKKCCCC',
      'GGGGKKKKCCCC',
      'GGGGGKKKCCCC'
    ],
    props: ['armchair', 'chair', 'bench', 'stool', 'carpet', 'rug', 'table', 'shelf',
            'vase', 'lamp', 'plant', 'flowers', 'tree', 'shrub', 'boulder', 'box',
            'piano', 'fireplace', 'clock', 'statue', 'fountain', 'globe', 'easel', 'desk'],
    cast: [
      ['Adele', 'f'], ['Barnaby', 'm'], ['Cecily', 'f'], ['Desmond', 'm'],
      ['Eloise', 'f'], ['Fitz', 'm'], ['Harriet', 'f'], ['Hamish', 'm'],
      ['Isolde', 'f'], ['Jasper', 'm'], ['Maeve', 'f'], ['Magnus', 'm']
    ]
  },
  {
    id: 'film-studio',
    roles: ['Actor', 'Stagehand'],
    title: 'Cut! on Stage Nine',
    difficulty: 'expert',
    blurb: 'The director called for quiet on set. {victim} took the note too well.',
    areas: { S: 'Sound Stage', W: 'Wardrobe', M: 'Make-up', O: 'Office',
             P: 'Prop Store', C: 'Canteen', B: 'Backlot' },
    layout: [
      'SSSSSSSWWWWW',
      'SSSSSSSWWWWW',
      'SSSSSSSWWWWW',
      'SSSSSSMMMWWW',
      'SSSSSSMMMMOO',
      'PPPSSSMMMMOO',
      'PPPPCCCCCOOO',
      'PPPPCCCCCOOO',
      'PPPPCCCCCBBB',
      'PPPBBBBBBBBB',
      'PPBBBBBBBBBB',
      'PBBBBBBBBBBB'
    ],
    props: ['chair', 'armchair', 'stool', 'bench', 'carpet', 'rug', 'table', 'lamp',
            'box', 'suitcase', 'trolley', 'desk', 'tv', 'easel', 'shelf', 'plant',
            'vase', 'clock', 'statue', 'piano', 'barrel', 'tree', 'shrub', 'flowers'],
    cast: [
      ['A', 'f'], ['B', 'm'], ['C', 'f'], ['D', 'm'], ['E', 'f'], ['F', 'm'],
      ['G', 'f'], ['H', 'm'], ['I', 'f'], ['J', 'm'], ['K', 'f'], ['L', 'm']
    ]
  },
  {
    id: 'circus',
    roles: ['Acrobat', 'Roustabout'],
    title: 'The Last Night of the Circus',
    difficulty: 'expert',
    blurb: 'The band played the exit march twice. {victim} missed both.',
    areas: { T: 'Ticket Booth', G: 'Grandstand', M: 'Menagerie', R: 'Ring',
             K: 'Cookhouse', C: 'Caravans', W: 'Wagon Yard' },
    layout: [
      'TTGGGGGGGMMM',
      'TTGGGGGGGMMM',
      'TGGGGGGGMMMM',
      'RRRRRRGGMMMM',
      'RRRRRRRMMMMM',
      'RRRRRRRKKKKK',
      'RRRRRRRKKKKK',
      'RRRRRRKKKKKK',
      'CCCCRRWWWKKK',
      'CCCCCWWWWWWW',
      'CCCCCWWWWWWW',
      'CCCCCCWWWWWW'
    ],
    props: ['bench', 'stool', 'chair', 'carpet', 'tent', 'barrel', 'box', 'sack',
            'trolley', 'campfire', 'firewood', 'lamp', 'table', 'cooler', 'oven',
            'parasol', 'tree', 'shrub', 'boulder', 'suitcase', 'statue', 'piano', 'flowers'],
    cast: [
      ['A', 'f'], ['B', 'm'], ['C', 'f'], ['D', 'm'], ['E', 'f'], ['F', 'm'],
      ['G', 'f'], ['H', 'm'], ['I', 'f'], ['J', 'm'], ['K', 'f'], ['L', 'm']
    ]
  },
  {
    id: 'vineyard',
    roles: ['Picker', 'Guest'],
    title: 'The Harvest Supper',
    difficulty: 'expert',
    blurb: 'The last cart came in at dusk. {victim} was not on it.',
    areas: { V: 'Vineyard', P: 'Press House', Y: 'Courtyard', C: 'Cellar',
             T: 'Tasting Room', K: 'Kitchen', H: 'Chapel' },
    layout: [
      'VVVVVVVVPPPP',
      'VVVVVVVVPPPP',
      'VVVVVVVPPPPP',
      'VVVVVVYYYPPP',
      'VVVVYYYYYCCC',
      'TTTTYYYYYCCC',
      'TTTTYYYYCCCC',
      'TTTTTYYKCCCC',
      'TTTTTKKKKCCC',
      'HHHTTKKKKCCC',
      'HHHHKKKKKKCC',
      'HHHHKKKKKKCC'
    ],
    props: ['barrel', 'box', 'sack', 'table', 'chair', 'bench', 'stool', 'rug',
            'carpet', 'armchair', 'tree', 'shrub', 'flowers', 'plant', 'boulder',
            'fountain', 'statue', 'oven', 'shelf', 'vase', 'lamp', 'clock',
            'fireplace', 'trolley', 'piano'],
    cast: [
      ['A', 'f'], ['B', 'm'], ['C', 'f'], ['D', 'm'], ['E', 'f'], ['F', 'm'],
      ['G', 'f'], ['H', 'm'], ['I', 'f'], ['J', 'm'], ['K', 'f'], ['L', 'm']
    ]
  },
  {
    id: 'pier',
    roles: ['Showman', 'Day-tripper'],
    title: 'End of the Pier',
    difficulty: 'expert',
    blurb: 'The tide went out, the band packed up, and {victim} stayed for the encore.',
    areas: { A: 'Arcade', B: 'Bandstand', K: 'Kiosk', P: 'Promenade',
             T: 'Tea Room', O: 'Boathouse', E: 'Beach' },
    layout: [
      'AAAAABBBBBBB',
      'AAAAABBBBBBB',
      'AAAAABBBBBBB',
      'AAAAPPPBBBBB',
      'KKPPPPPPPTTT',
      'KKPPPPPPPTTT',
      'KPPPPPPPTTTT',
      'OOOPPPPTTTTT',
      'OOOOEEEETTTT',
      'OOOOEEEEEEEE',
      'OOOEEEEEEEEE',
      'OOEEEEEEEEEE'
    ],
    props: ['bench', 'chair', 'stool', 'lounger', 'boat', 'carpet', 'parasol', 'table',
            'barrel', 'box', 'cooler', 'lamp', 'piano', 'clock', 'statue', 'telescope',
            'boulder', 'flowers', 'plant', 'trolley', 'suitcase', 'vase', 'shelf', 'tv'],
    cast: [
      ['A', 'f'], ['B', 'm'], ['C', 'f'], ['D', 'm'], ['E', 'f'], ['F', 'm'],
      ['G', 'f'], ['H', 'm'], ['I', 'f'], ['J', 'm'], ['K', 'f'], ['L', 'm']
    ]
  },
  {
    id: 'abbey',
    roles: ['Monk', 'Pilgrim'],
    title: 'Compline at the Abbey',
    difficulty: 'expert',
    blurb: 'The bell rang for night prayer. {victim} did not answer it.',
    areas: { B: 'Bell Tower', N: 'Nave', S: 'Scriptorium', C: 'Cloister',
             D: 'Dormitory', G: 'Herb Garden', R: 'Refectory' },
    layout: [
      'BBNNNNNNNSSS',
      'BBNNNNNNNSSS',
      'BNNNNNNNSSSS',
      'CCCCCNNSSSSS',
      'CCCCCCCSSSSS',
      'CCCCCCCDDDDD',
      'CCCCCCDDDDDD',
      'GGGCCCRRDDDD',
      'GGGGRRRRRDDD',
      'GGGGRRRRRRDD',
      'GGGGGRRRRRRR',
      'GGGGGRRRRRRR'
    ],
    props: ['bench', 'stool', 'chair', 'rug', 'carpet', 'bed', 'table', 'shelf',
            'desk', 'globe', 'easel', 'lamp', 'clock', 'statue', 'fountain', 'fireplace',
            'barrel', 'sack', 'oven', 'tree', 'shrub', 'flowers', 'plant', 'boulder', 'vase'],
    cast: [
      ['A', 'f'], ['B', 'm'], ['C', 'f'], ['D', 'm'], ['E', 'f'], ['F', 'm'],
      ['G', 'f'], ['H', 'm'], ['I', 'f'], ['J', 'm'], ['K', 'f'], ['L', 'm']
    ]
  },
  {
    id: 'airship',
    roles: ['Crewman', 'Passenger'],
    title: 'Dinner Aboard the Zephyr',
    difficulty: 'expert',
    blurb: 'Six thousand feet up, with nowhere to go. {victim} went anyway.',
    areas: { O: 'Observation Deck', B: 'Bridge', L: 'Lounge', D: 'Dining Saloon',
             C: 'Cabins', G: 'Galley', H: 'Cargo Hold' },
    layout: [
      'OOOOOOBBBLLL',
      'OOOOOOBBLLLL',
      'OOOOOLLLLLLL',
      'OOOODDDLLLLL',
      'CCCDDDDDDLLL',
      'CCCDDDDDDGGG',
      'CCCDDDDDGGGG',
      'CCCCDDDGGGGG',
      'CCCCHHHHGGGG',
      'CCCHHHHHHGGG',
      'CCHHHHHHHHHH',
      'CHHHHHHHHHHH'
    ],
    props: ['armchair', 'chair', 'stool', 'bench', 'bed', 'carpet', 'rug', 'table',
            'telescope', 'globe', 'desk', 'lamp', 'clock', 'piano', 'vase', 'plant',
            'shelf', 'trolley', 'oven', 'cooler', 'barrel', 'box', 'suitcase', 'sack'],
    cast: [
      ['A', 'f'], ['B', 'm'], ['C', 'f'], ['D', 'm'], ['E', 'f'], ['F', 'm'],
      ['G', 'f'], ['H', 'm'], ['I', 'f'], ['J', 'm'], ['K', 'f'], ['L', 'm']
    ]
  }
];
