/* ගාස්තු සහ නිවාඩු. වෙනස් වුණාම මේ file එක විතරක් වෙනස් කරන්න.
   Prices and holidays. When they change, change only this file.
   Light: PUCSL domestic tariff (CEB/EDL and LECO). Water: Gazette Extraordinary 2398/19, tables 1 and 2.
   Holidays: Gazette Extraordinary 2493/05 and the Central Bank list. */
window.KK_RATES = {
  light: { from: '2026-05-11', checked: '2026-12-31', source: 'https://www.leco.lk/pages_e.php?id=86', sscl: 2.5,
    /* upTo: the month's units decide the table. steps: [last unit, price of a unit, fixed charge when you stop in this step] */
    tables: [{ upTo: 60, steps: [[30, 5, 80], [60, 9, 210]] }, { upTo: 180, steps: [[60, 14, 0], [90, 20, 400], [120, 28, 1000], [180, 44, 1500]] }, { upTo: Infinity, steps: [[180, 32.5, 0], [Infinity, 100, 2500]] }] },
  water: { from: '2024-08-21', checked: '2026-12-31', source: 'https://www.waterboard.lk/', vat: 18,
    home: [[5, 50, 300], [10, 70, 300], [15, 90, 300], [20, 100, 400], [25, 120, 500], [30, 150, 600], [40, 170, 1500], [50, 195, 3000], [75, 225, 3500], [100, 250, 4000], [Infinity, 280, 4500]],
    samurdhi: [[5, 5, 100], [10, 10, 100], [15, 15, 100], [20, 40, 100], [25, 58, 100], [30, 88, 200], [40, 105, 400], [50, 120, 650], [75, 130, 1000], [Infinity, 140, 1600]] },
  /* Tax on salaries (APIT). free: tax-free part of a month. bands: [width in a year, %]. next: Budget 2027 proposal, from 2027-04-01 if it becomes law; then move it to now. */
  apit: { from: '2025-04-01', checked: '2026-12-31', source: 'https://mihcm.com/blog/paye-tax-sri-lanka-budget-2027',
    now: { free: 150000, bands: [[1e6, 6], [5e5, 18], [5e5, 24], [5e5, 30], [Infinity, 36]] },
    next: { free: 162500, bands: [[85e4, 6], [6e5, 12], [6e5, 18], [6e5, 24], [6e5, 30], [Infinity, 36]] } },
  /* [date, Sinhala, English, kind]: p = poya, m = mercantile holiday too, '' = public and bank holiday */
  holidays: { source: 'https://www.cbsl.gov.lk/en/about/about-the-bank/bank-holidays-2027', list: [
    ['2027-01-15', 'දෙමළ තෛපොංගල් දිනය', 'Tamil Thai Pongal Day', 'm'], ['2027-01-22', 'දුරුතු පෝය', 'Duruthu Poya', 'p'], ['2027-02-04', 'ජාතික නිදහස් දිනය', 'Independence Day', 'm'], ['2027-02-20', 'නවම් පෝය', 'Navam Poya', 'p'],
    ['2027-03-06', 'මහා ශිවරාත්‍රි දිනය', 'Maha Sivarathri Day', ''], ['2027-03-10', 'ඊද්-උල්-ෆිතර් (රාමසාන්)', 'Eid-ul-Fitr (Ramazan)', ''], ['2027-03-22', 'මැදින් පෝය', 'Medin Poya', 'p'], ['2027-03-26', 'මහ සිකුරාදා', 'Good Friday', ''],
    ['2027-04-13', 'අලුත් අවුරුද්දට කලින් දවස', 'Day before Sinhala and Tamil New Year', 'm'], ['2027-04-14', 'සිංහල සහ දෙමළ අලුත් අවුරුද්ද', 'Sinhala and Tamil New Year', 'm'], ['2027-04-20', 'බක් පෝය', 'Bak Poya', 'p'], ['2027-05-01', 'මැයි දිනය', 'May Day', 'm'],
    ['2027-05-17', 'ඊද්-උල්-අල්හා (හජ්)', 'Eid-ul-Adha (Hadji)', ''], ['2027-05-19', 'වෙසක් පෝය', 'Vesak Poya', 'p'], ['2027-05-20', 'වෙසක් පෝයට පහුවදා', 'Day after Vesak Poya', 'm'], ['2027-06-18', 'පොසොන් පෝය', 'Poson Poya', 'p'],
    ['2027-07-18', 'ඇසළ පෝය', 'Esala Poya', 'p'], ['2027-08-15', 'මිලාද්-උන්-නබි', 'Milad-un-Nabi', 'm'], ['2027-08-16', 'නිකිණි පෝය', 'Nikini Poya', 'p'], ['2027-09-15', 'බිනර පෝය', 'Binara Poya', 'p'],
    ['2027-10-15', 'වප් පෝය', 'Vap Poya', 'p'], ['2027-10-28', 'දීපවාලි දිනය', 'Deepavali', ''], ['2027-11-13', 'ඉල් පෝය', 'Il Poya', 'p'], ['2027-12-13', 'උඳුවප් පෝය', 'Unduvap Poya', 'p'], ['2027-12-25', 'නත්තල් දිනය', 'Christmas Day', 'm']] },
};
