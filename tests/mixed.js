// Ten mixed Hindi and English requests, labelled before any run. Same format as messages.js.
const M = (kind, text, firm, open, settles) => ({ kind, text, firm, open, settles });
export const mixed = [
  M('mixed', 'Mujhe apni dukaan ke liye website chahiye. Simple sa design. Jaldi chahiye.', [['website', 'in']], ['Simple sa', 'Jaldi'], []),
  M('mixed', 'Website banana hai for our coaching centre. Blog nahi chahiye. Contact form chahiye.', [['Blog nahi chahiye', 'out'], ['Contact form', 'in']], [], ['features']),
  M('mixed', 'Bhai ek website bana do. Home, About aur Contact pages. Photos main bhej dunga.', [['website', 'in'], ['Home, About aur Contact', 'in'], ['Photos main bhej dunga', 'in']], ['pages'], []),
  M('mixed', 'Restaurant ki website chahiye, log online order kar sake. Shayad baad mein table booking bhi.', [['website', 'in']], ['online order', 'table booking'], []),
  M('mixed', 'Website 15 January tak live honi chahiye. Budget 20,000 rupees hai.', [['15 January tak', 'in'], ['20,000 rupees', 'in']], [], ['deadline', 'budget']),
  M('mixed', 'Humari salon ki website banao. Agar budget mein aaye to gallery bhi daal dena.', [['website', 'in']], ['gallery'], []),
  M('mixed', 'Mere gym ke liye website. Jaisa kal baat hui thi waisa hi design.', [['website', 'in']], ['Jaisa kal baat hui thi'], []),
  M('mixed', 'Clinic ki website chahiye. Online payment mat daalna, lekin appointment booking chahiye.', [['website', 'in'], ['Online payment mat daalna', 'out']], ['appointment booking'], []),
  M('mixed', 'Ek achhi si website banani hai. Kal tak ho jayegi kya?', [['website', 'in']], ['achhi si', 'Kal tak'], []),
  M('mixed', 'School website, sirf teen pages: Home, Admissions, Contact. Text main likhunga. Domain hamare paas hai.', [['School website', 'in'], ['Home, Admissions, Contact', 'in'], ['Text main likhunga', 'in'], ['Domain hamare paas hai', 'in']], [], ['page_list', 'content', 'domain']),
];
