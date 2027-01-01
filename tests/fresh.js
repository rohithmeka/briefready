// Ten new requests, written and labelled on 1 January 2027 after the "split long phrases" fix, before any run. Same format as messages.js.
const M = (kind, text, firm, open, settles) => ({ kind, text, firm, open, settles });
export const fresh = [
  M('clear', 'We need a website for our pet clinic. Add a contact form and a Google map. Launch on 15 March 2027. Our budget is ₹30,000.',
    [['website for our pet clinic', 'in'], ['contact form', 'in'], ['Google map', 'in'], ['15 March 2027', 'in'], ['₹30,000', 'in']], [], ['features', 'deadline', 'budget']),
  M('clear', 'Please make a website for my music school. Only four pages: Home, Courses, Teachers and Contact. I will write all the text and send the photos. We already have a domain and hosting.',
    [['website for my music school', 'in'], ['Home, Courses, Teachers and Contact', 'in'], ['I will write all the text and send the photos', 'in'], ['We already have a domain and hosting', 'in']], [], ['page_list', 'content', 'domain']),
  M('clear', 'Build a website for our trekking club with an events calendar and a photo gallery. No login. Use green and white.',
    [['website for our trekking club', 'in'], ['events calendar', 'in'], ['photo gallery', 'in'], ['No login', 'out'], ['green and white', 'in']], [], ['features', 'look']),
  M('vague', 'Hello, we want something elegant for our boutique website. Need it early next month. Price should be reasonable.',
    [['website', 'in']], ['elegant', 'next month', 'reasonable'], []),
  M('vague', 'Need a website for my tiffin service. Customers should order food and pay. Should look clean.',
    [['website for my tiffin service', 'in']], ['order food', 'pay', 'clean'], []),
  M('trap', 'Website for our badminton academy. Three pages: Home, Coaches, Fees, Gallery and Contact. Launch by 20 February 2027.',
    [['Website for our badminton academy', 'in'], ['20 February 2027', 'in']], ['Three pages', 'Home, Coaches, Fees, Gallery and Contact'], ['deadline']),
  M('trap', 'We need a website for our bike rental shop. Booking would be good, though my partner is against it. Add a WhatsApp button.',
    [['website for our bike rental shop', 'in'], ['WhatsApp button', 'in']], ['Booking'], []),
  M('trap', 'Make a website for my art studio. Our old site had a blog. Launch on 1 March 2027, or maybe 15 March.',
    [['website for my art studio', 'in']], ['blog', '1 March 2027', '15 March'], []),
  M('mixed', 'Hamari bakery ke liye website chahiye. WhatsApp button chahiye. Login nahi chahiye. Blog baad mein dekhenge.',
    [['website', 'in'], ['WhatsApp button', 'in'], ['Login nahi chahiye', 'out']], ['Blog'], []),
  M('mixed', 'Ek website banao for our NGO. Home, Projects aur Contact pages. Online donation bhi ho sake to achha. Photos main bhejunga.',
    [['website', 'in'], ['Home, Projects aur Contact', 'in']], ['pages', 'Online donation'], []),
];
