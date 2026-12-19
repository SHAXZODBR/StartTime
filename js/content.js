/* Star Time — written content: journal, FAQ, policies. Plain data, edit freely. */
(function () {
  'use strict';
  var ST = (window.ST = window.ST || {});
  var C = ST.config;
  ST.buildContent = function () {

  ST.articles = [
    { id: 'automatic-or-quartz', title: 'Automatic or quartz: which should you buy?', minutes: 4, cover: { product: 'meridian-39-enamel', view: '110 222 180 120' },
      summary: 'One runs on a spring and your wrist, the other on a battery and a crystal. Here is how to choose.',
      body: [
        ['p', 'Every watch needs two things: a source of energy and something that divides time into equal beats. The difference between automatic and quartz is how each one does those two jobs.'],
        ['h', 'How an automatic works'],
        ['p', 'A coiled spring stores the energy. A weighted rotor swings as you move and keeps the spring wound, so the watch runs for as long as you wear it. A balance wheel swings back and forth eight times a second and releases the energy one tooth at a time. That is why the seconds hand glides.'],
        ['p', 'Take it off for a weekend and a modern automatic will still be running on Monday. Leave it for longer and it stops. Give it a few turns of the crown, set the time and carry on.'],
        ['h', 'How quartz works'],
        ['p', 'A battery sends current through a sliver of quartz, which vibrates 32,768 times a second. A chip counts the vibrations and moves the seconds hand once per second. Quartz is far more accurate than any mechanical watch, and it is thinner and lighter.'],
        ['h', 'Which one suits you'],
        ['l', ['Choose automatic if you like the idea of a machine on your wrist and will wear it most days.', 'Choose quartz if you want to pick it up after a month and find it correct, or you want the slimmest case.', 'Budget for a service every five to seven years on an automatic. A quartz watch needs a battery about every five years.']],
        ['p', 'Neither is the better watch. Accuracy favours quartz. Longevity and repairability favour mechanical. Most people who own two watches end up with one of each.']
      ] },
    { id: 'water-resistance', title: 'What 30, 100 and 300 metres really mean', minutes: 3, cover: { product: 'perseid-41-deep', view: '78 196 180 120' },
      summary: 'The depth on the dial is a pressure rating from a laboratory test. It is not a diving depth.',
      body: [
        ['p', 'Water resistance is tested with still water and steady pressure. Swimming adds movement, and movement adds pressure. So read the number as a class of use, not a depth.'],
        ['t', [['Rating', 'Safe for'], ['30 m (3 bar)', 'Rain and hand washing. Take it off to swim.'], ['50 m (5 bar)', 'Showering and a short swim.'], ['100 m (10 bar)', 'Swimming and snorkelling.'], ['200 to 300 m', 'Scuba diving, with a screw-down crown.']]],
        ['h', 'Three habits that keep water out'],
        ['l', ['Push or screw the crown fully in before the watch goes near water.', 'Never press chronograph buttons under water unless the manual says you can.', 'Rinse in fresh water after the sea. Salt dries into the bezel and the bracelet.']],
        ['p', 'Seals age. Have the resistance pressure-tested every two years if you swim with your watch, and at every battery change or service.']
      ] },
    { id: 'find-your-size', title: 'How to pick a case size from your wrist', minutes: 3, cover: { product: 'lyra-34-blush', view: '100 232 200 133' },
      summary: 'Diameter gets the attention, but the distance between the lug tips decides how a watch wears.',
      body: [
        ['p', 'Wrap a strip of paper around your wrist just below the bone, mark where it meets and measure it flat. That number, in centimetres, is all you need.'],
        ['t', [['Wrist', 'Case sizes that usually suit'], ['Under 15 cm', '32 to 36 mm'], ['15 to 17 cm', '36 to 40 mm'], ['17 to 19 cm', '39 to 42 mm'], ['Over 19 cm', '41 mm and up']]],
        ['h', 'Lug to lug matters more'],
        ['p', 'Lug to lug is the full length of the case from tip to tip. If it is longer than the flat top of your wrist, the lugs hang over the edge and the strap gaps. As a rule, keep it under about four fifths of your wrist width.'],
        ['p', 'Every watch page here has a wrist fit tool. Move the slider to your measurement and it shows how that watch sits.'],
        ['h', 'Thickness and dial colour'],
        ['p', 'A thin watch wears smaller than its diameter. A white dial with a thin bezel wears larger than a dark dial with a wide one. When you are between two sizes, those two things settle it.']
      ] },
    { id: 'care', title: 'Looking after a watch for twenty years', minutes: 4, cover: { product: 'vesper-41-reverse', view: '95 228 210 140' },
      summary: 'Magnets, shocks, water and time are the four things that hurt a watch. All four are manageable.',
      body: [
        ['h', 'Day to day'],
        ['l', ['Wipe the case and bracelet with a soft dry cloth. Soap and a soft brush are fine on watches rated 100 m or more.', 'Keep leather away from water and sunscreen. Let it dry flat if it gets wet.', 'Avoid changing the date between nine at night and three in the morning on a mechanical watch. The date wheels are engaged then.']],
        ['h', 'Magnets'],
        ['p', 'Phone cases, laptop lids and bag clasps contain strong magnets. A magnetised watch suddenly gains minutes a day. It is not damaged. We demagnetise any watch bought here for free, and it takes two minutes.'],
        ['h', 'Service'],
        ['p', 'Oils dry and seals harden. A mechanical watch needs a full service every five to seven years: the movement is taken apart, cleaned, oiled, reassembled, regulated and pressure-tested. If it starts losing more than fifteen seconds a day, or the power reserve drops, bring it in sooner.'],
        ['h', 'Storage'],
        ['p', 'Keep it somewhere dry, away from speakers and chargers, dial up. If you rotate several automatics you do not need a winder. Letting a watch stop does it no harm.']
      ] }
  ];
  ST.articleById = function (id) { return ST.articles.filter(function (a) { return a.id === id; })[0]; };

  ST.faq = [
    { group: 'Orders and payment', items: [
      ['How do I pay?', 'Choose Payme, Click or payment on delivery at checkout. Payme and Click open their own secure page, where you pay with Uzcard, Humo, Visa or Mastercard. We never see or store your card number.'],
      ['Can I change or cancel an order?', 'Yes, until it ships. Write to ' + C.contact.email + ' with your order number and we will change it or refund it in full.'],
      ['Do you offer gift wrapping?', 'Every watch ships in its presentation box. Tick the gift option in your bag and we add a ribbon and leave the invoice out of the parcel.']
    ] },
    { group: 'Shipping', items: [
      ['How long does delivery take?', 'A courier delivers in Tashkent on the next working day. Delivery to the regions takes ' + C.shipping[1].days.join(' to ') + ' working days. Every parcel is insured for its full value and needs a signature.'],
      ['How much is shipping?', 'Delivery is free on orders over the amount shown in your bag. Below that, the price is shown at checkout before you pay.'],
      ['Can I collect my order?', 'Yes. Choose collection at checkout and we will write when it is ready, usually the next working day. Bring the order number and photo ID.']
    ] },
    { group: 'Returns and warranty', items: [
      ['What is the return policy?', 'You have ' + C.returnsDays + ' days from delivery to return a watch that is unworn, with its protective films, box and papers. Engraved watches cannot be returned unless faulty.'],
      ['What does the warranty cover?', 'Manufacturing faults in the movement, case and dial for ' + C.warrantyYears + ' years. It does not cover straps, crystals, batteries, wear, accidents or water damage on watches used beyond their rating.'],
      ['My watch is running fast or slow. What should I do?', 'First check it against the accuracy range on its product page. If it is outside the range, or it changed suddenly, it has probably been magnetised. Bring or send it in and we will sort it out.']
    ] },
    { group: 'Watches and sizing', items: [
      ['How do I know which size fits?', 'Measure your wrist and use the wrist fit tool on any watch page. The size guide in the journal explains what to look for.'],
      ['Can I change the strap later?', 'Yes. Every watch uses standard spring bars, and the lug width is listed in its specifications. Straps bought with the watch are fitted before it ships.'],
      ['Can you engrave a watch?', 'We engrave up to two lines of sixteen characters on the case back. Add it on the watch page and preview it before you order. Engraving adds two working days.']
    ] }
  ];

  var demoNote = C.demo ? '<p class="note">Template text. Have it reviewed against the law in your country before you launch.</p>' : '';
  ST.legal = {
    privacy: { title: 'Privacy policy', html: demoNote +
      '<h2>What we collect</h2><p>When you order, we collect your name, email address, phone number, delivery address and the contents of your order. When you write to us or book an appointment, we keep the message and your contact details. We do not receive or store card numbers. Card payments are handled by our payment provider.</p>' +
      '<h2>Why we collect it</h2><p>We use this information to deliver your order, to honour the warranty, to answer you and to meet tax and accounting rules. We send marketing email only if you subscribe, and every email has an unsubscribe link.</p>' +
      '<h2>What is stored in your browser</h2><p>Your bag, wish list, comparison list, recently viewed watches and display preferences are saved in your browser’s local storage so they are still there when you come back. Clearing your browser data removes them. We count visits to our pages without cookies and without keeping who you are. Any other analytics stay off unless you accept them in the cookie notice.</p>' +
      '<h2>Who we share it with</h2><p>Only the companies that help us serve you: the courier, the payment provider and our email service. They may use your information only to do that job. We never sell personal data.</p>' +
      '<h2>How long we keep it</h2><p>Order records are kept for as long as the warranty and the law require. You can ask for a copy of your data, a correction or deletion at any time by writing to ' + C.contact.email + '.</p>' },
    terms: { title: 'Terms of sale', html: demoNote +
      '<h2>Orders</h2><p>An order is accepted when we send the shipping confirmation. If a watch is out of stock or a price is clearly wrong, we will tell you and refund anything you have paid.</p>' +
      '<h2>Prices and payment</h2><p>Prices are shown in ' + C.currency + ' and include applicable taxes unless stated at checkout. Import duties for deliveries abroad are shown before you pay where we can calculate them.</p>' +
      '<h2>Delivery</h2><p>Delivery times are estimates. Risk passes to you when the parcel is signed for. Check the seal before signing and refuse a parcel that has been opened.</p>' +
      '<h2>Returns</h2><p>You may return an unworn watch within ' + C.returnsDays + ' days of delivery for a full refund to the original payment method. Personalised items are excluded unless faulty. Your statutory rights are not affected.</p>' +
      '<h2>Warranty</h2><p>Each watch carries a ' + C.warrantyYears + '-year warranty against manufacturing faults, as described on the warranty page. Opening the case outside our workshop ends the warranty.</p>' +
      '<h2>Contact</h2><p>' + C.contact.address.join(', ') + '. ' + C.contact.email + ', ' + C.contact.phone + '.</p>' }
  };
  };
  ST.buildContent();
})();
