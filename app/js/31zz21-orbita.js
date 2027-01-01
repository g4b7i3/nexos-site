/* ===== Layout Órbita, o visual do tema Nexos 2027 =====
   Uma camada por cima das telas que já existem: nada é refeito, então tudo o que a Hoje e o Mais têm continua lá.
   O tema (e, com ele, o chat e o caderno) entra para o aluno de dois jeitos: na hora, quando ele assiste à
   apresentação até o fim; ou sozinho, desde 28/12/2026, para quem não assistiu. */
// liberado para todos em 28/12/2026 (antes estava marcado para 31/12)
const N27_DIA = new Date(2026, 11, 28).getTime();
const N27_LOCAL = 'nx-apres-2027';
function n27Liberado() {
  if (typeof DEMO_ON !== 'undefined' && DEMO_ON) return false;
  let aqui = false;
  try {
    aqui = !!localStorage.getItem(N27_LOCAL);
  } catch {}
  const v = (S.me && S.me.vistos) || {};
  return aqui || !!v.apres27 || !!v.tema27 || Date.now() >= N27_DIA;
}
const n27On = () => !!(S.user && S.me && !S.staff && !S.espiar && n27Liberado());
// avisos de uma vez só ficam na conta, para não repetirem em outro aparelho
function n27Marcar(chave) {
  if (!S.me || S.staff || S.espiar) return;
  S.me.vistos = { ...(S.me.vistos || {}), [chave]: new Date().toISOString() };
  sb.rpc('nx_marcar_visto', { p_chave: chave }).then(
    () => {},
    () => {},
  );
}
// depois do login: o que a conta já viu vale neste aparelho, e o que só este aparelho sabia vai para a conta
// Quem ganha o tema Nexos 2027 passa a usar ele na hora, mesmo que estivesse em outro tema (Sonho, Gibi etc.).
// Acontece uma vez só por conta: depois disso, se o aluno escolher outro tema em Aparência, a escolha dele fica.
function n27TrocaAuto() {
  if (!S.me || S.me.papel !== 'aluno' || S.staff || S.espiar) return;
  if (typeof DEMO_ON !== 'undefined' && DEMO_ON) return;
  const v = S.me.vistos || {};
  if (v.tema27auto || !n27Liberado()) return;
  const d = document.documentElement.dataset;
  // sai do outro tema e do outro desenho de tela (Bento, Cartaz etc.) e grava a troca na conta
  if (S.me.layout || (d.layout && d.layout !== 'orbita')) aplicarLayout('');
  if (S.me.estilo || d.estilo || S.me.layout) aplicarEstilo('', true);
  n27Marcar('tema27auto');
}
function n27DaConta(m) {
  if (!m || m.papel !== 'aluno' || S.espiar) return;
  const v = m.vistos || {};
  let aqui = false;
  try {
    aqui = !!localStorage.getItem(N27_LOCAL);
    if (!aqui && (v.apres27 || v.tema27)) localStorage.setItem(N27_LOCAL, '1');
  } catch {}
  if (aqui && !v.tema27) n27Marcar('tema27');
  // conta que já tem o tema novo abrindo num aparelho que ainda não sabia disso: a página nasceu com a decoração de
  // Natal (ela é decidida antes de saber quem entrou). Tira na hora, sem esperar a próxima abertura
  if ((v.apres27 || v.tema27) && document.documentElement.dataset.sazonal === 'natal')
    aplicarTema(document.documentElement.dataset.tema === 'escuro' ? 'escuro' : 'claro');
  n27TrocaAuto();
}
// desde 28/12/2026: quem não assistiu à apresentação recebe o tema novo na primeira vez que abre o app
function n27EntradaTalvez() {
  if (!S.user || !S.me || S.staff || S.espiar || Date.now() < N27_DIA) return false;
  if (typeof DEMO_ON !== 'undefined' && DEMO_ON) return false;
  const v = S.me.vistos || {};
  let aqui = false;
  try {
    aqui = !!localStorage.getItem(N27_LOCAL);
  } catch {}
  if (v.tema27 || v.apres27 || aqui) return false;
  store.set(N27_LOCAL, 1);
  n27Marcar('tema27');
  // quem entrou na Nexos depois da liberação já nasce no tema novo, sem a tela de troca
  if (new Date(S.me.criado_em).getTime() >= N27_DIA) return false;
  apresAbertura();
  return true;
}
const ORBITA_IC = {
  planilha: '<path d="M4 6h16v14H4zM4 10h16M9 3v4M15 3v4"/>',
  camera: '<path d="M4 8h4l2-2h4l2 2h4v11H4z"/><circle cx="12" cy="13.5" r="3"/>',
  agua: '<path d="M12 3c4 5 6 8 6 11a6 6 0 01-12 0c0-3 2-6 6-11z"/>',
  conversa: '<path d="M4 5h16v11H9l-5 4z"/>',
  destaque: '<path d="M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6-5.300-3-5.300 3 1.100-6L3.400 9.400l6-.8z"/>',
  treino: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  saude: '<path d="M3 12h4l2-5 4 10 2-5h6"/>',
  mob: '<circle cx="12" cy="5" r="2"/><path d="M5 10h14M12 10v5M12 15l-4 6M12 15l4 6"/>',
  lazer: '<path d="M4 5h16v12H4zM10 8l5 3-5 3z"/>',
  conta: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 5-6 8-6s7 1 8 6"/>',
  // setores e atalhos da área do treinador
  alunos:
    '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c.7-4 3.500-5.500 6.500-5.500s5.800 1.500 6.500 5.500"/><path d="M16 5.200a3.500 3.500 0 010 6.600M18.500 14.800c1.800.8 2.700 2.400 3 5.200"/>',
  gestao: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  agenda: '<path d="M4 6h16v14H4zM4 10h16M9 3v4M15 3v4"/>',
  agentes: '<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 8V4M9 13h.01M15 13h.01M9.500 16h5"/>',
  feedback: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8.500 10.500l2.500 2.500 4.500-4.500"/>',
  evolucao: '<path d="M3 17l5-5 4 3 8-9"/><path d="M15 6h5v5"/>',
  volume: '<path d="M5 20v-5M10 20V9M15 20v-8M20 20V5"/>',
};
// contorno do símbolo da Nexos (icons/simbolo.svg), para a luz desenhar
const ORBITA_SIMB_VB = '58.2 54.5 5528.6 2333.5';
const ORBITA_SIMB_D =
  'M 3964 60 C 3925 64, 3887 77, 3851 100 C 3815 123, 3782 162, 3764 203 C 3730 279, 3734 366, 3777 436 C 3826 517, 3927 566, 4018 552 C 4129 535, 4215 448, 4230 336 C 4235 299, 4231 256, 4217 218 C 4190 143, 4125 85, 4048 66 C 4023 60, 3989 58, 3964 60 M 4824 371 C 4819 373, 4815 376, 4792 397 C 4781 407, 4760 427, 4746 440 C 4732 452, 4715 469, 4707 476 C 4699 483, 4687 494, 4680 501 C 4667 513, 4659 520, 4615 562 C 4601 574, 4575 599, 4556 616 C 4537 634, 4518 652, 4513 656 C 4508 661, 4493 675, 4480 688 C 4466 700, 4448 717, 4438 725 C 4429 734, 4410 752, 4396 765 C 4382 777, 4364 795, 4354 804 C 4339 819, 4306 849, 4288 866 C 4283 870, 4274 878, 4267 885 C 4260 892, 4243 907, 4229 920 C 4216 932, 4199 948, 4191 956 C 4183 963, 4167 978, 4155 989 C 4111 1029, 4105 1035, 4081 1057 C 4068 1069, 4047 1089, 4035 1101 C 4022 1113, 4005 1129, 3996 1137 C 3987 1145, 3976 1155, 3972 1160 C 3961 1170, 3961 1170, 3936 1171 C 3924 1171, 3910 1172, 3905 1173 C 3900 1173, 3889 1174, 3881 1175 C 3866 1176, 3857 1177, 3815 1183 C 3686 1200, 3566 1238, 3409 1310 C 3359 1332, 3267 1380, 3205 1415 C 3193 1422, 3174 1432, 3163 1439 C 3136 1454, 3105 1472, 3072 1492 C 3057 1502, 3043 1510, 3040 1512 C 3031 1517, 2990 1543, 2970 1556 C 2959 1563, 2940 1575, 2928 1583 C 2916 1590, 2900 1600, 2893 1605 C 2874 1617, 2798 1666, 2787 1672 C 2782 1675, 2768 1684, 2756 1692 C 2709 1723, 2698 1730, 2656 1757 C 2632 1772, 2609 1787, 2604 1790 C 2599 1792, 2587 1800, 2578 1806 C 2467 1877, 2333 1956, 2212 2021 C 2158 2051, 2063 2099, 2033 2112 C 2026 2116, 2008 2124, 1994 2130 C 1980 2137, 1957 2147, 1943 2153 C 1928 2159, 1907 2168, 1895 2173 C 1869 2184, 1808 2208, 1781 2217 C 1771 2221, 1755 2226, 1747 2229 C 1731 2235, 1683 2250, 1656 2258 C 1638 2263, 1568 2281, 1550 2285 C 1543 2286, 1532 2289, 1526 2290 C 1470 2302, 1446 2306, 1389 2314 C 1354 2319, 1349 2319, 1322 2321 C 1297 2324, 1293 2324, 1297 2328 C 1299 2331, 1302 2332, 1323 2339 C 1390 2362, 1460 2375, 1551 2382 C 1627 2388, 1749 2383, 1815 2371 C 1819 2370, 1832 2368, 1843 2367 C 1892 2359, 1949 2346, 2017 2327 C 2077 2310, 2134 2290, 2194 2266 C 2213 2258, 2234 2250, 2241 2247 C 2248 2244, 2261 2239, 2269 2235 C 2276 2232, 2294 2224, 2308 2218 C 2332 2207, 2395 2175, 2425 2160 C 2483 2129, 2497 2121, 2511 2114 C 2602 2061, 2633 2043, 2651 2032 C 2658 2028, 2669 2021, 2674 2018 C 2680 2015, 2695 2005, 2708 1997 C 2721 1989, 2737 1978, 2744 1974 C 2751 1970, 2763 1962, 2772 1957 C 2781 1951, 2793 1943, 2799 1940 C 2804 1936, 2818 1927, 2830 1920 C 2841 1912, 2858 1901, 2868 1895 C 2878 1889, 2893 1879, 2903 1873 C 2912 1867, 2932 1853, 2948 1843 C 2963 1833, 2992 1814, 3011 1802 C 3060 1770, 3084 1754, 3100 1744 C 3108 1739, 3123 1729, 3134 1723 C 3185 1690, 3206 1676, 3244 1653 C 3306 1615, 3342 1594, 3386 1569 C 3394 1565, 3409 1556, 3419 1551 C 3459 1528, 3506 1504, 3548 1484 C 3565 1477, 3582 1468, 3588 1466 C 3593 1463, 3608 1457, 3623 1451 C 3637 1445, 3653 1438, 3659 1436 C 3677 1429, 3687 1425, 3739 1406 C 3782 1391, 3847 1375, 3898 1366 C 3991 1349, 4083 1345, 4177 1354 C 4192 1355, 4206 1357, 4210 1357 C 4213 1358, 4219 1359, 4225 1360 C 4246 1362, 4292 1369, 4308 1372 C 4313 1374, 4324 1376, 4334 1378 C 4350 1381, 4361 1383, 4393 1390 C 4429 1399, 4445 1400, 4465 1396 C 4477 1393, 4482 1390, 4496 1376 C 4509 1364, 4522 1352, 4544 1332 C 4551 1326, 4563 1315, 4571 1307 C 4579 1299, 4591 1288, 4598 1283 C 4604 1277, 4614 1268, 4620 1262 C 4636 1248, 4665 1221, 4679 1208 C 4696 1193, 4725 1166, 4737 1155 C 4742 1149, 4756 1137, 4767 1127 C 4790 1106, 4801 1096, 4827 1072 C 4837 1062, 4859 1042, 4875 1028 C 4890 1014, 4909 996, 4917 989 C 4925 982, 4938 969, 4947 961 C 4957 953, 4968 942, 4974 937 C 4980 931, 4989 923, 4994 918 C 5009 905, 5026 889, 5042 874 C 5050 867, 5063 855, 5071 847 C 5080 839, 5091 829, 5097 824 C 5105 816, 5127 796, 5165 761 C 5173 754, 5185 743, 5192 736 C 5199 729, 5209 720, 5215 715 C 5220 710, 5237 695, 5251 682 C 5265 669, 5280 655, 5284 652 C 5287 649, 5296 640, 5304 633 C 5311 627, 5322 616, 5329 611 C 5344 596, 5377 566, 5388 555 C 5393 551, 5407 538, 5419 527 C 5431 516, 5445 504, 5449 500 C 5453 495, 5471 479, 5489 463 C 5507 447, 5527 428, 5535 421 C 5543 414, 5556 401, 5565 393 C 5582 378, 5584 375, 5581 373 C 5580 371, 5535 371, 5204 371 C 4997 371, 4826 371, 4824 371 M 3239 456 C 3070 462, 2899 541, 2771 669 C 2714 727, 2679 776, 2642 852 C 2625 886, 2606 935, 2606 945 C 2606 951, 2609 950, 2622 938 C 2671 893, 2704 864, 2726 848 C 2785 805, 2806 792, 2849 769 C 2904 741, 2942 727, 3006 709 C 3036 701, 3083 693, 3122 690 C 3153 688, 3213 690, 3241 695 C 3270 699, 3308 708, 3332 716 C 3350 721, 3351 722, 3351 725 C 3351 728, 3350 728, 3332 739 C 3301 759, 3261 790, 3228 820 C 3199 847, 3152 895, 3132 919 C 3129 922, 3123 930, 3118 935 C 3083 976, 3021 1059, 2983 1115 C 2977 1124, 2964 1142, 2955 1156 C 2946 1170, 2933 1188, 2927 1198 C 2913 1219, 2874 1276, 2855 1305 C 2846 1317, 2827 1344, 2813 1364 C 2789 1400, 2784 1407, 2761 1439 C 2756 1446, 2746 1460, 2741 1468 C 2711 1510, 2693 1534, 2669 1565 C 2661 1574, 2648 1592, 2639 1604 C 2629 1615, 2619 1629, 2614 1634 C 2610 1639, 2598 1654, 2588 1667 C 2554 1709, 2539 1726, 2511 1758 C 2503 1767, 2493 1779, 2488 1784 C 2476 1797, 2460 1815, 2443 1833 C 2423 1853, 2403 1874, 2401 1878 C 2398 1882, 2400 1883, 2407 1880 C 2425 1871, 2537 1796, 2576 1766 C 2583 1761, 2595 1752, 2604 1746 C 2622 1733, 2644 1717, 2664 1701 C 2683 1686, 2703 1671, 2723 1656 C 2732 1649, 2749 1636, 2760 1627 C 2771 1618, 2791 1602, 2804 1592 C 2818 1582, 2843 1561, 2861 1547 C 2879 1533, 2906 1511, 2922 1499 C 2937 1486, 2955 1472, 2962 1466 C 2973 1457, 3003 1432, 3022 1417 C 3031 1410, 3069 1379, 3097 1355 C 3108 1346, 3125 1332, 3135 1325 C 3145 1317, 3156 1307, 3161 1304 C 3177 1290, 3217 1258, 3223 1254 C 3226 1251, 3239 1241, 3251 1232 C 3275 1212, 3313 1184, 3335 1168 C 3344 1162, 3357 1152, 3365 1146 C 3393 1125, 3448 1088, 3502 1053 C 3584 1000, 3690 944, 3783 904 C 3842 879, 3925 852, 3990 837 C 4007 833, 4075 819, 4084 818 C 4096 816, 4095 812, 4078 800 C 3950 710, 3788 613, 3678 559 C 3519 483, 3381 450, 3239 456 M 1116 518 C 1102 520, 1091 525, 1079 534 C 1071 541, 1067 547, 1059 562 C 1051 576, 1035 604, 1017 635 C 1009 649, 995 673, 987 687 C 979 701, 965 724, 957 738 C 935 777, 916 810, 903 833 C 896 844, 887 859, 883 867 C 879 875, 871 888, 866 897 C 861 905, 851 923, 843 937 C 835 950, 824 970, 817 982 C 799 1013, 786 1035, 781 1045 C 778 1049, 772 1060, 767 1070 C 761 1079, 753 1093, 748 1101 C 744 1109, 729 1135, 715 1159 C 701 1183, 684 1213, 675 1228 C 667 1242, 658 1257, 655 1263 C 651 1271, 639 1292, 620 1324 C 616 1331, 609 1343, 604 1352 C 599 1361, 588 1380, 580 1394 C 572 1408, 557 1434, 548 1450 C 520 1499, 508 1520, 495 1543 C 488 1555, 474 1578, 465 1595 C 456 1611, 446 1629, 443 1634 C 439 1640, 433 1650, 429 1657 C 425 1664, 416 1680, 409 1692 C 377 1747, 360 1777, 307 1870 C 289 1901, 271 1933, 266 1941 C 261 1949, 239 1989, 215 2030 C 175 2099, 162 2123, 143 2156 C 139 2163, 129 2180, 122 2193 C 114 2205, 104 2223, 99 2232 C 85 2256, 61 2299, 61 2301 C 61 2302, 61 2303, 62 2304 C 65 2307, 682 2306, 686 2304 C 688 2302, 692 2297, 697 2287 C 705 2273, 719 2249, 738 2218 C 742 2211, 748 2199, 752 2193 C 756 2186, 763 2173, 768 2165 C 773 2156, 782 2140, 789 2128 C 795 2116, 808 2094, 818 2078 C 827 2062, 839 2042, 843 2035 C 847 2027, 855 2014, 859 2007 C 863 2000, 872 1983, 880 1970 C 915 1909, 925 1891, 942 1863 C 951 1847, 960 1831, 962 1829 C 963 1826, 967 1818, 971 1811 C 976 1804, 985 1787, 993 1774 C 1001 1760, 1011 1742, 1016 1734 C 1021 1725, 1031 1709, 1037 1697 C 1044 1685, 1054 1668, 1060 1658 C 1065 1648, 1073 1634, 1077 1628 C 1088 1609, 1130 1535, 1141 1516 C 1152 1497, 1169 1468, 1189 1434 C 1195 1422, 1208 1400, 1218 1384 C 1227 1368, 1237 1350, 1241 1344 C 1247 1333, 1269 1295, 1295 1250 C 1323 1202, 1330 1189, 1346 1161 C 1356 1144, 1366 1127, 1368 1123 C 1381 1102, 1396 1076, 1401 1068 C 1409 1053, 1426 1024, 1427 1022 C 1431 1018, 1435 1020, 1444 1031 C 1451 1039, 1487 1079, 1507 1100 C 1514 1107, 1523 1117, 1527 1123 C 1532 1128, 1542 1138, 1548 1146 C 1563 1161, 1576 1176, 1590 1191 C 1596 1197, 1608 1211, 1618 1221 C 1627 1231, 1645 1251, 1656 1264 C 1668 1276, 1686 1296, 1696 1308 C 1707 1320, 1724 1338, 1734 1349 C 1744 1361, 1761 1379, 1771 1391 C 1782 1402, 1795 1417, 1800 1422 C 1820 1445, 1846 1473, 1860 1489 C 1869 1498, 1882 1512, 1890 1521 C 1904 1537, 1911 1544, 1934 1569 C 1941 1577, 1955 1591, 1964 1602 C 1990 1630, 2009 1651, 2035 1679 C 2083 1731, 2107 1757, 2152 1806 C 2170 1825, 2186 1843, 2189 1845 C 2195 1851, 2195 1851, 2217 1830 C 2223 1824, 2231 1816, 2235 1812 C 2239 1809, 2256 1793, 2273 1776 C 2290 1760, 2313 1738, 2325 1728 C 2346 1708, 2367 1689, 2385 1671 C 2392 1665, 2406 1651, 2418 1641 C 2445 1615, 2498 1566, 2514 1550 C 2521 1543, 2532 1533, 2539 1527 C 2558 1510, 2585 1484, 2586 1482 C 2588 1479, 2588 1477, 2585 1473 C 2580 1467, 2553 1436, 2538 1420 C 2518 1398, 2509 1388, 2489 1365 C 2480 1354, 2462 1334, 2450 1320 C 2437 1306, 2418 1285, 2407 1272 C 2395 1259, 2381 1244, 2376 1237 C 2370 1231, 2356 1216, 2345 1204 C 2334 1191, 2319 1174, 2312 1166 C 2297 1150, 2282 1133, 2249 1096 C 2238 1084, 2225 1069, 2219 1064 C 2214 1058, 2202 1045, 2194 1036 C 2185 1026, 2173 1013, 2167 1006 C 2161 999, 2144 981, 2130 966 C 2105 938, 2075 906, 2062 891 C 2057 887, 2048 877, 2042 869 C 2035 861, 2024 849, 2017 842 C 2010 835, 2001 824, 1996 819 C 1990 813, 1981 802, 1974 795 C 1955 775, 1927 744, 1917 733 C 1906 721, 1886 698, 1864 674 C 1854 664, 1843 651, 1838 646 C 1832 640, 1821 628, 1813 619 C 1805 610, 1794 598, 1790 593 C 1785 588, 1773 575, 1763 564 C 1740 538, 1734 532, 1726 528 C 1717 523, 1705 519, 1695 517 C 1685 516, 1124 516, 1116 518 M 4044 1483 C 3974 1487, 3923 1495, 3859 1512 C 3769 1535, 3666 1581, 3562 1645 C 3489 1689, 3379 1768, 3285 1842 C 3268 1856, 3248 1872, 3242 1877 C 3235 1882, 3225 1890, 3219 1895 C 3195 1915, 3168 1937, 3152 1950 C 3135 1964, 3095 1997, 3041 2042 C 3027 2054, 3011 2067, 3005 2072 C 3000 2076, 2990 2084, 2984 2090 C 2977 2096, 2960 2110, 2945 2123 C 2929 2136, 2910 2152, 2903 2159 C 2895 2166, 2876 2182, 2860 2194 C 2845 2207, 2823 2225, 2812 2235 C 2800 2245, 2780 2262, 2767 2273 C 2754 2284, 2742 2295, 2740 2298 L 2736 2302 2738 2304 C 2742 2306, 3336 2307, 3341 2304 C 3342 2303, 3357 2291, 3374 2277 C 3391 2263, 3433 2228, 3467 2200 C 3550 2131, 3567 2117, 3585 2102 C 3593 2095, 3611 2080, 3624 2069 C 3638 2058, 3656 2042, 3664 2035 C 3673 2028, 3688 2015, 3699 2007 C 3709 1998, 3721 1989, 3724 1986 C 3727 1984, 3737 1975, 3746 1968 C 3769 1950, 3785 1936, 3807 1918 C 3817 1910, 3832 1897, 3842 1890 C 3851 1882, 3864 1872, 3870 1867 C 3910 1834, 3916 1830, 3919 1830 C 3922 1830, 3948 1855, 4039 1944 C 4061 1966, 4103 2007, 4131 2035 C 4195 2097, 4238 2138, 4312 2212 C 4374 2273, 4405 2302, 4409 2304 C 4413 2306, 5110 2306, 5114 2305 C 5120 2302, 5118 2300, 5090 2273 C 5076 2259, 5054 2238, 5041 2225 C 5028 2213, 5001 2186, 4980 2166 C 4940 2128, 4934 2122, 4872 2062 C 4853 2043, 4818 2010, 4796 1988 C 4773 1966, 4729 1924, 4699 1894 C 4668 1864, 4637 1834, 4629 1826 C 4621 1818, 4601 1800, 4586 1785 C 4571 1769, 4550 1750, 4541 1740 C 4531 1731, 4514 1715, 4503 1704 C 4491 1693, 4471 1674, 4458 1661 C 4444 1648, 4423 1628, 4411 1616 C 4398 1605, 4377 1585, 4363 1572 C 4349 1560, 4332 1543, 4326 1536 C 4307 1518, 4289 1508, 4257 1500 C 4211 1488, 4100 1479, 4044 1483';
const orbitaSvg = (d) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const orbitaPolar = (cx, cy, r, g) => [cx + r * Math.cos((g * Math.PI) / 180), cy + r * Math.sin((g * Math.PI) / 180)];

// vale no tema Nexos 2027 (claro ou escuro), com qualquer paleta de cor: a paleta só troca as cores.
// Quem escolhe outro tema (o Nexos 2026 também) fica com o visual dele
function orbitaOn() {
  const d = document.documentElement.dataset;
  // a equipe já usa o visual novo; o aluno também, desde a liberação geral
  return !!(S.user && !S.espiar && (S.staff || n27Liberado()) && !d.estilo);
}
// liga ou desliga a camada (e, com ela, a época do ano: o layout novo não tem tema de Natal)
function orbitaAplicar() {
  const de = document.documentElement,
    on = orbitaOn();
  // o carregamento do app já abre no visual certo (lido no começo do index.html)
  try {
    if (on) localStorage.setItem('nx-orbita', '1');
    else localStorage.removeItem('nx-orbita');
  } catch {}
  if (on === (de.dataset.layout === 'orbita')) return on;
  if (on) de.dataset.layout = 'orbita';
  else delete de.dataset.layout;
  sazonalAplicar();
  return on;
}
// no tour, o item pode estar num setor fechado do Mais: abre o setor dele
function orbitaRevelar(el) {
  const g = el && el.closest('.ob-grupo');
  const b = g && g.hidden && document.querySelector(`.ob-pla[data-g="${g.dataset.g}"]`);
  if (b) b.click();
}
// barra de baixo: uma bolha desliza até a aba aberta e abre um recorte na barra
function orbitaDock() {
  if (!orbitaAplicar() || $dock.hidden) return;
  const on = [...$dock.querySelectorAll('a.on')].find((a) => a.offsetWidth && !a.classList.contains('dock-eu'));
  const bol = document.createElement('span');
  bol.className = 'ob-bol';
  bol.setAttribute('aria-hidden', 'true');
  if (on) {
    bol.innerHTML = on.querySelector('svg') ? on.querySelector('svg').outerHTML : '';
    $dock.style.setProperty('--ox', on.offsetLeft + on.offsetWidth / 2 + 'px');
  } else {
    bol.hidden = true;
    $dock.style.setProperty('--ox', '-90px');
  }
  $dock.appendChild(bol);
}
// Hoje: disco do treino (as luzes giram e desenham o símbolo), atalhos, e os próximos dias em degraus
function orbitaHoje(x) {
  if (!orbitaOn()) return;
  const hero = $app.querySelector('.hoje-hero');
  if (!hero || $app.querySelector('.cd-capa')) return;
  // capa do caderno do atleta (visor com a foto ao fundo); o treino de cada dia vai junto, para ligar às anotações
  const treinos = {};
  for (let i = -6; i <= 6; i++) {
    const d = isoDia(Date.now() + i * 864e5),
      ps = x.planoSem.filter((q) => q.data === d),
      p = ps.find((q) => !semCorrida(q)) || ps[0],
      fo = x.forcaDia(d);
    const t = p && p.tipo !== 'folga' ? p.titulo || nomeTipo(p.tipo) : fo ? fo.titulo || 'Musculação' : '';
    if (t) treinos[d] = t;
  }
  const card = document.createElement('section');
  card.className = 'card cd-capa';
  card.setAttribute('aria-label', 'Caderno do atleta');
  cadHoje(card, treinos);
  // depois da Leitura do tempo vem o treino de hoje detalhado e, logo abaixo dele, a capa do caderno
  const ancora = document.getElementById('calor-hoje') || document.getElementById('atend-hoje') || hero;
  const lbl = document.getElementById('hoje-treino-lbl'),
    pilha = lbl && lbl.nextElementSibling;
  if (lbl && pilha) {
    ancora.after(lbl);
    lbl.after(pilha);
    pilha.after(card);
  } else ancora.after(card);
  // fora da tela as animações param, para não gastar bateria
  if (window.IntersectionObserver)
    new IntersectionObserver((v) => card.classList.toggle('ob-pausa', !v[0].isIntersecting)).observe(card);
  // próximos 7 dias, um degrau por dia
  const DS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const deg = Array.from({ length: 7 }, (_, i) => {
    const d = isoDia(Date.now() + i * 864e5),
      ps = x.planoSem.filter((p) => p.data === d),
      p = ps.find((q) => !semCorrida(q)) || ps[0];
    const fo = x.forcaDia(d),
      corrida = p && p.tipo !== 'folga';
    const t = corrida
      ? p.titulo || nomeTipo(p.tipo)
      : fo
        ? fo.titulo || 'Musculação'
        : p
          ? 'Descanso'
          : 'Sem treino marcado';
    const s = [
      corrida && p.distancia_km ? `${f1(+p.distancia_km)} km` : corrida && p.duracao_min ? `${p.duracao_min} min` : '',
      fo ? (corrida ? 'e musculação' : 'musculação') : '',
    ]
      .filter(Boolean)
      .join(' · ');
    const feito = p && x.corrSem.find((c) => c.plano_id === p.id);
    return `<a href="#/planilha" class="ob-dg c${i + 1}${i === 0 ? ' hoje' : ''}"><span class="ob-dd">${i === 0 ? 'hoje' : DS[new Date(d + 'T12:00:00').getDay()]}</span><span class="ob-dt"><b>${esc(t)}</b>${s ? `<small>${s}</small>` : ''}</span>${feito ? '<span class="ob-ds">feito</span>' : ''}</a>`;
  });
  // fica lá embaixo, logo acima do card Sua semana
  const rec = $app.querySelector('.semana-comp') || document.getElementById('rec-box');
  if (!rec) return;
  // hoje fica fixo; os outros seis dias passam um a um na faixa de baixo (o primeiro repete no fim, para a volta ser contínua)
  rec.insertAdjacentHTML(
    'beforebegin',
    `<p class="sec-lbl">Próximos dias</p><div class="ob-deg">${deg[0]}<div class="ob-rol"><div class="ob-rol-t">${deg.slice(1).join('')}${deg[1]}</div></div><div class="ob-rol-p" aria-hidden="true">${'<i></i>'.repeat(6)}</div></div>`,
  );
  const caixa = rec.previousElementSibling,
    trilho = caixa.querySelector('.ob-rol-t'),
    pts = [...caixa.querySelectorAll('.ob-rol-p i')];
  let k = 0,
    visto = true;
  const marca = () => pts.forEach((p, i) => p.classList.toggle('on', i === k % 6));
  marca();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return caixa.classList.add('ob-parado');
  if (window.IntersectionObserver) new IntersectionObserver((v) => (visto = v[0].isIntersecting)).observe(caixa);
  trilho.addEventListener('transitionend', () => {
    if (k < 6) return;
    k = 0;
    trilho.style.transition = 'none';
    trilho.style.transform = 'translateY(0)';
  });
  const tic = setInterval(() => {
    if (!document.body.contains(trilho)) return clearInterval(tic);
    if (!visto || document.hidden) return;
    k++;
    trilho.style.transition = '';
    trilho.style.transform = `translateY(${-k * 58}px)`;
    marca();
  }, 2600);
}
// Mais: os setores em arco ao redor do símbolo; cada toque mostra os cards daquele setor
function orbitaMais() {
  if (!orbitaOn() || $app.querySelector('.ob-arco')) return;
  const grupos = [{ n: 'Destaques', ic: 'destaque', nos: [] }];
  const IC = {
    treino: 'treino',
    saúde: 'saude',
    alongamento: 'mob',
    entretenimento: 'lazer',
    conta: 'conta',
    // setores do Mais do treinador
    acompanhar: 'alunos',
    equipe: 'conversa',
    assessoria: 'gestao',
    avalia: 'evolucao',
    agenda: 'agenda',
    gravar: 'camera',
  };
  let ancora = null;
  [...$app.children].forEach((el) => {
    if (el.matches('.eyebrow, h1, .busca-campo')) return;
    if (el.matches('p.sec-lbl')) {
      const nome = el.textContent.trim();
      el.hidden = true;
      // a Ajuda (tour) fica junto da Conta
      if (/^ajuda$/i.test(nome) && grupos.length > 1) return;
      const k = Object.keys(IC).find((c) => nome.toLowerCase().startsWith(c));
      grupos.push({ n: nome, ic: IC[k] || 'destaque', nos: [] });
      return;
    }
    if (!ancora) ancora = el;
    grupos[grupos.length - 1].nos.push(el);
  });
  // o Yoga é alongamento: sai dos destaques e vai para o setor dele
  const yoga = grupos[0].nos.find((n) => n.matches('.yg-banner')),
    gAl = grupos.find((g) => g.ic === 'mob');
  if (yoga && gAl) {
    grupos[0].nos.splice(grupos[0].nos.indexOf(yoga), 1);
    gAl.nos.unshift(yoga);
    if (ancora === yoga) ancora = grupos[0].nos[0] || gAl.nos[1] || yoga;
  }
  const vivos = grupos.filter((g) => g.nos.some((n) => n.tagName === 'A' || n.querySelector('a, button')));
  if (vivos.length < 2 || !ancora) return;
  let sel = 0;
  try {
    sel = Math.min(vivos.length - 1, +sessionStorage.getItem('nx-orbita-setor') || 0);
  } catch {}
  // com seis setores ou mais o arco vira roleta (gira com o dedo, como na Hoje do treinador): cinco aparecem
  // por vez, bem espaçados, e os outros chegam ao girar. Com menos que isso cabem todos e o arco fica parado.
  const gira = vivos.length >= 6;
  const passo = gira ? 24 : Math.min(26, 124 / (vivos.length - 1)),
    ini = gira ? -48 : (-passo * (vivos.length - 1)) / 2;
  const arco = document.createElement('section');
  arco.className = `ob-arco${!gira && vivos.length > 8 ? ' ob-denso' : ''}`;
  arco.setAttribute('aria-label', 'Setores');
  arco.innerHTML =
    `<div class="ob-sol"><div><img src="icons/simbolo.svg" alt=""><small>setor</small><b id="ob-sol-n"></b></div></div>` +
    vivos
      .map((g, i) => {
        const [px, py] = orbitaPolar(14, 190, 190, ini + i * passo);
        return `<button type="button" class="ob-pla" data-g="${i}" style="left:${px.toFixed(0)}px;top:${py.toFixed(0)}px"><span>${orbitaSvg(ORBITA_IC[g.ic])}</span><em>${esc(g.n)}</em></button>`;
      })
      .join('');
  ancora.before(arco);
  vivos.forEach((g, i) => {
    const cx = document.createElement('div');
    cx.className = 'ob-grupo';
    cx.dataset.g = i;
    arco.after(cx);
    g.nos.forEach((n) => cx.appendChild(n));
    g.cx = cx;
  });
  // a ordem na tela segue a do arco
  vivos.forEach((g) => $app.appendChild(g.cx));
  grupos.filter((g) => !vivos.includes(g)).forEach((g) => g.nos.forEach((n) => (n.hidden = true)));
  const pinta = () => {
    vivos.forEach((g, i) => (g.cx.hidden = i !== sel));
    arco.querySelectorAll('.ob-pla').forEach((b, i) => b.setAttribute('aria-pressed', i === sel));
    document.getElementById('ob-sol-n').textContent = vivos[sel].n;
  };
  arco.addEventListener('click', (e) => {
    const b = e.target.closest('.ob-pla');
    if (!b) return;
    sel = +b.dataset.g;
    try {
      sessionStorage.setItem('nx-orbita-setor', sel);
    } catch {}
    pinta();
  });
  pinta();
  // a roleta abre com o setor escolhido à vista
  if (gira) orbitaRoleta(arco, passo, ini, S.staff ? 'nx-orbita-giro-mais-eq' : 'nx-orbita-giro-mais', sel);
}
// Roleta: os atalhos giram em volta do símbolo quando o dedo arrasta para cima ou para baixo (ou com a rodinha do mouse).
// A volta é sem fim: o atalho que some embaixo volta por cima. passo = graus entre um atalho e outro; ini = ângulo do primeiro
// chave = onde o giro fica guardado durante a visita; foco = atalho que precisa estar à vista ao abrir (opcional)
function orbitaRoleta(arco, passo, ini, chave, foco) {
  chave = chave || 'nx-orbita-giro2';
  const its = [...arco.querySelectorAll('.ob-pla')],
    n = its.length,
    volta = n * passo,
    R = 190;
  if (n < 2) return;
  let off = 0;
  try {
    off = +sessionStorage.getItem(chave) || 0;
  } catch {}
  if (foco != null) {
    // se o atalho em foco estiver escondido com o giro guardado, a roleta abre com ele no meio
    let a = ini + foco * passo + off;
    a = ((((a + volta / 2) % volta) + volta) % volta) - volta / 2;
    if (Math.abs(a) > 50) off = Math.round(-(ini + foco * passo) / passo) * passo;
  }
  const pinta = () => {
    its.forEach((el, i) => {
      // ângulo do atalho, sempre entre -volta/2 e +volta/2
      let a = ini + i * passo + off;
      a = ((((a + volta / 2) % volta) + volta) % volta) - volta / 2;
      const [px, py] = orbitaPolar(14, 190, R, a),
        fora = Math.abs(a),
        op = fora <= 56 ? 1 : Math.max(0, 1 - (fora - 56) / 12);
      el.style.left = px.toFixed(1) + 'px';
      el.style.top = py.toFixed(1) + 'px';
      el.style.opacity = op;
      el.style.visibility = op <= 0.02 ? 'hidden' : '';
    });
  };
  const guarda = () => {
    try {
      sessionStorage.setItem(chave, String(Math.round(off)));
    } catch {}
  };
  let quadro = 0;
  // para no atalho mais próximo (encaixe), com o resto do embalo do dedo
  const solta = (vel) => {
    cancelAnimationFrame(quadro);
    const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const alvo = Math.round((off + (calmo ? 0 : vel * 9)) / passo) * passo;
    if (calmo) {
      off = alvo;
      pinta();
      return guarda();
    }
    const passoA = () => {
      const d = alvo - off;
      if (Math.abs(d) < 0.15) {
        off = alvo;
        pinta();
        return guarda();
      }
      off += d * 0.18;
      pinta();
      quadro = requestAnimationFrame(passoA);
    };
    quadro = requestAnimationFrame(passoA);
  };
  // área de toque da roleta: a faixa dos atalhos (o símbolo, à esquerda, continua deixando a página rolar)
  const trilho = document.createElement('div');
  trilho.className = 'ob-trilho';
  trilho.setAttribute('aria-hidden', 'true');
  arco.prepend(trilho);
  arco.classList.add('ob-roleta');
  let y0 = null,
    off0 = 0,
    andou = false,
    vel = 0,
    yAnt = 0,
    tAnt = 0;
  const pega = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (!e.target.closest('.ob-pla, .ob-trilho')) return;
    cancelAnimationFrame(quadro);
    y0 = yAnt = e.clientY;
    tAnt = e.timeStamp;
    off0 = off;
    andou = false;
    vel = 0;
  };
  const move = (e) => {
    if (y0 == null) return;
    const dy = e.clientY - y0;
    if (!andou && Math.abs(dy) < 7) return;
    if (!andou) {
      andou = true;
      try {
        arco.setPointerCapture(e.pointerId);
      } catch {}
    }
    // o dedo anda sobre o arco: graus = distância ÷ raio
    off = off0 + (dy / R) * (180 / Math.PI);
    const dt = Math.max(1, e.timeStamp - tAnt);
    vel = 0.7 * vel + 0.3 * ((((e.clientY - yAnt) / R) * (180 / Math.PI)) / dt) * 16;
    yAnt = e.clientY;
    tAnt = e.timeStamp;
    pinta();
  };
  const larga = () => {
    if (y0 == null) return;
    y0 = null;
    if (andou) solta(vel);
  };
  arco.addEventListener('pointerdown', pega);
  arco.addEventListener('pointermove', move);
  arco.addEventListener('pointerup', larga);
  arco.addEventListener('pointercancel', larga);
  // depois de girar, o toque que soltou não abre o atalho
  arco.addEventListener(
    'click',
    (e) => {
      if (!andou) return;
      andou = false;
      e.preventDefault();
      e.stopPropagation();
    },
    true,
  );
  arco.addEventListener('dragstart', (e) => e.preventDefault());
  let tRoda = 0;
  arco.addEventListener(
    'wheel',
    (e) => {
      if (!e.target.closest('.ob-pla, .ob-trilho')) return;
      e.preventDefault();
      cancelAnimationFrame(quadro);
      off -= e.deltaY * 0.12;
      pinta();
      clearTimeout(tRoda);
      tRoda = setTimeout(() => solta(0), 140);
    },
    { passive: false },
  );
  // pelo teclado: as setas giram um atalho por vez; o foco num atalho escondido traz ele para a frente
  arco.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    off += e.key === 'ArrowDown' ? -passo : passo;
    solta(0);
  });
  pinta();
}
// Hoje do treinador: o arco fica logo abaixo da saudação, com os atalhos do dia e o que espera por ele em cada um
function orbitaStaffHoje(pedem) {
  if (!orbitaOn() || !S.staff || $app.querySelector('.ob-arco')) return;
  const ancora = document.getElementById('al-cont');
  if (!ancora) return;
  const selo = (h) => {
    const b = $dock.querySelector(`a[href="${h}"] .badge`);
    return b && !b.hidden ? b.textContent.trim() : '';
  };
  const itens = [
    // seis aparecem de início; o sétimo (Mensagens, que também está na barra de baixo) aparece ao girar
    ['#/alunos', 'alunos', 'Atletas', selo('#/alunos')],
    ['#/contato', 'feedback', 'Feedback dos treinos', S.cache.contatoAtrasados || ''],
    ['#/relatorios', 'evolucao', 'Evolução dos alunos', ''],
    ['#/volume', 'volume', 'Volume de corrida', ''],
    ['#/agentes', 'agentes', 'Agentes', ''],
    ['#/agenda', 'agenda', 'Agenda', ''],
    ['#/mensagens', 'conversa', 'Mensagens', selo('#/mensagens')],
  ];
  const passo = 21,
    ini = -52.5;
  const arco = document.createElement('section');
  arco.className = 'ob-arco ob-arco-eq';
  arco.setAttribute('aria-label', 'Atalhos de hoje');
  arco.innerHTML =
    `<div class="ob-sol"><div><img src="icons/simbolo.svg" alt=""><small>hoje</small><b>${pedem ? `${pedem} ${pedem === 1 ? 'aluno pede' : 'alunos pedem'} atenção` : 'Alunos em dia'}</b></div></div>` +
    itens
      .map(([h, ic, n, q], i) => {
        const [px, py] = orbitaPolar(14, 190, 190, ini + i * passo);
        return `<a class="ob-pla" href="${h}" style="left:${px.toFixed(0)}px;top:${py.toFixed(0)}px"><span>${orbitaSvg(ORBITA_IC[ic])}<i class="ob-n" data-n="${h}"${q ? '' : ' hidden'}>${q}</i></span><em>${n}</em></a>`;
      })
      .join('');
  ancora.after(arco);
  ancora.hidden = true;
  orbitaRoleta(arco, passo, ini);
  // itens que os agentes deixaram esperando
  sb.from('nx_agente_itens')
    .select('id', { count: 'exact', head: true })
    .eq('org_id', S.org.id)
    .eq('estado', 'novo')
    .then(
      (r) => {
        const el = arco.querySelector('[data-n="#/agentes"]');
        if (el && r.count) {
          el.textContent = r.count;
          el.hidden = false;
        }
      },
      () => {},
    );
}
// Evolução: cada tópico abre com uma abertura de uns 4 s (o símbolo se desenha, o título sobe, a cortina abre e os
// cards entram). Só opacidade e deslocamento, para não pesar no celular; um toque pula. Sem animação se o aparelho pede.
const ORBITA_TOPICOS = {
  atividades: 'Atividades',
  previsoes: 'Previsões de desempenho',
  relatorio: 'Resumo do mês',
  treinos: 'Treinos de musculação',
  corrida: 'Corrida',
  cargas: 'Cargas',
  avaliacoes: 'Avaliações',
  fotos: 'Fotos de evolução',
};
let orbitaAbT = [];
function orbitaAbertura(titulo) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  orbitaAbT.forEach(clearTimeout);
  document.querySelectorAll('.ob-ab').forEach((e) => e.remove());
  const el = document.createElement('div');
  el.className = 'ob-ab';
  el.innerHTML = `<i class="ob-ab-c c1"></i><i class="ob-ab-c c2"></i>
    <div class="ob-ab-m"><svg viewBox="${ORBITA_SIMB_VB}"><path class="ob-ab-f" d="${ORBITA_SIMB_D}"/><path class="ob-ab-t" pathLength="1" d="${ORBITA_SIMB_D}"/></svg>
      <small>sua evolução</small>
      <b>${titulo
        .split(' ')
        .map((w, i) => `<span style="animation-delay:${(1.15 + i * 0.13).toFixed(2)}s">${esc(w)}</span>`)
        .join(' ')}</b><u></u></div><button type="button" class="ob-ab-pular">Pular</button>`;
  document.body.appendChild(el);
  const fim = () => {
    orbitaAbT.forEach(clearTimeout);
    el.remove();
    $app.classList.remove('ob-entra');
  };
  el.onclick = fim;
  orbitaAbT = [
    setTimeout(() => $app.classList.add('ob-entra'), 2750),
    setTimeout(() => el.remove(), 3450),
    setTimeout(() => $app.classList.remove('ob-entra'), 4400),
  ];
}
window.addEventListener('hashchange', (e) => {
  const m = /^#\/historico\/([a-z]+)$/.exec(location.hash);
  // só ao entrar no tópico a partir da tela Evolução (ao voltar de uma tela de dentro, não repete)
  if (m && ORBITA_TOPICOS[m[1]] && /#\/historico$/.test(e.oldURL || '') && orbitaOn())
    orbitaAbertura(ORBITA_TOPICOS[m[1]]);
});
