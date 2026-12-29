// Brands people in India pay often, with the kind of spending each one is.
// "name|website|other names". The website is only used to fetch the logo.
const LIST = {
  food: "Swiggy|swiggy.com;Zomato|zomato.com;Domino's Pizza|dominos.co.in|dominos;McDonald's|mcdonalds.com|mcd;KFC|kfc.co.in;Burger King|burgerking.in;Pizza Hut|pizzahut.co.in;Subway|subway.com;Starbucks|starbucks.in;Cafe Coffee Day|cafecoffeeday.com|ccd;Third Wave Coffee|thirdwavecoffeeroasters.com;Blue Tokai|bluetokaicoffee.com|blue tokai coffee;Chaayos|chaayos.com;Chai Point|chaipoint.com;EatSure|eatsure.com;Faasos|faasos.com;Behrouz Biryani|behrouzbiryani.com;Haldiram's|haldirams.com|haldiram;Barbeque Nation|barbequenation.com;Wow! Momo|wowmomo.com|wow momo;Baskin Robbins|baskinrobbinsindia.com;Taco Bell|tacobell.co.in;Popeyes|popeyes.in;A2B|a2b.com|adyar ananda bhavan,a2b adyar ananda bhavan;Saravana Bhavan|saravanabhavan.co|hotel saravana bhavan,hsb;Magicpin|magicpin.in;Swiggy Dineout|swiggy.com|dineout",
  groceries: "Zepto|zeptonow.com;Blinkit|blinkit.com|grofers;Swiggy Instamart|swiggy.com|instamart;BigBasket|bigbasket.com|bb now,bbnow,big basket;JioMart|jiomart.com;DMart|dmart.in|d mart,dmart ready;Amazon Fresh|amazon.in;Flipkart Minutes|flipkart.com;Reliance Smart|relianceretail.com|reliance fresh,smart bazaar;More Supermarket|moreretail.in|more;Spencer's|spencers.in|spencers;Nilgiris|nilgiris1905.com;Star Bazaar|starbazaar.in|star bazaar;Country Delight|countrydelight.in;Milkbasket|milkbasket.com;Licious|licious.in;FreshToHome|freshtohome.com;Aavin|aavin.tn.gov.in;Nandini|kmfnandini.coop;Nature's Basket|naturesbasket.co.in",
  transport: "Uber|uber.com;Ola|olacabs.com|ola cabs;Rapido|rapido.bike;Namma Yatri|nammayatri.in;BluSmart|blu-smart.com;Indian Oil|iocl.com|iocl,indianoil;Bharat Petroleum|bharatpetroleum.in|bpcl,bp petrol;HP Petrol|hindustanpetroleum.com|hpcl;Shell|shell.in;Nayara Energy|nayaraenergy.com|nayara;FASTag|npci.org.in|fast tag;Park+|parkplus.io|park plus;Namma Metro|bmrc.co.in|bmrcl;Chennai Metro|chennaimetrorail.org|cmrl;Delhi Metro|delhimetrorail.com|dmrc;BMTC|mybmtc.karnataka.gov.in;MTC|mtcbus.tn.gov.in;Yulu|yulu.bike;Ather|atherenergy.com|ather grid;Zoomcar|zoomcar.com",
  shopping: "Amazon|amazon.in;Flipkart|flipkart.com;Myntra|myntra.com;Meesho|meesho.com;Ajio|ajio.com;Nykaa|nykaa.com;Tata Cliq|tatacliq.com;Croma|croma.com;Reliance Digital|reliancedigital.in;Vijay Sales|vijaysales.com;Decathlon|decathlon.in;IKEA|ikea.com;Zudio|zudio.com;Westside|westside.com;Max Fashion|maxfashion.in;Pantaloons|pantaloons.com;Lifestyle|lifestylestores.com;Shoppers Stop|shoppersstop.com;H&M|hm.com|h and m,hm;Zara|zara.com;Uniqlo|uniqlo.com;Nike|nike.com;Adidas|adidas.co.in;Puma|puma.com;Bata|bata.com;Lenskart|lenskart.com;Tanishq|tanishq.co.in;FirstCry|firstcry.com;Snapdeal|snapdeal.com;Purplle|purplle.com;Mamaearth|mamaearth.in;boAt|boat-lifestyle.com;Apple|apple.com|apple store;Samsung|samsung.com;Pepperfry|pepperfry.com;Miniso|miniso.com;Crossword|crossword.in",
  fun: "BookMyShow|bookmyshow.com|book my show,bms;District|district.in;PVR INOX|pvrcinemas.com|pvr,inox,pvr cinemas;Cinepolis|cinepolisindia.com;Netflix|netflix.com;Amazon Prime|primevideo.com|prime video,prime;JioHotstar|hotstar.com|hotstar,disney hotstar;Spotify|spotify.com;YouTube Premium|youtube.com|youtube;Apple Music|music.apple.com;SonyLIV|sonyliv.com|sony liv;ZEE5|zee5.com;Sun NXT|sunnxt.com;Aha|aha.video;Audible|audible.in;Kindle|amazon.in;Steam|steampowered.com;PlayStation|playstation.com;Wonderla|wonderla.com;Dream11|dream11.com",
  travel: "IRCTC|irctc.co.in|indian railways;MakeMyTrip|makemytrip.com|mmt;Goibibo|goibibo.com;Cleartrip|cleartrip.com;ixigo|ixigo.com;Yatra|yatra.com;EaseMyTrip|easemytrip.com;redBus|redbus.in;AbhiBus|abhibus.com;IndiGo|goindigo.in;Air India|airindia.com;Akasa Air|akasaair.com;SpiceJet|spicejet.com;OYO|oyorooms.com;Airbnb|airbnb.co.in;Booking.com|booking.com;Agoda|agoda.com;Treebo|treebo.com;Zostel|zostel.com;KSRTC|ksrtc.in;TNSTC|tnstc.in|setc",
  bills: "Airtel|airtel.in;Jio|jio.com;Vi|myvi.in|vodafone idea,vodafone;BSNL|bsnl.co.in;ACT Fibernet|actcorp.in|act;Hathway|hathway.com;Tata Play|tataplay.com|tata sky;BESCOM|bescom.karnataka.gov.in;TANGEDCO|tnpdcl.org|tneb,tnpdcl;Tata Power|tatapower.com;Adani Electricity|adanielectricity.com;BWSSB|bwssb.karnataka.gov.in;Indane Gas|indane.co.in|indane;HP Gas|myhpgas.in;Bharat Gas|ebharatgas.com;LIC|licindia.in;Policybazaar|policybazaar.com;Acko|acko.com;CRED|cred.club;Google One|one.google.com;iCloud|icloud.com|icloud+;ChatGPT|openai.com|openai;Claude|claude.ai|anthropic;Figma|figma.com;Adobe|adobe.com;Canva|canva.com;Framer|framer.com;Notion|notion.so;GitHub|github.com",
  health: "Apollo Pharmacy|apollopharmacy.in|apollo;PharmEasy|pharmeasy.in;Tata 1mg|1mg.com|1mg;Netmeds|netmeds.com;MedPlus|medplusmart.com|med plus;Practo|practo.com;Apollo Hospitals|apollohospitals.com;Manipal Hospitals|manipalhospitals.com;Fortis|fortishealthcare.com;Dr Lal PathLabs|lalpathlabs.com|lal path labs;Thyrocare|thyrocare.com;Cult.fit|cult.fit|cultfit,cure.fit,cult;HealthifyMe|healthifyme.com;MuscleBlaze|muscleblaze.com",
  home: "Urban Company|urbancompany.com|urbanclap;NoBroker|nobroker.in;NoBrokerHood|nobrokerhood.com;MyGate|mygate.com;Housing.com|housing.com;Stanza Living|stanzaliving.com;Zolo|zolostays.com|zolostays;Asian Paints|asianpaints.com;Pronto|withpronto.com;Snabbit|snabbit.com",
};

export const plain = (s) => String(s).toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, " ").trim();
export const BRANDS = Object.entries(LIST).flatMap(([kind, l]) => l.split(";").map((b) => {
  const [name, site, more] = b.split("|");
  return { name, site, kind, keys: [name, ...(more ? more.split(",") : [])].map(plain) };
}));
const EXACT = new Map(BRANDS.flatMap((b) => b.keys.map((k) => [k, b])));
const LONG = [...EXACT].filter(([k]) => k.length > 3).sort((a, b) => b[0].length - a[0].length);

/** "SWIGGY order 482" is Swiggy; "Swiggy Instamart" is Instamart, not Swiggy */
export const brandOf = (name) => {
  const n = plain(name);
  if (!n) return null;
  if (EXACT.has(n)) return EXACT.get(n);
  return LONG.find(([k]) => ` ${n} `.includes(` ${k} `) && !COMMON.has(k))?.[1] ?? null;
};
// Brand names that are also everyday words, so they only count on their own
const COMMON = new Set(["more", "shell", "prime", "lifestyle", "district", "crossword", "apple", "steam", "yatra", "notion", "claude", "apollo", "cult"]);

// Everyday words for places without a brand
const WORDS = {
  groceries: "grocery groceries kirana supermarket super market provision provisions vegetable vegetables veggies fruit fruits milk dairy chicken mutton fish meat egg eggs mart maligai",
  health: "medical medicals pharmacy medicine medicines chemist hospital clinic doctor dental dentist lab gym fitness salon haircut barber spa physio",
  transport: "petrol fuel diesel auto cab taxi bus metro parking toll bike service mechanic puncture share auto",
  travel: "flight train hotel room resort trip hostel visa homestay",
  fun: "movie cinema cinemas theatre concert game games bowling turf party",
  bills: "recharge electricity broadband wifi internet insurance emi bill postpaid prepaid dth water tax fees",
  home: "rent maid cook house cleaning plumber electrician furniture hardware pg deposit maintenance laundry",
  shopping: "clothes dress shirt shoes textile textiles silks jewellers jewellery mobile electronics stationery books gift gifts store stores mall",
  food: "food lunch dinner breakfast snacks snack tea coffee cafe restaurant mess tiffin biryani bakery bakers sweets juice pizza burger dosa idli meals canteen hotel dhaba ice cream momos shawarma parotta water bottle",
};
const WORD = new Map();
// Food last, so "hotel" means a place to eat, as it usually does here
for (const [kind, l] of Object.entries(WORDS)) for (const w of l.split(" ")) WORD.set(w, kind);
WORD.set("water", "bills"); WORD.set("bottle", "food"); WORD.set("room", "travel");

/** What kind of spending a name is, or null when there is no good clue */
export const kindOf = (name) => {
  const b = brandOf(name);
  if (b) return b.kind;
  const w = plain(name).split(" ");
  // The last telling word decides: "Water bottle" is food, "Milk shop" groceries
  for (const x of w.toReversed()) if (WORD.has(x)) return WORD.get(x);
  return null;
};
/** Brands for a search, best matches first */
export const findBrands = (q) => {
  const n = plain(q), s = n.replace(/ /g, "");
  if (!n) return [];
  const rank = (b) => Math.min(...b.keys.map((k) => (k === n ? 0 : k.startsWith(n) || k.replace(/ /g, "").startsWith(s) ? 1 : k.split(" ").some((w) => w.startsWith(n)) ? 2 : s.length > 2 && k.replace(/ /g, "").includes(s) ? 3 : 9)));
  return BRANDS.map((b) => [rank(b), b]).filter(([r]) => r < 9).sort((a, b) => a[0] - b[0]).map(([, b]) => b);
};
