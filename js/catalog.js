// Rasmli mashqlar. Rasm 100×80 maydonda chiziqlar bilan chiziladi: tana, jihoz (kulrang), ushlanadigan qism (qizil).
// tur: bar = shtanga, own = o'z vazni, '' = gantel yoki trenajyor
const L = (...d) => d.map((x) => `<path d="M${x}"/>`).join('');
const O = (x, y, r = 9) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const pair = (d) => [d, d.replace(/(\d+),/g, (_, x) => `${100 - x},`)]; // chap va o'ng tomoni bir xil
const floor = L('8,76 92,76');
const legs = pair('50,50 42,72'), sit = pair('50,52 36,56 36,72'), side = ['46,46 42,72', '46,46 52,72'];
const bench = L('16,56 64,56', '24,56 24,74', '58,56 58,74'), lie = '28,47 60,47 74,54 74,72';
const incline = L('24,40 46,66', '40,66 40,75'), lean = '32,34 50,56 68,52 72,72';
const front = (...arms) => L('50,24 50,50', ...legs, ...arms);
const stand = (arm) => L('46,22 46,46', ...side, arm);
const seat = L('26,20 28,58 50,58', '42,58 42,75'), seated = '34,26 36,52 56,54 56,74';

export const PARTS = ["Ko'krak", 'Orqa', 'Yelka', "Qo'l", 'Oyoq', 'Qorin'];
const list = {
  "Ko'krak": [
    ['jim', 'Jim lyoja', 'bar', [20, 46], L(lie, '34,46 34,24'), bench, O(34, 20, 10)],
    ['jim-qiya', 'Jim, qiya skameyka', 'bar', [26, 26], L(lean, '36,38 46,18'), incline, O(48, 14)],
    ['jim-gantel', 'Gantelda jim, yotib', '', [20, 46], L(lie, '34,46 34,24'), bench, L('25,20 43,20')],
    ['jim-qiya-gantel', 'Gantelda jim, qiya skameyka', '', [26, 26], L(lean, '36,38 46,18'), incline, L('38,14 56,14')],
    ['razvodka', "Gantelda qo'l yozish, yotib", '', [50, 40], L('50,50 50,56', ...pair('50,50 26,42 16,26')), L('36,63 64,63', '42,63 42,76', '58,63 58,76'), L(...pair('8,24 24,24'))],
    ['kapalak', 'Kapalak (trenajyor)', '', [50, 14], L('50,24 50,52', ...pair('50,30 30,32 30,16'), ...sit), '', L(...pair('24,10 24,34'))],
    ['kokrak-trenajyor', "Ko'krakdan itarish (trenajyor)", '', [34, 16], L(seated, '35,32 48,40 64,34'), seat, L('67,24 67,44')],
    ['krossover', 'Krossover (blokda)', '', [50, 14], front(...pair('50,29 32,34 42,48')), L(...pair('4,4 40,46')), L(...pair('38,44 44,52'))],
    ['itarilish', 'Yerdan itarilish', 'own', [20, 36], L('29,41 82,66', '34,44 34,68'), L('8,73 92,73'), ''],
    ['brus', 'Brusda itarilish', 'own', [50, 14], L('50,24 50,50', ...pair('50,28 32,32 30,46'), ...pair('50,50 44,68')), L(...pair('30,52 30,76')), L(...pair('22,50 38,50'))],
  ],
  Orqa: [
    ['tepadan', 'Tepadan tortish (blok)', '', [50, 26], L('50,36 50,54', ...pair('50,38 32,32 28,12'), ...pair('50,54 36,58 36,74')), L('50,0 50,10'), L('16,10 84,10')],
    ['tepadan-tor', 'Tepadan tortish, tor ushlab', '', [50, 28], L('50,38 50,54', ...pair('50,40 36,32 44,14'), ...pair('50,54 36,58 36,74')), L('50,0 50,10'), L('40,11 60,11')],
    ['otirib-tortish', "O'tirib tortish (blok)", '', [34, 18], L('34,28 36,56 56,46 74,60', '35,34 46,44 60,40'), L('60,40 98,40', '24,62 48,62'), L('60,33 60,47')],
    ['tortish-trenajyor', "Ko'krak tirab tortish (trenajyor)", '', [34, 16], L(seated, '35,32 40,46 62,40'), L('46,26 46,40', '28,58 50,58', '42,58 42,75', '64,40 98,40'), L('64,32 64,48')],
    ['turnik', 'Turnik', 'own', [50, 24], L('50,34 50,54', ...pair('50,36 36,28 34,10'), ...pair('50,54 44,74')), '', L('14,8 86,8')],
    ['stanovaya', 'Stanovaya tyaga', 'bar', [64, 20], L('57,27 34,42 46,56 40,72', '57,28 55,56'), floor, O(55, 62, 11)],
    ['shtanga-belga', 'Shtangani belga tortish', 'bar', [74, 24], L('66,28 36,36 44,54 40,72', '62,30 52,42 58,50'), floor, O(59, 53)],
    ['gantel-belga', 'Gantelni belga tortish', '', [74, 24], L('66,28 34,34 28,72', '64,30 70,54', '58,30 48,40 50,52'), L('56,58 88,58', '62,58 62,75', '82,58 82,75'), L('41,54 59,54')],
    ['togri-qol', "Blokni to'g'ri qo'l bilan tortish", '', [46, 12], stand('46,27 68,36'), L('72,0 70,34'), L('62,36 78,36')],
    ['giper', 'Giperekstenziya', 'own', [20, 28], L('28,32 54,44 80,68'), L('46,56 62,50', '56,54 56,76', '40,76 88,76'), ''],
  ],
  Yelka: [
    ['gantel-tepaga', 'Gantelni tepaga itarish', '', [50, 16], front(...pair('50,30 32,32 30,14')), '', L(...pair('22,10 38,10'))],
    ['shtanga-tepaga', 'Shtangani tepaga itarish', 'bar', [50, 18], front(...pair('50,30 34,28 32,12')), '', L('10,10 90,10', ...pair('16,2 16,18'))],
    ['tepaga-trenajyor', 'Tepaga itarish (trenajyor)', '', [50, 18], L('50,28 50,52', ...pair('50,32 32,32 30,16'), ...sit), L('38,60 62,60', ...pair('16,12 16,74')), L(...pair('20,13 36,13'))],
    ['yonga', "Gantelni yonga ko'tarish", '', [50, 14], front('20,32 50,28 80,32'), '', L(...pair('18,25 18,39'))],
    ['oldinga', "Gantelni oldinga ko'tarish", '', [46, 12], stand('46,27 70,28'), '', L('72,20 72,36')],
    ['orqa-yelka', "Egilib gantelni yonga ko'tarish", '', [50, 32], L('50,42 50,48', '18,34 50,42 82,34', ...pair('50,48 40,56 40,74')), '', L(...pair('16,26 16,42'))],
    ['yuzga', 'Blokni yuzga tortish', '', [42, 14], L('42,24 42,46', '42,46 38,72', '42,46 48,72', '42,28 58,32 58,16'), L('62,14 98,14'), L('60,8 60,22')],
    ['shrag', 'Yelka qisish (shragi)', '', [50, 14], front(...pair('50,27 35,30 33,50')), '', L(...pair('25,53 41,53'))],
  ],
  "Qo'l": [
    ['biseps-gantel', 'Biseps, gantel', '', [46, 12], stand('46,27 45,40 62,32'), '', L('58,24 68,38')],
    ['biseps-shtanga', 'Biseps, shtanga', 'bar', [46, 12], stand('46,27 45,40 62,32'), '', O(66, 29)],
    ['bolgacha', "Bolg'acha (gantelni tik ushlab)", '', [46, 12], stand('46,27 45,42 62,36'), '', L('64,26 64,44')],
    ['biseps-blok', 'Biseps, blokda', '', [46, 12], stand('46,27 45,42 62,38'), L('80,78 66,42'), L('58,38 72,38')],
    ['skott', 'Biseps, Skott skameykasi', '', [34, 14], L('34,24 36,52 54,54 54,74', '35,30 54,44 66,28'), L('44,38 60,52 60,75', '26,59 46,59'), O(69, 24, 8)],
    ['triseps-blok', 'Triseps, blokda', '', [42, 12], L('42,22 42,46', '42,27 38,38 58,46', '42,46 38,72', '42,46 48,72'), L('62,0 62,44'), L('54,46 70,46')],
    ['fransuz', 'Fransuz jimi, yotib', '', [20, 46], L(lie, '34,46 36,26 18,24'), bench, O(14, 24)],
    ['triseps-bosh', "Gantelni bosh ortidan ko'tarish", '', [46, 18], L('46,28 46,48', '46,48 42,73', '46,48 52,73', '46,32 54,10 36,8'), '', L('30,6 30,24')],
    ['bilak', 'Bilak (kaftni bukish)', '', [34, 14], L('34,24 36,52 58,52 58,74', '35,30 42,43 64,43'), L('26,59 48,59', '40,59 40,75'), O(70, 40, 8)],
  ],
  Oyoq: [
    ['prised', 'Prised', 'bar', [48, 14], L('45,24 32,46 56,50 46,72'), floor, O(42, 24, 11)],
    ['smit', 'Prised, Smit trenajyori', '', [48, 14], L('45,24 32,46 56,50 46,72'), floor + L('72,4 72,74', '42,24 72,24'), O(42, 24, 8)],
    ['gakk', 'Gakk-prised (trenajyor)', '', [34, 16], L('36,26 38,48 60,42 62,66'), L('22,10 34,62', '52,75 76,64'), L('28,30 42,26')],
    ['nogami', 'Oyoq bilan itarish (trenajyor)', '', [16, 36], L('22,44 38,62 52,42 68,40'), L('10,48 32,72 48,72'), L('66,24 76,54')],
    ['oyoq-yozish', 'Oyoqni yozish (trenajyor)', '', [34, 14], L('34,24 36,48 56,48 78,42'), L('26,20 28,56 54,56', '42,56 42,74'), O(76, 34, 6)],
    ['oyoq-bukish', 'Oyoqni bukish (trenajyor)', '', [14, 44], L('22,47 60,49 78,49 78,28'), L('14,57 68,57', '24,57 24,74', '58,57 58,74'), O(86, 28, 6)],
    ['vipad', 'Oldinga qadam (vipad)', '', [44, 12], L('44,22 44,46 66,50 66,72', '44,46 38,66 18,70', '44,27 42,46'), floor, L('33,49 51,49')],
    ['rumin', 'Rumin tortishi', 'bar', [72, 24], L('64,28 34,34 40,54 38,72', '62,29 60,50'), floor, O(60, 55)],
    ['boldir', "Boldir (oyoq uchida ko'tarilish)", '', [46, 12], L('46,22 46,46 45,66 53,69', '46,28 44,46'), L('40,76 66,76'), L('34,22 58,22')],
    ['oyoq-yopish', 'Oyoqni yopish (trenajyor)', '', [50, 14], L('50,24 50,50', ...pair('50,50 28,54 26,73')), L('40,60 60,60', '50,60 50,75'), L(...pair('38,44 38,62'))],
    ['oyoq-ochish', 'Oyoqni ochish (trenajyor)', '', [50, 14], L('50,24 50,50', ...pair('50,50 34,54 32,73')), L('40,62 60,62', '50,62 50,75'), L(...pair('24,44 24,62'))],
    ['koprik', "Dumba ko'prigi (shtanga bilan)", 'bar', [16, 40], L('24,44 52,46 70,48 70,72'), L('10,55 32,55', '21,55 21,75'), O(52, 34)],
  ],
  Qorin: [
    ['press', 'Press, yotib', 'own', [26, 40], L('32,47 52,66 66,46 78,68', '35,49 48,42'), L('8,75 92,75'), ''],
    ['oyoq-yotib', "Yotib oyoq ko'tarish", 'own', [14, 62], L('22,65 52,65 66,28'), L('8,75 92,75'), ''],
    ['oyoq-turnik', "Turnikda oyoq ko'tarish", 'own', [42, 26], L('40,34 40,54 72,48', '40,36 38,10'), '', L('14,8 86,8')],
    ['press-trenajyor', 'Press (trenajyor)', '', [46, 20], L('42,29 36,52 56,54 56,74'), seat, L('50,34 60,44')],
    ['press-blok', "Press, blokda tiz cho'kib", '', [52, 32], L('46,38 32,52 42,70 20,71', '45,40 60,42 62,28'), L('62,0 62,22'), L('54,24 70,24')],
    ['yon-egilish', 'Yonga egilish, gantel', '', [66, 18], L('60,27 50,50', '60,30 72,48', '59,30 42,26 56,16', ...legs), '', L('64,51 80,51')],
  ],
};
export const CAT = PARTS.flatMap((part) => list[part].map(([id, name, kind, head, body, gear, grip]) => ({ id, part, name, kind, head, body, gear, grip })));
export const byId = new Map(CAT.map((c) => [c.id, c]));

const svg = (inner) => `<svg class="pic" viewBox="0 0 100 80" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
export const draw = (c) => svg(`<g stroke="var(--steel)" stroke-width="4">${c.gear}</g><g stroke="var(--ink)" stroke-width="7">${c.body}</g><circle cx="${c.head[0]}" cy="${c.head[1]}" r="7" fill="var(--ink)"/><g stroke="var(--red)" stroke-width="6">${c.grip}</g>`);
export const blank = svg('<path stroke="var(--steel)" stroke-width="6" d="M34 40h32M28 26v28M72 26v28"/>');
