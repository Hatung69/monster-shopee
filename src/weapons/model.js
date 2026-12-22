import { c, end, grad, halo, line, oval, path, poly, save } from '../core/canvas.js';
import { PI, seeded } from '../core/math.ts';
import { ARMS, greatSword, hammer, longSword } from '../content/weapons.ts';

// Each piece is drawn once in its own design space. The live grip is the
// origin and +X follows the blade. Inlaid light and the outer bloom are separate.
const smithy = Object.create(null),
  iron = '#191323',
  brass = '#452326';
const enamel = [ARMS[0].color, '#ff6922', '#ff38d2', '#cb58ff', '#35ecff', '#ffca44'];
function gilt(x, y, u, v) {
  return grad(x, y, u, v, '#774125', '#ffc463', '#fff1b0', '#c48142', '#784121', '#ebae57');
}
function jewel(x, y, r, hue, shade, s = 1, a = 0) {
  save(x, y, a, r * 0.05, r * 0.05 * s);
  path('M-20 0L0 -20 20 0 0 20Z', grad(-8, -14, 8, 19, '#fff', hue, shade), iron, 3);
  path('M-18 0L0 -18 0 0Z', '#ffffffa9');
  path('M0 -18L18 0 0 0Z', hue);
  path('M0 0L18 0 0 18Z', shade);
  path('M-17 0L0 0 0 17Z', hue);
  path('M-17 0L0 -18 17 0 0 16Z', null, '#fff8d5', 1.8);
  path('M0 -12L3 -2 12 0 3 2 0 10 -2 2 -11 0 -2 -2Z', '#ffffffcb');
  end();
}
function vein(d, hue, w = 2.5) {
  save();
  c.lineJoin = c.lineCap = 'round';
  path(d, null, hue + '59', w * 4.6);
  path(d, null, hue, w * 2.4);
  path(d, null, '#fffefe', w);
  end();
}
function boneSpike(x, y, a, length, w, col = '#fff0be', cool = '#9d7660') {
  save(x, y, a, length / 30, w / 16);
  path('M-3 -8Q12 -9 30 0Q14 0 1 9L-5 3Z', grad(0, -7, 0, 7, col, '#e5bb85', cool), iron, 2.6);
  path('M-2 -6L11 -5 27 0 8 -1 -4 4Z', col);
  path('M8 -1L25 0 0 8Z', cool);
  end();
}
// Front elevation of the sword. The grip sits at (678, 1147) and the point at (678, 74).
// Project both the metal and its charge paths through the same grip transform.
const gripX = 678,
  gripY = 1147;
const bladeWidthScale = 0.188,
  bladeLengthScale = greatSword.bladeLength / (gripY - 74);
function swordTrace(points) {
  return points
    .map(
      ([x, y], i) =>
        (i ? 'L' : 'M') + (gripY - y) * bladeLengthScale + ' ' + (x - gripX) * bladeWidthScale,
    )
    .join('');
}
const channelPoints = [
  [678, 844],
  [678, 790],
  [701, 742],
  [670, 688],
  [702, 631],
  [670, 574],
  [693, 522],
  [678, 488],
  [678, 390],
];
const greatRune = swordTrace([...channelPoints, [678, 366]]);
const greatEdge = swordTrace([
  [829, 941],
  [829, 874],
  [797, 851],
  [794, 786],
  [788, 769],
  [794, 758],
  [794, 667],
  [814, 635],
  [814, 562],
  [803, 550],
  [814, 532],
  [814, 437],
  [803, 425],
  [815, 400],
  [815, 250],
  [763, 176],
  [754, 176],
  [750, 160],
  [678, 74],
]);
function greatCrystal() {
  const black = '#100e18';
  const bronze = grad(
    510,
    910,
    834,
    976,
    '#583431',
    '#d6a393',
    '#7e5049',
    '#efbfaf',
    '#926159',
    '#412932',
    '#96645a',
  );
  const steel = grad(
    520,
    817,
    817,
    971,
    '#211d2e',
    '#978ba1',
    '#4d455f',
    '#262331',
    '#544d64',
    '#171725',
  );
  const rivet = (x, y, r) => {
    oval(x, y + 3, r + 2, r + 2, black);
    oval(x, y, r, r, grad(x - r, y - r, x + r, y + r, '#f9dae1', '#a59092', '#443440'), black, 3);
    line([x - r * 0.55, y - r * 0.36, x + r * 0.22, y - r * 0.65], '#ffeae4', r * 0.24);
  };
  save(0, 0, PI / 2, bladeWidthScale, bladeLengthScale);
  c.translate(-gripX, -gripY);

  // Wrapped leather, ferrules and the recessed pommel stone.
  path(
    'M642 1060H715V1336H642Z',
    grad(643, 0, 714, 0, '#21151d', '#8b6353', '#443133', '#170f1b'),
    black,
    8,
  );
  for (const [y, slant] of [
    [1084, 1],
    [1126, -1],
    [1154, 1],
    [1193, 1],
    [1250, -1],
    [1278, 1],
  ]) {
    save(678, y, 0, slant, 1);
    path(
      'M-37 0L36 31L37 64L-36 32Z',
      grad(-36, 0, 36, 0, '#211426', '#5b405e', '#412d49', '#201727'),
      black,
      5,
    );
    path('M-32 6L22 29L-28 13L-32 25Z', '#a780a457');
    end();
  }
  path(
    'M638 1341H719L739 1410L678 1465L617 1410Z',
    grad(617, 1377, 735, 1426, '#282033', '#a590ae', '#41364c', '#191426', '#6c637d'),
    black,
    8,
  );
  path('M678 1451L632 1408L651 1365H705L724 1408Z', '#271e34', iron, 5);
  path('M624 1406L640 1363L650 1365L632 1408L671 1451Z', '#e4c8ed');
  jewel(678, 1405, 24, '#b966f5', '#4b1670');
  path(
    'M630 1312L644 1302H712L726 1312V1350L713 1359H642L630 1350Z',
    grad(630, 0, 726, 0, '#543239', '#ce9e90', '#6f4446', '#36212c', '#ae837c'),
    black,
    7,
  );
  path('M637 1310Q670 1320 718 1310', null, '#e2b7a3', 4);
  rivet(678, 1333, 10);
  path('M622 1040H736L724 1084H633Z', '#322737', black, 7);

  // Chipped cutting bevel on the right, squared reinforced spine on the left.
  path(
    'M678 74L750 160L754 176L763 176L815 250L815 400L803 425L814 437V532L803 550L814 562V635L794 667V758L788 769L794 786L797 851L808 944H554L557 781L566 768L557 752V323L569 313L556 301L544 248L597 173L607 172L609 156Z',
    grad(650, 85, 730, 872, '#d9c4de', '#81718f', '#453b52', '#9285a0', '#51485e', '#272437', '#655777'),
    black,
    8,
  );
  path(
    'M678 80L678 168L592 268L549 249L597 178L619 194L612 157Z',
    grad(560, 260, 682, 90, '#9d89a9', '#f7e3fa', '#a690ad', '#e6d3ee'),
  );
  path(
    'M678 80L747 162L744 199L764 183L810 247L760 271L678 166Z',
    grad(676, 110, 794, 258, '#292635', '#615771', '#a190af'),
  );
  path('M555 247L596 187L618 194L592 258Z M622 163L670 101L666 148L637 186Z', '#48395066');
  path('M678 81L677 165L593 267L552 247M763 271L810 250', null, '#f8dbffbb', 5);
  path(
    'M763 275L811 254V397L790 431L810 438V529L784 554L810 563V632L770 672L790 670V756L781 770L790 843L753 861Z',
    grad(786, 247, 785, 847, '#211e30', '#544d67', '#8f839e', '#40394f', '#292636'),
  );
  path(
    'M678 166L761 274V840L705 929H597V269Z',
    grad(592, 0, 761, 0, '#272232', '#504454', '#302838', '#17151e', '#27232f', '#15141e'),
    black,
    7,
  );
  path('M678 174L677 337L610 463V274Z', grad(624, 184, 663, 411, '#938198', '#574a5e', '#292132'));
  path('M605 834V273L678 173L755 276V835', null, '#b49eba80', 4);
  path(
    'M564 326L571 318L571 742L562 751Z M768 282L774 270L772 391L766 415Z M768 473L772 465L772 635L768 644Z',
    '#dacbf377',
  );
  // Fine brushed marks are baked into the metal tile, never sampled during a swing.
  const grain = seeded(678);
  for (let i = 0; i < 670; i++) {
    const x = grain(568, 785),
      y = grain(272, 836);
    const streak = grain(1, Math.min(29, 843 - y));
    line([x, y, x - 0.15 * streak, y + streak], i % 3 ? '#dbc9ee0c' : '#0f081925', grain(0.8, 4));
  }
  path(
    'M580 280L583 415L575 385Z M782 461L802 448L786 510Z M589 650L592 784L584 750Z M623 323L661 218L632 341Z',
    '#d6b6de24',
  );
  path('M568 391L574 407L570 395Z M774 591L783 570L778 587Z M756 792L749 802L751 796Z', '#ffe2fa99');
  // Edge chips and the thin polished lips of the deeper gouges.
  for (const [x, y, a, s] of [
    [803, 424, -0.66, 1.06],
    [782, 313, -0.72, 0.78],
    [777, 641, -0.72, 0.66],
    [742, 219, -0.94, 0.68],
    [623, 204, -1.98, 0.63],
    [582, 316, -2.17, 0.55],
    [775, 482, -2, 0.44],
    [630, 639, -2.36, 0.56],
  ]) {
    save(x, y, a, s);
    path('M-98 0L-25 -7L0 -3L-28 6Z', black);
    path('M-98 1L-28 6L-8 4L-29 11Z', '#dac0db');
    end();
  }
  for (const y of [428, 548]) {
    save(545, y);
    path(
      'M0 8L12 1H73L91 30L73 60H25L0 73Z',
      grad(0, 0, 62, 65, '#e9b5a0', '#795152', '#51323a', '#ac796a'),
      black,
      7,
    );
    path('M5 10L30 6L29 50L5 62Z', '#462b30');
    path('M30 7H69L83 28M30 7V49', null, '#e6b6ac', 4);
    rivet(55, 29, 12);
    end();
  }
  // A recessed lightning channel tapers to a spear point above the two clamps.
  const channel = 'M' + channelPoints.map((p) => p.join(' ')).join('L');
  path(channel, null, '#c6a0de', 56);
  path(channel, null, '#17101f', 49);
  path('M653 390Q655 362 678 337Q701 362 703 390Z', '#201528', '#140f1e', 4);
  path('M660 391L678 356L696 391Z', '#892abc');
  path(channel, null, '#5b168c', 35);
  path(channel, null, '#cb40ff', 22);
  path(channel, null, grad(0, 384, 0, 845, '#b552f7', '#ffbefb', '#fff3fe', '#ffbfff', '#ffffff'), 10);
  path('M668 395L678 365L688 395L678 458Z', '#d967ff');
  for (const [x, y, r] of [
    [677, 456, 76],
    [682, 606, 93],
    [680, 736, 104],
    [679, 841, 100],
  ])
    halo(x, y, r, '#b135ff', 0.36);
  for (const side of [-1, 1]) {
    save(678, 0, 0, side, 1);
    vein('M0 815L53 892L45 940', '#bb43fd', 5);
    path('M44 675L42 694L58 727L52 751L65 775L59 749L65 725L47 693Z', '#db72ff');
    for (const [x, y] of [
      [42, 579],
      [59, 617],
      [41, 798],
      [57, 813],
      [51, 704],
    ]) {
      halo(x, y, 16, '#b82aff', 0.7);
      oval(x, y, 2.6, 6, '#ffd8ff', null, 0, 0.3);
    }
    end();
  }
  // Asymmetric riveted rail, matching cheek plates and forked guard.
  path('M587 850V699L600 694L624 714V848Z', steel, black, 6);
  for (const y of [724, 774, 825]) rivet(603, y, 6);
  for (const side of [-1, 1]) {
    save(678, 0, 0, side, 1);
    path('M62 844L87 829L151 874V965H53L82 891Z', steel, black, 7);
    path('M87 833L112 877L146 874L109 885L107 956L105 884Z', '#bfaec9');
    path('M112 884L146 877V947L111 959Z', '#181724');
    path('M38 965L181 981L232 1048L184 1047L193 1118Q155 1073 112 1055H40Z', steel, black, 8);
    path('M117 1006L178 986L224 1043L177 1020L188 1100L160 1061Z', '#3c3447');
    path('M122 1006L177 986L214 1037L179 1014L124 1027L177 1047L136 1036L70 1035V1010Z', '#c1afcc77');
    path('M124 1016L165 1022L212 1043L171 1031L183 1076L157 1046Z', '#181421');
    end();
  }
  path('M615 929L678 847L742 929L678 892Z', steel, black, 6);
  path('M678 850L678 891L619 931Z', '#dbbedf');
  path(
    'M510 983L512 947L560 962H596L678 891L760 962H797L845 947L847 983L802 1004H748L678 943L608 1004H554Z',
    bronze,
    black,
    8,
  );
  path('M517 951L559 968H598L678 899L758 968H800L836 953', null, '#ffd4bd', 4);
  path('M608 1002L678 939L748 1002V1048L741 1059H615L608 1048Z', steel, black, 8);
  path('M678 946L741 1005V1046H678Z', '#1c1924');
  path('M615 1006L677 947V1046L620 1046M678 949V1044', null, '#cbb6d19c', 4);
  for (const x of [630, 726]) rivet(x, 1028, 9);
  path(
    'M631 975L645 997L637 971Z M720 974L706 993L715 972Z M558 918L583 941L566 932Z M804 1016L822 1024L812 1016Z',
    black,
  );
  path('M638 970L645 997L642 976Z M561 918L585 940L568 920Z M694 809L724 786L704 807Z', '#f3d6ffad');
  rivet(762, 854, 7);
  end();
}
function emberKatana() {
  const { angle, scale } = longSword.model;
  save(0, 0, angle, scale);
  c.translate(-599, -257);
  const gold = gilt(578, 226, 623, 279);
  save(599, 257, -angle);
  path('M-96 -9L13 -10 13 10 -96 9Z', grad(0, -9, 0, 10, '#ef6938', '#922334', '#321728'), iron, 3.9);
  for (let i = -79; i < 0; i += 13) {
    poly([i - 6, 0, i, -6, i + 6, 0, i, 6], '#ffb350', '#6e1b28', 2.1);
    line([i - 8, -9, i + 7, 9], '#451a20', 2.2);
  }
  path('M-108 -1L-99 -12 -86 -12 -86 12 -99 12Z', gilt(-93, -13, -91, 13), iron, 4);
  jewel(-97, 0, 5.7, '#ffad22', '#b73813');
  end();
  path(
    'M592 241Q737 134 800 38Q806 85 751 141L692 202 658 232 650 244 639 245 612 268Z',
    grad(719, 137, 746, 166, '#ffd757', '#ac2d18', '#7c1425', '#ff7139', '#fff9a5'),
    iron,
    4,
  );
  path(
    'M602 244Q729 150 794 56L779 93 733 146 693 182 677 199 656 210 643 227 626 235 613 252Z',
    '#8a1a1e',
  );
  path('M615 240Q712 167 794 51L779 83 735 137 688 178 655 209Z', '#e94821');
  path(
    'M624 255L640 238 650 235 666 214 680 208 696 187 714 177 729 156 749 143 756 126 776 108Q797 75 799 45Q807 85 746 146L659 232 650 243 639 244Z',
    grad(656, 230, 793, 80, '#ff8a34', '#ffe483', '#fffbe2', '#ffb45b'),
  );
  path('M653 237Q787 123 799 53Q794 113 657 233Z', '#fff8dc');
  vein(
    'M612 248L633 226 651 218 656 211 668 207 677 195 693 187 709 169 721 163 728 152 754 130 762 115 773 109 784 89',
    '#ff6a16',
    2.55,
  );
  path('M592 238L627 234 617 268Z', gold, iron, 3.4);
  path('M598 242L620 240 614 258Z', '#7d271c', brass, 2.2);
  path('M580 230L587 224 597 234 632 276 625 283 614 276Z', gold, iron, 3.8);
  path('M585 229L589 229 629 276 625 276Z', '#fff7bf');
  end();
}
// Crimson lacquer saya, carried at the belt while the long blade is drawn.
function saya() {
  save(0, 0, -2.424, 0.59);
  c.translate(-809, -165);
  path(
    'M791 160L803 144 811 149 811 161 821 158 830 165 811 185 771 231 713 291 669 318Q633 334 617 320L676 278 736 222Z',
    gilt(728, 220, 766, 256),
    iron,
    4.4,
  );
  path(
    'M793 159L801 177 814 171 775 221 708 284 695 285 700 257 724 235Z M690 269L685 291 655 309 667 289Z',
    grad(733, 218, 768, 249, '#ff993e', '#d6372c', '#8e1c24', '#4a1624'),
    iron,
    3,
  );
  path(
    'M705 257L791 164 793 172 742 229Z M623 320L657 295 646 311 655 311Z M685 292L697 263 708 254 699 275 703 285Z',
    '#ffde86',
  );
  path(
    'M753 210L766 192 771 218 778 226 771 231 760 210Z M770 188L776 179 805 198 796 206Z M776 199L797 210 791 218 777 209Z',
    '#844531',
    iron,
    3.5,
  );
  path('M804 150L799 164 801 176 824 164 808 168Z', '#fff8b7');
  end();
}

function roseTalon() {
  save(0, 0, 2.133, 0.553);
  c.translate(-1153, -215);
  const metal = gilt(1148, 185, 1205, 283);
  path(
    'M1144 218L1162 210 1203 272 1184 283Z',
    grad(1160, 247, 1180, 235, '#421527', '#b23654', '#671730', '#301226'),
    iron,
    4,
  );
  for (let j = 0; j < 6; j++)
    line([1150 + j * 5.6, 228 + j * 8.35, 1166 + j * 5.6, 218 + j * 8.35], '#2c0e20', 2.7);
  path(
    'M1138 219Q1075 95 1020 73Q1056 67 1096 87L1096 92Q1104 89 1109 94L1108 99Q1117 96 1139 124L1133 125Q1135 157 1165 169Q1159 181 1175 200L1168 212Z',
    grad(1082, 170, 1142, 113, '#ffe1f8', '#f655b1', '#8e1357', '#3e0e3a', '#be287a', '#ffbbe5'),
    iron,
    4.2,
  );
  path(
    'M1026 74Q1056 74 1092 89L1093 96Q1104 92 1105 101L1110 102 1135 122 1121 125 1103 116 1079 93 1054 85Z',
    '#ffbce9',
  );
  path(
    'M1037 80Q1101 110 1124 134Q1133 161 1152 181L1156 197 1133 205Q1101 126 1037 80Z',
    grad(1056, 96, 1123, 185, '#fc70bc', '#da1b73', '#8d1c6b', '#b22577'),
    '#5d174d',
    2.5,
  );
  path(
    'M1034 80Q1089 105 1125 185L1116 177 1089 134 1069 108Z M1127 125L1132 133Q1136 161 1162 171L1161 185Q1131 173 1127 125Z',
    '#ff85cf',
  );
  path(
    'M1071 104Q1086 98 1096 115Q1114 111 1124 132Q1118 125 1114 131L1092 120Z M1119 146L1135 166 1140 181 1131 171Z',
    '#751447',
  );
  path('M1026 74Q1057 69 1095 90L1090 92 1055 81Z M1109 101L1123 110 1136 123 1125 121Z', '#fff4ff');
  vein(
    'M1074 105L1096 126 1101 136 1109 144 1112 154 1125 164 1120 169 1139 179 1137 187 1150 194',
    '#ff37d9',
    3.2,
  );
  path(
    'M1109 209Q1132 217 1139 201Q1182 207 1181 163Q1196 176 1188 199L1195 203 1213 197 1206 215 1211 226 1227 229 1213 238 1212 248 1227 259 1210 261 1204 275Q1210 287 1225 296Q1198 300 1194 282L1184 286 1180 275 1199 261Q1209 225 1182 216Q1153 210 1141 228Z',
    metal,
    iron,
    4.2,
  );
  path(
    'M1116 212Q1134 219 1140 206L1168 201 1154 211 1137 220Z M1184 173L1186 195 1198 209 1209 201 1201 216 1184 208 1168 207Z M1207 233L1221 230 1208 239 1205 254 1202 245Z',
    '#ffedaa',
  );
  path('M1181 212Q1204 210 1204 244L1198 232Z M1192 284L1204 277 1216 294 1204 290Z', '#864528');
  jewel(1149, 211, 8.4, '#ff6df7', '#a5158f', 0.61, -0.28);
  oval(1195, 274, 4, 4, '#f3b44c', brass, 2.1);
  end();
}
function violetMaul() {
  const shadow = '#170f20';
  const steel = grad(
    243,
    71,
    496,
    356,
    '#a399a8',
    '#514857',
    '#807282',
    '#352b40',
    '#61526e',
    '#201c2c',
  );
  const brass = grad(257, 198, 379, 321, '#efcf8a', '#836044', '#ffe5a0', '#7e543d', '#e6c388');
  /** @param {string | CanvasGradient} [col] */
  const plate = (d, col = steel, w = 9) => path(d, col, shadow, w);
  function stud(x, y, size = 1) {
    save(x, y, -0.15, size);
    plate('M-20 -20H20V20H-20Z', '#494056', 6);
    path('M-18 -17H18L0 0Z', '#ddd3d9');
    path('M-18 -17L0 0 -18 18Z', '#918797');
    path('M-18 18L0 0 18 18Z', '#21182b');
    end();
  }
  // Wrapped haft, spurs and the hooked butt cap.
  path(
    'M-51 -7L64 -9 83 0 64 9 -51 7Z',
    grad(0, -9, 0, 9, '#422a24', '#c69c6b', '#73503c', '#301923'),
    iron,
    2.6,
  );
  for (let x = -39; x < 40; x += 9) {
    save(x, 0, 0, 1, x % 2 ? -1 : 1);
    path('M-5 -9L6 -10 12 8 0 9Z', grad(0, -9, 0, 9, '#24182a', '#844a65', '#392035'), iron, 1.8);
    end();
  }
  for (const side of [-1, 1]) {
    save(-48, 0, 0, 1, side);
    path('M-6 4Q-11 14 2 24Q-3 14 9 7Z', gilt(0, 6, 0, 20), iron, 2);
    end();
  }
  path(
    'M-65 0L-53 -11 -39 -9 -35 0 -39 9 -53 11Z',
    grad(-56, -9, -43, 8, '#a094a8', '#322739', '#73627a'),
    iron,
    2.8,
  );
  save(-49, 0, 0, 0.19);
  stud(0, 0);
  end();
  // The eye is the pivot. The hammer face and axe edge share the same grip transform.
  save(hammer.head, 0, PI / 4, hammer.scale);
  c.translate(-394, -238);
  plate('M212 435L259 368 267 319 308 277 367 337 337 388 307 386 245 461Z', brass);
  plate('M262 345L274 316 263 304 302 308 366 352 361 380 332 369 320 393 290 376Z');
  stud(315, 335, 0.87);
  plate('M204 415L239 422 264 440 248 471 214 446 190 442Z', '#563047', 7);
  path('M206 420L239 427 254 440 225 430Z', '#aa6484');
  // Crescent edge, chipped bevel and recessed fracture lines.
  plate(
    'M397 330L457 229 559 257 573 246 575 262Q629 244 648 180L656 273 638 292 647 299 628 351 610 360 615 371 571 428 551 430 545 449 477 497 468 483 463 510 404 536 394 521 380 540Q333 555 286 554Q337 523 355 469L403 454 408 438 429 416 416 394 431 358Z',
    grad(446, 278, 575, 436, '#201826', '#45394e', '#251a35', '#6e4c86', '#c589fd'),
    10,
  );
  path(
    'M286 554Q344 537 378 485L413 478 414 465 436 461 450 426 479 406 491 361 509 359 536 335 559 342 574 322 575 285Q628 267 648 180L653 270 632 295 643 300 623 348 602 358 610 369 569 424 548 425 540 445 480 490 466 473 459 507 407 529 395 513 377 537Z',
    grad(446, 319, 546, 461, '#a79db0', '#574764', '#9f82b9', '#472961', '#c488ff'),
    shadow,
    5,
  );
  path(
    'M321 548L377 523 392 504 406 523 454 499 461 464 479 481 534 439 541 415 566 416 595 380 571 424 546 428 542 444 480 490 466 473 459 507 407 529 395 513 377 537Z M648 197L648 268 624 292Z',
    '#dbc2ff',
  );
  path(
    'M429 466L459 456 466 483 451 425Z M540 430L517 369 552 401Z M596 365L568 316 616 344Z M565 261L560 307 588 271Z',
    '#372343',
  );
  vein(
    'M458 285L501 298 524 288 541 301 584 294 610 255 625 243 M584 294L613 309 639 291 M448 336L472 369 463 388 480 406 465 452 478 479 M480 406L515 387 525 373 557 367',
    '#b738ff',
    4.4,
  );
  // Three riveted striking blocks and brass studs.
  plate('M200 188L234 107 310 67 355 110 380 187 302 258 263 233 214 246Z', '#2b2133');
  for (const [x, y, a] of [
    [204, 101, -2.23],
    [258, 62, -2.26],
    [310, 50, -0.75],
    [180, 155, -2.43],
    [189, 202, 2.15],
  ]) {
    save(x, y, a);
    plate('M0 -21L39 0 0 21Z', gilt(0, -18, 0, 21), 5);
    path('M4 -13L32 0H4Z', '#ffe2ad');
    end();
  }
  for (let i = 0; i < 3; i++) {
    save(196 + i * 46, 171 - i * 54, -0.81, 0.92, 0.9);
    plate(
      'M-47 -22L-31 -56 28 -56 46 -38 49 27 29 60 -26 60 -49 28Z',
      grad(0, -50, 0, 51, '#968a99', '#514a58', '#312a37', '#23192f'),
    );
    path('M-43 -16L-29 -48 28 -48 39 -34 38 11 24 25 -33 25 -43 12Z', '#625969', shadow, 5);
    path('M-42 0L-27 -44 26 -44 36 -33 -23 -36Z', '#bcb2c3');
    path('M-31 29H26L39 17 35 35 20 53H-22Z', '#201a29');
    end();
    stud(196 + i * 46, 171 - i * 54, 0.74);
  }
  vein(
    'M179 85L201 118 216 117 229 139 230 165 258 182 263 197 306 193 M283 95L303 103 310 125 334 135 341 164',
    '#d83cff',
    4.6,
  );
  // Spiked socket with a pair of curved, segmented horns.
  plate('M435 148L470 133 512 104 492 160 475 185Z');
  path('M453 151L503 115 478 153Z', '#d3c4db');
  plate(
    'M275 144L316 155 359 120 484 173 514 239 492 280 524 344 477 327 404 372 308 299 267 239 297 195Z',
    brass,
  );
  path('M281 151L314 161 300 175Z M524 344L489 297 484 317 461 318Z', '#77533e');
  path('M482 316L467 319 491 285Z M287 154L309 160 295 164Z', '#fff4c3');
  plate('M262 257L348 135 388 148 416 136 493 191 482 223 506 247 410 360 377 339 355 342Z');
  path('M268 252L347 150 384 157 417 146 470 182 419 160 405 176 355 158Z', '#c8bac8');
  path('M272 263L315 280 343 317 403 332 482 250 407 350 368 329 353 332Z', '#302638');
  path(
    'M310 240L343 193 334 215Z M406 159L425 175 415 184Z M427 294L465 262 438 307Z M353 329L355 311 385 330Z',
    '#4a3a55',
  );
  for (const [x, y, a, mirror] of [
    [390, 149, 0, 1],
    [494, 232, -1.78, -1],
  ]) {
    save(x, y, a, 1, mirror);
    plate(
      'M-23 5Q-71 -71 21 -81Q70 -87 83 -114Q80 -68 39 -61Q-2 -50 23 -3Q7 15 -23 5Z',
      grad(-35, -49, 22, -9, '#201823', '#806570', '#48343d', '#261924'),
      8,
    );
    path('M-25 -24Q-36 -66 17 -74L51 -80Q-11 -57 -25 -24Z', '#ab8d8b');
    path(
      'M-31 -11L-8 -16 15 -15 M-33 -34L-14 -40 11 -36 M-23 -58L-5 -57 10 -44 M3 -75L16 -67 21 -55 M28 -79L38 -64 M51 -84L61 -72',
      null,
      shadow,
      5,
    );
    end();
  }
  for (const [x, y] of [
    [286, 258],
    [391, 355],
  ]) {
    save(x, y);
    plate(
      'M32 -36Q-13 -21 -21 1L-38 12 -45 38 -22 18 1 22 8 6 -1 0Q1 -16 32 -36Z',
      gilt(-25, -33, -8, 26),
      6,
    );
    end();
  }
  plate(
    'M330 188L370 195 403 176 448 176 442 209 460 238 439 259 449 295 408 286 383 301 337 303 346 267 326 238 344 220Z',
    '#817086',
    7,
  );
  vein(
    'M304 257L330 251 342 235 M386 148L393 171 387 191 M443 232L462 234 478 221 M397 284L392 301 403 315 396 332',
    '#cb30ff',
    3.7,
  );
  oval(394, 238, 57, 57, '#220e34', shadow, 8);
  oval(394, 238, 53, 53, null, '#e58aff', 4);
  end();
}

function frostBow() {
  const navy = grad(-21, 0, 12, 0, '#7fccea', '#305375', '#131627', '#172a45', '#76bbda');
  for (const side of [-1, 1]) {
    save(0, 0, 0, 1, side);
    path(
      'M-7 -1L7 -1 7 13 13 25Q3 62 -20 86Q-27 94 -29 107Q-36 94 -29 83Q-6 51 -7 26L-9 15Z',
      navy,
      iron,
      2.6,
    );
    path('M-29 103L-29 89Q-7 55 1 39L-10 72 -23 87Z', '#68bbd3');
    path('M-29 98L-29 90 -21 80 -24 87Z', '#c8fbff');
    path('M-6 -1H6V12L10 16 7 24 -9 25 -12 16 -8 13Z', gilt(-8, 4, 9, 10), iron, 1.9);
    for (let i = 0; i < 4; i++) line([-6, i * 3, 6, i * 3 + 3], '#42212b', 1.5);
    path(
      'M5 32Q24 32 29 16Q11 18 -1 25Z',
      grad(18, 15, 19, 33, '#f0ffff', '#79ffff', '#1ba4ce', '#162641'),
      iron,
      2.1,
    );
    path('M4 26L26 18Q20 24 6 29Z', '#e6ffff');
    path(
      'M-10 19L0 22 8 16Q20 27 14 43L10 40 8 55 3 52Q-1 65 -13 72L-11 65 -21 75 -13 53 -9 32Z',
      grad(-13, 27, 9, 53, '#5674a1', '#132343', '#305584', '#18172c'),
      iron,
      2.35,
    );
    path(
      'M-5 26L7 21 11 30 7 28 3 36 -7 38Z M-11 47L5 41 4 47 -12 56Z M-15 60L-4 55 -12 64Z',
      '#5682a3',
    );
    path('M-9 39L2 28 13 40 5 38 -10 45Z M-15 54L-5 45 5 48 -13 57Z', '#182239', '#171223', 1.5);
    path('M-6 27L6 21 4 27 -5 32Z M-9 47L1 42 -6 47Z', '#a7dcf7');
    const ice = grad(12, 22, -13, 78, '#f2ffff', '#4fdaff', '#204179', '#9dffff');
    path('M8 28L24 33 13 37 17 54 9 49 4 65 -1 60 -18 79 -8 56 1 52 6 38Z', ice, iron, 1.8);
    path('M23 33L10 35 15 50 8 44 3 60 1 55 -12 71 2 49 7 39 6 33Z', '#c6fcff');
    path('M6 38L-8 57 -3 42Z M-4 62L0 54 2 56Z', '#2499cf');
    path('M-25 91L-21 99 -28 118 -34 99 -44 104 -36 86 -33 95Z', ice, iron, 1.7);
    path('M-36 89L-33 98 -26 95 -28 113 -29 99 -40 102Z', '#edffff');
    jewel(2, 31, 6.8, '#73f6ff', '#256aa8', 1.22, 0.28);
    save(-24, 85, 0.535);
    for (let i = -1; i <= 1; i++)
      poly([-6, 4 * i - 2, 6, 4 * i - 2, 6, 4 * i + 2, -6, 4 * i + 2], gilt(-5, 0, 5, 0), iron, 1.2);
    end();
    end();
  }
}
// All three heads share the same nock and tip, so their art stays on the aim ray.
function crystalArrow(level = 1) {
  const steel = grad(0, -9, 0, 10, '#c6f1ff', '#557292', '#132339', '#6585a5', '#111e30');
  const ice = grad(0, -10, 0, 10, '#f6ffff', '#8cdfff', '#48a4d2', '#c8fbff', '#2477ab');
  const gold = gilt(0, -7, 0, 8);
  const dark = '#101b31';
  const third = level === 3;
  const grip = third ? 54 : level === 2 ? 63 : 68;
  for (const side of [-1, 1]) {
    save(0, 0, 0, 1, side);
    path(third ? 'M0 7L5 1H23L9 8 11 5Z' : 'M-4 7L3 1H21L14 7 12 5 6 7 7 5Z', ice, dark, 1);
    path('M0 5L5 1 9 1 3 4Z M9 5L13 1 18 1 12 4Z', '#deffff');
    if (third) path('M5 1L12 5 17 2 12 3 10 1Z', steel, dark, 0.8);
    end();
  }
  path('M-1 -1.9H77V1.9H-1Z', grad(0, -2, 0, 2, '#98cce6', '#496079', '#1b2432', '#0c1221'), dark, 0.95);
  line([1, -1, 66, -1], '#add7ed', 0.55);
  for (const pos of [2, 20, grip]) {
    save(pos, 0);
    path('M-2 -2.6H2V2.6H-2Z', gold, brass, 0.65);
    line([0, -2, 0, 2], '#674223', 0.55);
    end();
  }
  if (level === 1) {
    path(
      'M70 -2L74 -3 77 -2 81 -3 Q87 -3 80 -10L90 -6Q93 -3 97 -5L112 0 97 5Q93 3 90 6L80 10Q87 3 81 3L77 2 74 3 70 2Z',
      steel,
      dark,
      1,
    );
    path('M96 -5L112 0 96 5 100 0Z', ice, '#cbffff', 0.85);
    path('M74 0L88 -1 86 -3 97 0 86 3 88 1Z', '#456589', dark, 0.7);
    line([74, 0, 94, 0], '#ddffff', 0.6);
    jewel(73, 0, 1.6, '#ffda70', '#8a522a', 0.68);
    return;
  }
  path('M24 0L31 -1.6 43 0 31 1.6Z', ice, dark, 0.6);
  if (third) {
    path('M-5 0L9 -2 14 -4 19 0 14 4 9 2Z', steel, dark, 1);
    path('M-3 0L14 -1 17 0 14 1Z', ice);
    for (const x of [59, 65]) {
      save(x, 0);
      path('M4 -5L0 0 4 5 -3 1 -4 0 -3 -1Z', gold, dark, 0.85);
      end();
    }
  }
  const base = third ? 73 : 81;
  path('M77 0L86 -5 96 -6 101 -5 112 0 101 5 96 6 86 5Z', ice, dark, 1.05);
  path('M83 -1L96 -5 100 -4 106 -2 98 -3 93 -1 103 0 97 2 90 2 101 4 90 4Z', '#bcfcff');
  line([87, 0, 95, -1, 99, 0, 110, 0], '#efffff', 1.2);
  for (const side of [-1, 1]) {
    save(base, 0, 0, 1, side);
    path('M-9 0L-3 4 Q7 5 -4 12L6 10 11 5 16 4 7 0Z', third ? steel : ice, dark, 1.15);
    path('M0 10L4 7 10 5 6 9Z', third ? '#6586a6' : '#edffff');
    path('M-12 0L-5 3Q-1 5 -4 8L3 6 8 7 13 4 7 4 3 0Z', gold, brass, 1);
    path('M-5 2L3 5 8 6 3 3Z', '#fff1b2');
    if (third) {
      // The two jagged ice plates form the jaws around the crystal point.
      path(
        'M3 0L8 5 5 8 14 7 12 10 20 7 18 9 25 6Q30 7 28 1L26 3 25 1 23 4 20 1 19 3 16 1 14 2 11 0Z',
        ice,
        dark,
        0.92,
      );
      path('M7 4L15 5 12 7 21 5 25 6 18 4 16 3 15 4Z', '#f4ffff');
      path('M12 5L16 4 15 6Z', dark);
      line([21, 5, 26, 5, 27, 3], '#ecffff', 0.75);
    }
    end();
  }
  save(base, 0);
  path('M-10 0L0 -4 10 0 0 4Z', gold, dark, 1);
  jewel(0, 0, 5, '#70faff', '#2c9adf', 0.48);
  end();
}
function quiver() {
  path('M-26 -2Q-51 26 1 17Q30 14 20 6', null, iron, 5.2);
  for (let i = -1; i <= 1; i++) {
    save(2, i * 7, i * 0.216, 0.88);
    path('M0 -2L55 -1 55 1 0 2Z', '#73829b', iron, 1.85);
    path(
      'M24 0L36 -7 51 -7 45 0 51 7 36 7Z',
      grad(36, -7, 36, 7, '#cfedff', '#4bc7db', '#194262'),
      iron,
      1.7,
    );
    line([28, 0, 54, 0], '#183548', 2);
    end();
  }
  path(
    'M-57 0L-48 -10 -12 -12 4 -15 12 -14 12 14 1 14 -13 12 -48 10Z',
    grad(-12, -12, -12, 12, '#647e9c', '#202c4d', '#12162b'),
    iron,
    2.4,
  );
  path(
    'M-57 0L-48 -10 -37 -10 -41 -6 -34 0 -40 4 -36 10 -47 10Z M-2 -14L13 -15 13 15 -1 15 2 6 -6 0 2 -6Z',
    gilt(-2, -12, 1, 15),
    iron,
    2,
  );
  path('M-33 -11L-27 -11 -11 12 -17 12Z M-17 -13L-10 -13 -5 13 -11 13Z', '#a87753', iron, 1.7);
  jewel(6, 0, 4.7, '#39e2ff', '#1f79a1');
}
// Crisp mechanical clockwork cogwheel helper for Charge Blade sword, shield & axe interiors.
function gearWheel(x, y, outerR, innerR, teeth, fill, rot = 0) {
  save(x, y, rot);
  const pts = [];
  const step = (PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.48;
    const a3 = a0 + step * 0.72;
    pts.push(
      Math.cos(a0) * innerR,
      Math.sin(a0) * innerR,
      Math.cos(a1) * outerR,
      Math.sin(a1) * outerR,
      Math.cos(a2) * outerR,
      Math.sin(a2) * outerR,
      Math.cos(a3) * innerR,
      Math.sin(a3) * innerR,
    );
  }
  poly(pts, fill, iron, 1.85);
  oval(0, 0, innerR * 0.62, innerR * 0.62, '#1f232e', iron, 1.5);
  oval(0, 0, innerR * 0.28, innerR * 0.28, '#e8b44c', iron, 1.1);
  end();
}

// Detailed slotted brass screw-rivet matching heavy forged Charge Blade armor trim.
function slottedRivet(x, y, r = 2.4, ang = 0.65) {
  save(x, y, ang);
  oval(0, 0, r, r, '#f7ce68', iron, 1.05);
  oval(-r * 0.25, -r * 0.25, r * 0.42, r * 0.42, '#fff8d6');
  line([-r * 0.72, 0, r * 0.72, 0], '#4a2810', 0.9);
  end();
}

// Luminous golden-amber energy phial capsule with beveled brass caps & specular glass streak.
function phialCell(x, y, ang, w = 6.2, h = 11.5) {
  save(x, y, ang);
  // Dark iron socket shadow behind the glass cell.
  path(
    `M${-w - 1.6} ${-h - 2}L${w + 1.6} ${-h - 2} ${w + 2} ${h + 2} ${-w - 2} ${h + 2}Z`,
    '#262b36',
    iron,
    1.8,
  );
  // Radiant amber-gold glowing energy cylinder.
  path(
    `M${-w} ${-h}L${w} ${-h} ${w} ${h} ${-w} ${h}Z`,
    grad(-w, 0, w, 0, '#a8520c', '#ffcb3d', '#fffde4', '#ffa822', '#9e4b0a'),
    iron,
    1.5,
  );
  // Vertical specular highlight streak on the glass wall.
  line([-w * 0.34, -h + 2, -w * 0.34, h - 2], '#ffffffdd', 1.6);
  // Beveled top & bottom metallic gold retaining caps.
  path(
    `M${-w - 2.2} ${-h - 3.6}L${w + 2.2} ${-h - 3.6} ${w + 1.6} ${-h + 2.4} ${-w - 1.6} ${-h + 2.4}Z`,
    gilt(-w, -h - 3, w, -h + 2),
    iron,
    1.5,
  );
  path(
    `M${-w - 1.6} ${h - 2.4}L${w + 1.6} ${h - 2.4} ${w + 2.2} ${h + 3.2} ${-w - 2.2} ${h + 3.2}Z`,
    gilt(-w, h - 2, w, h + 3),
    iron,
    1.5,
  );
  halo(0, 0, w * 2.7, '#ffd43b', 0.56);
  end();
}

function chargeSword() {
  // Charge Blade — Sword Mode: razor-sharp stepped silver-steel broadsword with exposed cogwheel
  // base, winged diamond crossguard, glowing golden energy fuller & interlocking steel lock-teeth.
  const gold = gilt(-14, -26, 98, 26);
  const bronzeGear = grad(-16, -16, 16, 16, '#f2c154', '#b8721d', '#6e3d0d', '#dfa138');

  // Golden ring pommel + brass collar + diagonal-wrapped dark leather grip.
  oval(-48, 0, 7.6, 7.6, null, iron, 5.4);
  oval(-48, 0, 7.6, 7.6, null, '#eab344', 2.6);
  path('M-42 -6.5L-36 -7.5 -36 7.5 -42 6.5Z', gold, iron, 1.8);
  path(
    'M-37 -5.6L-8 -6.2 -8 6.2 -37 5.6Z',
    grad(-34, -6, -34, 6, '#7d4932', '#4c2618', '#22100e'),
    iron,
    2.4,
  );
  for (let x = -33; x <= -12; x += 6) {
    line([x, -5.2, x + 3.4, 5.2], '#1a0c0a', 1.8);
    line([x + 1.6, -4.4, x + 4.2, 3.2], '#9e6244', 0.9);
  }

  // Exposed mechanical bronze-gold cogwheel nestled at the blade root above the crossguard.
  gearWheel(10, 0, 16.5, 12.2, 10, bronzeGear, 0.25);

  // Mechanical gunmetal gear-rack & 4 razor-crisp rectangular morph locking teeth along lower spine.
  path('M14 7L84 7 78 13.5 14 13.5Z', '#5a6478', iron, 1.9);
  for (const tx of [20, 35, 50, 65]) {
    path(`M${tx} 12.5L${tx + 9.5} 12.5 ${tx + 9.5} 19.5 ${tx} 19.5Z`, '#8894aa', iron, 1.85);
    line([tx + 1.5, 14.2, tx + 8, 14.2], '#eef4ff', 1.25);
  }

  // Razor-sharp stepped silver-steel broadsword blade with dramatic upper edge notch & spear tip.
  path(
    'M12 -14L62 -14.5 67 -10.5 76 -14.5 108 -14 134 -1.5 110 12 78 12.5 12 11.5Z',
    grad(14, -15, 14, 14, '#f5f9ff', '#b2bfd4', '#5b667a', '#262c3a', '#6d788f'),
    iron,
    2.9,
  );
  // Gleaming razor-sharp upper silver-white bevel & faceted spear-tip specular highlight.
  path('M15 -12.4L61 -12.8 67 -9.2 76 -12.8 107 -12.2 129 -1.5 106 -5.5 75 -6 15 -6.5Z', '#ffffff');
  path('M16 -5L110 -4.5 126 -1.5 108 5.5 16 5.5Z', '#2a3140', iron, 1.2);
  // Blazing golden energy conduit groove running straight up the blade center toward the tip.
  path('M14 -2.2L66 -2.2 76 -4.5 118 -1.5 76 1.5 66 2.2 14 2.2Z', '#ffd648', '#8a4608', 1.1);
  line([16, 0, 65, 0, 75, -2, 114, -1.5], '#fffce0', 1.7);
  halo(72, -1, 18, '#ffd43b', 0.38);

  // Sharp winged metallic-gold crossguard with pointed faceted quillons & glowing diamond core.
  path('M-11 -21L-2 -27 11 -19 8 -9 13 0 8 9 11 19 -2 27 -11 21 -5 10 -9 0 -5 -10Z', gold, iron, 2.7);
  path('M-8 -18L-1 -23 7 -17 4 -10 -4 -12Z M-4 12L4 10 7 17 -1 23 -8 18Z', '#fff6c6');
  // Beveled golden diamond crystal centerpiece on the crossguard.
  path('M-9 0L1 -10 11 0 1 10Z', gold, iron, 2.0);
  jewel(1, 0, 8.2, '#ffef66', '#d46b06');
  halo(1, 0, 18, '#ffd63b', 0.45);
}

function chargeShield() {
  // Charge Blade — Reference-faithful Mechanical Serrated Twin-Blade Golden Shield:
  // Twin glowing top phials, exposed interlocking clockwork cogwheels, razor-sharp serrated
  // golden crescent outer wings meeting in a fierce split claw V-tip, and blazing diamond core!
  const gold = gilt(-64, -64, 64, 74);
  const bladeOuter = grad(-66, -64, 66, 74, '#fff9cc', '#f8c342', '#b86814', '#ffe780');
  const bladeInner = grad(-56, -54, 56, 68, '#eab340', '#b56a16', '#6e360a');
  const bronzeGear = grad(-24, -24, 24, 24, '#f5c65a', '#ba721a', '#6b3a0c', '#e6a83c');
  const steelFrame = grad(-44, -44, 44, 56, '#7c879c', '#454e60', '#202533', '#394152', '#171b26');

  // 1) Twin vertical glowing golden-amber energy phials mounted symmetrically at the top rim.
  for (const s of [-1, 1]) {
    phialCell(s * 19, -51, s * 0.08, 6.0, 10.5);
  }

  // 2) Recessed heavy gunmetal-steel mechanical core frame & arched hinge-struts.
  path(
    'M-26 -46L-6 -42 0 -46 6 -42 26 -46 44 -28 48 2 40 34 20 56 0 64 -20 56 -40 34 -48 2 -44 -28Z',
    steelFrame,
    iron,
    2.8,
  );
  // Inner dark shadow recess exposing the internal clockwork gears.
  path('M-34 -26L-16 -36 16 -36 34 -26 40 0 32 30 14 48 -14 48 -32 30 -40 0Z', '#171b26', iron, 2.0);
  // Exposed interlocking bronze-gold mechanical cogwheels visible inside the shield chassis!
  for (const s of [-1, 1]) {
    gearWheel(s * 24, -2, 18.5, 13.8, 11, bronzeGear, s * 0.22);
    gearWheel(s * 18, -24, 10.5, 7.6, 8, bronzeGear, -s * 0.35);
    gearWheel(s * 18, 25, 11.2, 8.2, 8, bronzeGear, s * 0.4);
  }
  // Arched gunmetal structural lock-ribs bridging the gears to the center spine.
  for (const s of [-1, 1]) {
    save(0, 0, 0, s, 1);
    path('M6 -38L26 -30 34 -18 26 -14 14 -24 6 -28Z', '#626d82', iron, 1.9);
    path('M6 26L22 34 30 22 24 16 14 22 6 20Z', '#5a6478', iron, 1.9);
    end();
  }

  // 3) Twin symmetrical razor-sharp serrated metallic-gold crescent outer blade-wings!
  //    These are the folded Axe blades — fierce sharp upper horns, 3 razor saw-notches along
  //    each gleaming outer edge, and twin razor claw-tips curving down to a sharp V-split!
  for (const s of [-1, 1]) {
    save(0, 0, 0, s, 1);
    // Razor-sharp serrated outer crescent golden blade silhouette.
    path(
      'M32 -57L49 -40 61 -16 55 -10 64 2 56 9 62 22 52 29 55 41 37 60 8 73 16 57 32 36 39 10 38 -20 31 -42Z',
      bladeOuter,
      iron,
      3.1,
    );
    // Blinding white-gold razor cutting-edge bevel hugging every single serration tooth & point!
    path(
      'M34 -53L48 -38 59 -16 52 -9 61 2 53 9 59 22 49 29 52 40 36 57 12 69 20 55 36 36 45 12 45 -18 37 -41Z',
      '#fffad6',
    );
    // Deep forged bronze-gold inner crescent blade body bevel.
    path('M32 -44L43 -22 46 6 39 34 22 54 14 63 26 42 35 16 36 -16 29 -36Z', bladeInner, iron, 1.9);
    // Riveted metallic-gold inner armor guard strap framing the exposed gear bay.
    path(
      'M3 -47L26 -39 39 -22 44 6 37 32 21 51 6 58 6 43 19 37 31 18 34 -4 28 -25 18 -34 3 -37Z',
      gold,
      iron,
      2.3,
    );
    path('M6 -44L24 -36 35 -21 31 -17 20 -31 6 -38Z', '#fff4c2');
    // Crisp slotted brass rivets set along the riveted gold armor plate!
    slottedRivet(16, -34, 2.3, 0.4);
    slottedRivet(35, -12, 2.4, 1.1);
    slottedRivet(36, 12, 2.4, -0.8);
    slottedRivet(25, 39, 2.3, 0.5);
    // Small sharp side guard fang protruding cleanly at mid-rim.
    path('M42 -5L52 2 42 9 39 2Z', gold, iron, 1.9);
    end();
  }

  // 4) Central stepped gold split-spine seam (vertical transformation channel).
  path('M-6 -46L0 -52 6 -46 5 -26 -5 -26Z', gold, iron, 2.1);
  path('M-6 22L6 22 5 57 0 65 -5 57Z', gold, iron, 2.1);
  line([0, -48, 0, 62], '#18141c', 2.4);

  // 5) Crisp jagged white-gold lightning veins crackling out from the diamond core across the shield!
  for (const s of [-1, 1]) {
    save(0, 0, 0, s, 1);
    vein('M14 -12L28 -22 42 -26M18 0L34 -4 48 6M12 14L26 26 36 44', '#fff29c', 1.6);
    end();
  }

  // 6) Heavy double-beveled sharp metallic-gold diamond bezel + blazing 4-faceted energy core!
  path('M0 -31L28 -2 0 27 -28 -2Z', gold, iron, 3.0);
  path('M0 -27L23 -2 0 -10 -23 -2Z', '#fff9d6');
  path('M0 -22L20 -2 0 18 -20 -2Z', '#7c420e', iron, 1.7);
  jewel(0, -2, 19.5, '#fff068', '#e07208');
  // Radiant 4-point star cross flash inside the diamond crystal core.
  path('M0 -18L2.8 -4.5 16 -2 2.8 0.5 0 14 -2.8 0.5 -16 -2 -2.8 -4.5Z', '#ffffff');
  halo(0, -2, 50, '#ffd43b', 0.64);
}

function chargeAxe() {
  // Charge Blade — Reference-faithful Unfolded Mechanical Twin-Blade Golden Charge Axe (SAED!):
  // Extended glowing mechanical slide-rail haft, dual interlocking clockwork cogwheels per wing,
  // twin angled glowing phials flanking a sharp diamond spear-pike, and razor-sharp serrated
  // golden crescent battle-axe blades radiating from a blazing diamond gear core!
  const gold = gilt(76, -112, 214, 112);
  const edgeGold = grad(86, -114, 212, 114, '#fffad2', '#f7be38', '#b06010', '#ffe884');
  const innerBronze = grad(92, -96, 198, 96, '#e3a636', '#a85e14', '#5e2e08');
  const bronzeGear = grad(-22, -22, 22, 22, '#f5c65a', '#ba721a', '#6b3a0c', '#e6a83c');
  const steelArm = grad(96, -54, 186, 54, '#7d889e', '#464f62', '#1f2430', '#545e73');

  // 1) Golden ring pommel + diagonal-wrapped dark brown leather handle + flared gold grip collar.
  oval(-52, 0, 8.2, 8.2, null, iron, 5.4);
  oval(-52, 0, 8.2, 8.2, null, '#eab344', 2.7);
  path('M-46 -6.5L-39 -7.5 -39 7.5 -46 6.5Z', gilt(-46, -7, -39, 7), iron, 1.8);
  path(
    'M-40 -6.2L-2 -6.8 -2 6.8 -40 6.2Z',
    grad(-36, -6, -36, 6, '#7e4a32', '#4c2618', '#22100e'),
    iron,
    2.5,
  );
  for (let x = -36; x <= -7; x += 6.5) {
    line([x, -5.8, x + 3.8, 5.8], '#1a0c0a', 1.85);
    line([x + 1.8, -4.8, x + 4.4, 3.6], '#9e6244', 0.9);
  }
  path('M-5 -10.5L12 -12 14 12 -5 10.5Z', gilt(-5, -12, 14, 12), iron, 2.3);
  path('M-2 -8L9 -9 9 -3 -2 -3Z', '#fff4be');

  // 2) Extended slotted gunmetal & gold mechanical slide-rail shaft with glowing central conduit!
  path(
    'M12 -12L134 -14 134 14 12 12Z',
    grad(14, -14, 14, 14, '#a6b3c8', '#525c70', '#1e2330', '#606a80'),
    iron,
    2.8,
  );
  // Metallic-gold bevel rails framing the glowing energy track.
  path(
    'M16 -12L122 -13 122 -6.5 16 -6.5Z M16 6.5L122 6.5 122 13 16 12Z',
    gilt(16, -12, 122, 12),
    iron,
    1.6,
  );
  // Glowing golden energy conduit channel down the center of the extended haft.
  path('M18 -3.2L122 -3.2 122 3.2 18 3.2Z', '#ffd644', '#6b360a', 1.2);
  line([20, 0, 120, 0], '#fffce2', 1.9);
  for (const rx of [32, 62, 92]) {
    path(`M${rx - 4} -14L${rx + 4} -14 ${rx + 4} 14 ${rx - 4} 14Z`, '#646f85', iron, 1.5);
    slottedRivet(rx, -9.5, 1.9, 0.5);
    slottedRivet(rx, 9.5, 1.9, -0.5);
  }

  // 3) Twin angled glowing golden-amber phial cartridges flanking the forward spear-pike!
  for (const s of [-1, 1]) {
    phialCell(168, s * 33, s * 0.98, 6.2, 12.2);
  }

  // 4) Razor-sharp 4-faceted diamond spear-pike thrusting forward between the twin angled phials.
  path(
    'M170 -11L192 -14 232 0 192 14 170 11 180 0Z',
    grad(172, -14, 232, 14, '#fff8cc', '#e5a734', '#7a400e', '#f5c758'),
    iron,
    2.7,
  );
  path('M182 -10L193 -12 228 0 183 0Z', '#ffffff');
  line([180, 0, 228, 0], '#4d290c', 1.5);

  // 5) Unfolded colossal serrated twin crescent battle-axe wings (symmetrical Top & Bottom)!
  for (const s of [-1, 1]) {
    save(0, 0, 0, 1, s);
    // Curved gunmetal-steel mechanical hinge-arms & structural truss behind the blade.
    path('M94 12L86 44 108 66 134 62 126 40 112 12Z', steelArm, iron, 2.3);
    path('M138 12L152 46 176 58 190 46 168 18Z', steelArm, iron, 2.2);
    // Dark recessed gear bay + TWO prominent interlocking bronze-gold clockwork cogwheels!
    path('M96 18L112 58 164 62 178 36 146 14Z', '#191d28', iron, 1.8);
    gearWheel(116, 40, 21.5, 16, 11, bronzeGear, 0.2);
    gearWheel(148, 38, 13.8, 10, 9, bronzeGear, -0.35);

    // Sweeping razor-sharp serrated golden battle-axe outer cutting blade!
    // Dramatic pointed rear hook (80, 56), 3 crisp crescent saw-notches along the outer arc,
    // and razor-pointed forward horn tip (208, 76)!
    path(
      'M80 56L100 84 114 78 126 102 142 95 156 113 172 103 190 100 208 74 196 42 184 54 176 68 148 76 116 66 96 46Z',
      edgeGold,
      iron,
      3.3,
    );
    // Blinding white-gold razor cutting-edge bevel tracing every serration tooth & point!
    path(
      'M84 58L101 81 114 74 127 98 142 91 156 109 171 99 188 96 204 74 195 50 185 74 156 94 128 86 104 71Z',
      '#fffcd6',
    );
    // Deep forged bronze-gold inner blade face bevel.
    path('M94 52L116 70 148 80 178 72 192 50 182 62 150 70 120 61 100 44Z', innerBronze, iron, 1.8);
    // Heavy riveted metallic-gold inner collar strap with 4 crisp slotted brass screws!
    path('M89 44L114 64 149 74 182 65 196 42 185 36 172 54 147 61 118 53 97 37Z', gold, iron, 2.3);
    slottedRivet(104, 48, 2.4, 0.7);
    slottedRivet(127, 60, 2.5, 0.2);
    slottedRivet(156, 65, 2.5, -0.4);
    slottedRivet(181, 53, 2.4, -0.9);
    end();
  }

  // 6) Diagonal armored metallic-gold central gear lock-arms crossing behind the diamond core.
  for (const s of [-1, 1]) {
    save(148, 0, 0, 1, s);
    path('M-24 12L-6 26 24 26 32 10 14 6 -12 6Z', gold, iron, 2.1);
    slottedRivet(8, 17, 2.1, 0.4);
    end();
  }

  // 7) Central heavy double-beveled sharp metallic-gold diamond bezel + blazing energy core!
  save(148, 0);
  path('M0 -29L29 0 0 29 -29 0Z', gold, iron, 3.1);
  path('M0 -25L24 0 0 -10 -24 0Z', '#fff9d6');
  path('M0 -20L20 0 0 20 -20 0Z', '#7c420e', iron, 1.7);
  jewel(0, 0, 19.5, '#fff068', '#e07208');
  path('M0 -18L2.8 -3 18 0 2.8 3 0 18 -2.8 3 -18 0 -2.8 -3Z', '#ffffff');
  halo(0, 0, 58, '#ffd43b', 0.72);
  end();
}

export {
  greatCrystal,
  greatEdge,
  greatRune,
  emberKatana,
  roseTalon,
  violetMaul,
  frostBow,
  chargeSword,
  chargeShield,
  chargeAxe,
  saya,
  quiver,
  crystalArrow,
  smithy,
  enamel,
};
