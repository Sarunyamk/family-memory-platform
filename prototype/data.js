/* Our Roots prototype — mock data only (ข้อมูลสมมติทั้งหมด ไม่มีข้อมูลจริง) */
(function () {
  const TODAY = { year: 2569, month: 12, day: 17 };

  /* Member: nickname บังคับ, alias ไม่บังคับ, ปี พ.ศ. เท่านั้น, lifeStatus 3 ค่า */
  const members = [
    /* ---------- รุ่นที่ 1 ---------- */
    {
      id: 'm1', nickname: 'ทวดดี', alias: 'พ่อใหญ่บ้านสวน', generation: 1, x: 560, y: 30,
      birthYear: 2458, deathYear: 2536, lifeStatus: 'deceased',
      occupation: 'ช่างไม้และเกษตรกร', hobbies: ['ปลูกต้นไม้', 'จักสาน'],
      quote: 'ต้นไม้ที่ดี ต้องเริ่มจากดินที่ดี',
      likes: 'ต้นไม้ผลและเสียงฝนตกตอนกลางคืน',
      bio: 'เกิดที่บ้านสวนริมคลองบางกะเจ้า ใช้ชีวิตส่วนใหญ่กับงานไม้และสวนผลไม้\n\nเป็นคนเงียบแต่ขยัน ลูกหลานจำได้เสมอว่าท่านชอบนั่งไสกบอยู่ใต้ถุนบ้านหลังเก่า',
      portrait: { skin: '#d9a273', skinShade: '#bd8458', hair: '#9a9894', hairShade: '#7c7a76', style: 'short', outfit: '#5c5248', outfitShade: '#443c34', bg: '#dcc7a2', bgDark: '#c2a67e', mustache: true }
    },
    {
      id: 'm2', nickname: 'ทวดใจ', alias: 'แม่ครัวขนมไทย', generation: 1, x: 712, y: 30,
      birthYear: 2462, deathYear: 2548, lifeStatus: 'deceased',
      occupation: 'แม่บ้านและเจ้าของสูตรขนมไทย', hobbies: ['ทำขนมไทย', 'เย็บผ้า'],
      quote: 'ครัวร้อน คือหัวใจของบ้าน',
      bio: 'เป็นผู้สืบทอดสูตรขนมชั้นและขนมเปียกปูนจากยายมา ท่านเชื่อว่าขนมทุกจานต้องมีคนกินพร้อมหน้า\n\nลูกหลานยังทำสูตรของท่านทุกเทศกาล',
      portrait: { skin: '#e8b98f', skinShade: '#cc9870', hair: '#a09e9a', hairShade: '#82807c', style: 'bun', outfit: '#7a3f38', outfitShade: '#5d2c27', bg: '#e3cfae', bgDark: '#c9ae86' }
    },
    /* ---------- รุ่นที่ 2 ---------- */
    {
      id: 'm3', nickname: 'ลุงสมบัติ', alias: 'ลุงกล้วยไม้', generation: 2, x: 150, y: 380,
      birthYear: 2484, deathYear: null, lifeStatus: 'living',
      occupation: 'ข้าราชการบำนาญ',
      hobbies: ['ปลูกกล้วยไม้', 'ตีปิงปอง'], quote: 'ช้าแต่ชัวร์',
      bio: 'พี่ชายคนโตของบ้าน ชอบเลี้ยงกล้วยไม้บนระเบียงหลังบ้าน',
      portrait: { skin: '#d9a273', skinShade: '#bd8458', hair: '#8f8d89', hairShade: '#72706c', style: 'side', outfit: '#4b5d6b', outfitShade: '#36444f', bg: '#d6c4a4', bgDark: '#bba585', glasses: true }
    },
    {
      id: 'm4', nickname: 'ป้าศรี', alias: 'ป้าศิลปะผ้าฝ้าย', generation: 2, x: 302, y: 380,
      birthYear: 2490, deathYear: null, lifeStatus: 'living',
      occupation: 'ครูประถมศึกษา (เกษียณ)',
      hobbies: ['เย็บปักถักร้อย', 'อ่านนิทานให้หลานฟัง'], quote: 'เย็บผ้าทีละเข็ม ดูแลคนทีละวัน',
      bio: 'ภรรยาของลุงสมบัติ ชอบทำตุ๊กตาผ้าถวายวัดและเล่านิทานให้หลาน ๆ ฟัง', likes: 'ผ้าฝ้ายสีธรรมชาติ',
      portrait: { skin: '#eec49f', skinShade: '#d3a27c', hair: '#5a4034', hairShade: '#3c2a21', style: 'bun', outfit: '#3f6a63', outfitShade: '#2c4c47', bg: '#e0cfb0', bgDark: '#c4ad88' }
    },
    {
      id: 'm5', nickname: 'พ่อวิชัย', alias: 'ช่างภาพฟิล์ม', generation: 2, x: 560, y: 380,
      birthYear: 2492, deathYear: null, lifeStatus: 'living',
      occupation: 'ครูช่างอุตสาหกรรม (เกษียณ)',
      hobbies: ['ถ่ายภาพฟิล์ม', 'ซ่อมเครื่องมือช่าง'], quote: 'ภาพถ่ายหนึ่งใบ เล่าได้เป็นพันคำ',
      likes: 'แสงเช้าวันหยุด เสียงชัตเตอร์ และกาแฟดำ',
      bio: 'ลูกชายคนกลางของทวดดีและทวดใจ ครูช่างที่รักการถ่ายภาพฟิล์มมาตั้งแต่หนุ่ม\n\nทุกวันหยุดท่านจะสะพายกล้องเดินรอบบ้านและบันทึกเรื่องราวของคนในครอบครัวไว้ในสมุดภาพ',
      portrait: { skin: '#d9a273', skinShade: '#bd8458', hair: '#4a3b30', hairShade: '#31261f', style: 'side', outfit: '#355748', outfitShade: '#263f33', bg: '#d9c6a2', bgDark: '#bda27c', glasses: true }
    },
    {
      id: 'm6', nickname: 'แม่พริ้ง', alias: 'แม่ครัวสวนครัว', generation: 2, x: 712, y: 380,
      birthYear: 2496, deathYear: null, lifeStatus: 'living',
      occupation: 'พยาบาล (เกษียณ)',
      hobbies: ['ทำสวนครัว', 'ทำขนมไทย'], quote: 'บ้านคือที่ที่ทุกคนกลับมาแล้วหายเหนื่อย',
      bio: 'ภรรยาของพ่อวิชัย เป็นคนดูแลสวนครัวหลังบ้าน ผักสวนครัวทุกชนิดในบ้านนี้มาจากมือแม่พริ้งทั้งนั้น',
      portrait: { skin: '#e8b98f', skinShade: '#cc9870', hair: '#2f2723', hairShade: '#1c1613', style: 'bun', outfit: '#a17c42', outfitShade: '#7d5e30', bg: '#e6d5b6', bgDark: '#c9b38f' }
    },
    {
      id: 'm7', nickname: 'น้าสุนีย์', alias: 'เจ้าของร้านผ้าทอ', generation: 2, x: 960, y: 380,
      birthYear: 2498, deathYear: null, lifeStatus: 'living',
      occupation: 'เจ้าของร้านผ้าทอมือ',
      hobbies: ['ทอผ้า', 'ร้องเพลงลูกทุ่ง'], quote: 'ลายผ้าทุกเส้นมีเรื่องเล่าของคนทอ',
      bio: 'ลูกสาวคนเล็กของบ้าน เปิดร้านผ้าทอมือเล็ก ๆ ในตลาดชุมชน',
      portrait: { skin: '#eec49f', skinShade: '#d3a27c', hair: '#2b2520', hairShade: '#191411', style: 'long', outfit: '#6b4a63', outfitShade: '#4f3549', bg: '#dec9a8', bgDark: '#c1a681' }
    },
    {
      id: 'm8', nickname: 'ลุงเสริฐ', alias: 'ลุงตกปลาวันหยุด', generation: 2, x: 1112, y: 380,
      birthYear: 2494, deathYear: null, lifeStatus: 'living',
      occupation: 'ช่างซ่อมรถยนต์',
      hobbies: ['ตกปลา', 'ดูฟุตบอล'], quote: 'รอให้สายนิ่ง แล้วปลาจะมากินเอง',
      bio: 'สามีของน้าสุนีย์ เป็นช่างซ่อมรถประจำอู่เล็ก ๆ ใกล้บ้าน',
      portrait: { skin: '#cf9668', skinShade: '#b17b51', hair: '#6a625a', hairShade: '#4c453f', style: 'short', outfit: '#5a6650', outfitShade: '#414b3a', bg: '#d5c3a5', bgDark: '#b9a384' }
    },
    /* ---------- รุ่นที่ 3 ---------- */
    {
      id: 'm9', nickname: 'พี่ต้น', alias: 'ช่างภาพรุ่นสอง', generation: 3, x: 552, y: 740,
      birthYear: 2518, deathYear: null, lifeStatus: 'living',
      occupation: 'วิศวกรโรงงานและช่างภาพอิสระ',
      hobbies: ['ถ่ายภาพฟิล์ม', 'ปั่นจักรยาน', 'กางเต็นท์'], quote: 'แสงเช้าวันเสาร์ คือของขวัญจากฟ้า',
      likes: 'ฟิล์มขาวดำ กล้อง Rangefinder และเสียงฝนบนเต็นท์',
      bio: 'ลูกชายคนโตของพ่อวิชัยและแม่พริ้ง เริ่มถ่ายภาพตามพ่อตั้งแต่อายุ 12 ปี\n\nปัจจุบันทำงานวิศวกรโรงงาน และออกไปถ่ายภาพสารคดีชุมชนในวันหยุด',
      portrait: { skin: '#d9a273', skinShade: '#bd8458', hair: '#2b2520', hairShade: '#171210', style: 'short', outfit: '#7a3f38', outfitShade: '#5c2c27', bg: '#dcc9a8', bgDark: '#bea57f' }
    },
    {
      id: 'm14', nickname: 'เมย์', alias: 'เภสัชกรสายชงชา', generation: 3, x: 400, y: 740,
      birthYear: 2521, deathYear: null, lifeStatus: 'living',
      occupation: 'เภสัชกร',
      hobbies: ['ปลูกไม้ใบ', 'ทำเบเกอรี่'], quote: 'ทุกสูตรต้องชั่งให้พอดี เหมือนความรัก',
      bio: 'ภรรยาของพี่ต้น เป็นเภสัชกรที่บ้านเต็มไปด้วยต้นไม้ใบเขียว',
      portrait: { skin: '#eec49f', skinShade: '#d3a27c', hair: '#5a4034', hairShade: '#3c2a21', style: 'long', outfit: '#3f6a63', outfitShade: '#2c4c47', bg: '#e3d2b4', bgDark: '#c7af8a' }
    },
    {
      id: 'm10', nickname: 'น้องพิม', alias: 'คนเล่าเรื่อง', generation: 3, x: 710, y: 740,
      birthYear: 2522, deathYear: null, lifeStatus: 'living',
      occupation: 'นักออกแบบกราฟิก',
      hobbies: ['ทำอาหาร', 'วาดรูปสีน้ำ', 'เก็บสมุดภาพ'], quote: 'ความทรงจำก็เหมือนสวน ต้องรดน้ำทุกวัน',
      likes: 'กระดาษถนอมสายตา ปากกาหมึกซึม และขนมชั้นของคุณย่า',
      bio: 'ลูกสาวคนกลางของพ่อวิชัยและแม่พริ้ง เป็นคนรวบรวมภาพถ่ายของครอบครัวและดูแลบอร์ดความทรงจำของบ้าน\n\nความฝันคือการทำหนังสือภาพเกี่ยวกับครอบครัวบุญรักษาให้สำเร็จสักเล่ม',
      portrait: { skin: '#eec49f', skinShade: '#d3a27c', hair: '#4a3428', hairShade: '#30211a', style: 'long', outfit: '#a17c42', outfitShade: '#7d5e30', bg: '#e8d6b4', bgDark: '#ccb48e' }
    },
    {
      id: 'm11', nickname: 'กิต', alias: 'นักเขียนโค้ด', generation: 3, x: 868, y: 740,
      birthYear: 2525, deathYear: null, lifeStatus: 'living',
      occupation: 'นักพัฒนาซอฟต์แวร์',
      hobbies: ['ปั่นจักรยาน', 'เล่นบอร์ดเกม'], quote: 'โค้ดที่ดี อ่านง่ายเหมือนเรื่องเล่าที่ดี',
      bio: 'ลูกชายคนเล็กของบ้าน ชอบเล่นบอร์ดเกมกับหลาน ๆ ในวันหยุด',
      portrait: { skin: '#d9a273', skinShade: '#bd8458', hair: '#2b2520', hairShade: '#171210', style: 'short', outfit: '#4b5d6b', outfitShade: '#36444f', bg: '#d8c7a9', bgDark: '#bca585', glasses: true }
    },
    {
      id: 'm12', nickname: 'พี่อุ้ม', alias: 'ครูภาษา', generation: 3, x: 226, y: 740,
      birthYear: 2516, deathYear: null, lifeStatus: 'living',
      occupation: 'ครูภาษาอังกฤษ',
      hobbies: ['อ่านหนังสือ', 'ปลูกแคคตัส'], quote: 'ภาษาคือหน้าต่างของโลก',
      bio: 'ลูกสาวคนเดียวของลุงสมบัติและป้าศรี เป็นเจ้าของครอบครัวในระบบและเป็นคนชวนทุกคนมาทำต้นไม้ครอบครัว',
      portrait: { skin: '#e8b98f', skinShade: '#cc9870', hair: '#2b2520', hairShade: '#191411', style: 'long', outfit: '#6b4a63', outfitShade: '#4f3549', bg: '#ddcbaa', bgDark: '#c1aa84' }
    },
    {
      id: 'm13', nickname: 'เจ', alias: 'เชฟเจ', generation: 3, x: 1036, y: 740,
      birthYear: 2524, deathYear: null, lifeStatus: 'living',
      occupation: 'พ่อครัวร้านอาหารไทย',
      hobbies: ['ทำอาหาร', 'เดินตลาดเช้า'], quote: 'จานเดียวก็ทำให้คนคิดถึงบ้านได้',
      bio: 'ลูกชายของน้าสุนีย์และลุงเสริฐ ทำอาหารไทยร้านเล็ก ๆ ของตัวเอง',
      portrait: { skin: '#cf9668', skinShade: '#b17b51', hair: '#2b2520', hairShade: '#171210', style: 'short', outfit: '#c9b48c', outfitShade: '#a08a63', bg: '#dcc9a6', bgDark: '#bfa67f' }
    },
    /* ---------- รุ่นที่ 4 ---------- */
    {
      id: 'm15', nickname: 'น้องน้ำ', alias: 'นักวาดตัวน้อย', generation: 4, x: 476, y: 1110,
      birthYear: 2554, deathYear: null, lifeStatus: 'living',
      occupation: 'นักเรียนชั้นมัธยมศึกษาปีที่ 3',
      hobbies: ['วาดการ์ตูน', 'ว่ายน้ำ', 'ตามพ่อไปถ่ายรูป'], quote: 'หนูอยากเป็นช่างภาพเหมือนพ่อ',
      bio: 'ลูกสาวของพี่ต้นและเมย์ ชอบเดินตามพ่อพร้อมกล้องตัวเล็ก ๆ ของตัวเอง',
      portrait: { skin: '#eec49f', skinShade: '#d3a27c', hair: '#2b2520', hairShade: '#191411', style: 'pigtails', outfit: '#c96f5f', outfitShade: '#a25244', bg: '#ead9bb', bgDark: '#cdb792', child: true }
    },
    {
      id: 'm16', nickname: 'ภูมิ', alias: 'ภูมินักกีตาร์', generation: 4, x: 226, y: 1110,
      birthYear: 2547, deathYear: null, lifeStatus: 'living',
      occupation: 'นักเรียนชั้นมัธยมศึกษาปีที่ 6',
      hobbies: ['เล่นกีตาร์', 'บาสเกตบอล'], quote: 'โตขึ้นผมจะสร้างบ้านให้แม่',
      bio: 'ลูกชายของพี่อุ้ม ชอบเล่นกีตาร์และฝันอยากเป็นสถาปนิก',
      portrait: { skin: '#e2b288', skinShade: '#c39167', hair: '#2b2520', hairShade: '#171210', style: 'short', outfit: '#3f6a63', outfitShade: '#2c4c47', bg: '#e2d1b3', bgDark: '#c6ae8a', child: true }
    }
  ];

  /* parent edges เป็น directed graph; partner เป็น canonical unordered pair */
  const relationships = [];
  let rc = 0;
  const addPartner = (a, b, status, startYear) => relationships.push({
    id: 'r' + (++rc), type: 'partner', from: a, to: b, status: status || 'married', startYear: startYear || null, endYear: null
  });
  const addParent = (p, c, subtype) => relationships.push({
    id: 'r' + (++rc), type: 'parent', from: p, to: c, subtype: subtype || 'biological', roleLabel: ''
  });
  addPartner('m1', 'm2', 'married', 2482);
  addPartner('m3', 'm4', 'married', 2514);
  addPartner('m5', 'm6', 'married', 2516);
  addPartner('m7', 'm8', 'married', 2522);
  addPartner('m9', 'm14', 'married', 2551);
  [['m1', 'm3'], ['m2', 'm3'], ['m1', 'm5'], ['m2', 'm5'], ['m1', 'm7'], ['m2', 'm7'],
   ['m3', 'm12'], ['m4', 'm12'], ['m5', 'm9'], ['m6', 'm9'], ['m5', 'm10'], ['m6', 'm10'],
   ['m5', 'm11'], ['m6', 'm11'], ['m7', 'm13'], ['m8', 'm13'], ['m9', 'm15'], ['m14', 'm15'],
   ['m12', 'm16']].forEach(([p, c]) => addParent(p, c));

  /* Family Group: กลุ่มแบนใน Family เดียว ไม่ใช่พื้นที่ทำงานแยก */
  const groups = [
    {
      id: 'g1', name: 'สาขาบ้านสวน', description: 'ครอบครัวของพ่อวิชัยและแม่พริ้ง',
      ownerMemberId: 'm10', memberIds: ['m5', 'm6', 'm9', 'm14', 'm10', 'm11', 'm15'],
      createdBy: 'm12'
    },
    {
      id: 'g2', name: 'สาขาบางกะเจ้า', description: 'ครอบครัวของลุงสมบัติและป้าศรี',
      ownerMemberId: 'm12', memberIds: ['m3', 'm4', 'm12', 'm16'],
      createdBy: 'm12'
    },
    {
      id: 'g3', name: 'สาขาตลาดน้ำ', description: 'ครอบครัวของน้าสุนีย์และลุงเสริฐ',
      ownerMemberId: 'm13', memberIds: ['m7', 'm8', 'm13'],
      createdBy: 'm12'
    }
  ];

  /* visibility: family = ทั้งตระกูล, groups = เฉพาะกลุ่ม, private = เฉพาะผู้ที่เลือก */
  const boards = [
    {
      id: 'b1', title: 'วันเกิดคุณย่า 80 ปี', visibility: 'family', ownerId: 'm10',
      description: 'คอลลาจภาพและข้อความจากงานวันเกิดคุณย่าเมื่อปี 2562', version: 3,
      updatedAt: { year: 2569, month: 11, day: 20 }, cover: { palette: 'dusk', motif: 'house' },
      memberIds: ['m2', 'm6', 'm10', 'm15'],
      objects: [
        { id: 'o1', type: 'photo', x: 60, y: 50, w: 240, h: 180, rotation: -3, zIndex: 1, locked: false, payload: { mediaId: 'md1', palette: 'dusk', motif: 'house', caption: 'บ้านไม้หลังเก่า ปี 2535' } },
        { id: 'o2', type: 'sticky', x: 600, y: 46, w: 180, h: 150, rotation: 4, zIndex: 2, locked: false, payload: { color: '#f4dd7c', text: 'คุณย่าสอนทำขนมชั้น\nตอนพิมอายุ 12 ปี' } },
        { id: 'o3', createdBy: 'm9', type: 'photo', x: 340, y: 74, w: 210, h: 160, rotation: 2, zIndex: 3, locked: false, payload: { mediaId: 'md2', palette: 'green', motif: 'garden', caption: 'สวนหลังบ้านของคุณย่า' } },
        { id: 'o4', type: 'member', x: 70, y: 300, w: 150, h: 196, rotation: -2, zIndex: 4, locked: false, payload: { caption: 'เจ้าของวันเกิด' }, memberId: 'm2' },
        { id: 'o5', createdBy: 'm5', type: 'sticky', x: 300, y: 330, w: 190, h: 140, rotation: -2, zIndex: 5, locked: false, payload: { color: '#f2c3b3', text: 'อย่าลืมถามสูตรน้ำตาลมะพร้าว\nจากป้าศรี!' } },
        { id: 'o6', type: 'shape', x: 610, y: 240, w: 150, h: 32, rotation: -8, zIndex: 6, locked: false, payload: { shape: 'tape', color: '#c9a45c' } },
        { id: 'o7', type: 'photo', x: 590, y: 320, w: 220, h: 155, rotation: -2, zIndex: 7, locked: false, payload: { mediaId: 'md3', palette: 'kitchen', motif: 'kitchen', caption: 'ครัววันตรุษจีน' } },
        { id: 'o8', createdBy: 'm6', type: 'text', x: 70, y: 540, w: 340, h: 54, rotation: 0, zIndex: 8, locked: false, payload: { text: '12 สิงหาคม 2562 · ลูกหลานครบสามรุ่น' } },
        { id: 'o9', type: 'shape', x: 800, y: 70, w: 110, h: 110, rotation: 0, zIndex: 2, locked: true, payload: { shape: 'circle', color: '#e6c88e' } }
      ]
    },
    {
      id: 'b2', title: 'ครัวบ้านบุญรักษา', visibility: 'private', ownerId: 'm10',
      allowedMemberIds: ['m10', 'm6'],
      description: 'รวมสูตรขนมไทยและภาพในครัวของคุณย่าและแม่พริ้ง', version: 1,
      updatedAt: { year: 2569, month: 12, day: 2 }, cover: { palette: 'kitchen', motif: 'kitchen' },
      memberIds: ['m2', 'm6', 'm10'],
      objects: [
        { id: 'p1', type: 'photo', x: 70, y: 60, w: 250, h: 185, rotation: -2, zIndex: 1, locked: false, payload: { mediaId: 'md4', palette: 'kitchen', motif: 'kitchen', caption: 'หม้อขนมชั้นวันแรก' } },
        { id: 'p2', type: 'member', x: 370, y: 70, w: 150, h: 196, rotation: 2, zIndex: 2, locked: false, memberId: 'm6', payload: {} },
        { id: 'p3', type: 'sticky', x: 590, y: 60, w: 190, h: 160, rotation: 3, zIndex: 3, locked: false, payload: { color: '#c9dcc4', text: 'สูตรขนมชั้น 9 ชั้น\nแป้ง 1 ถ้วย · น้ำตาลมะพร้าว 1 กะทิสด' } },
        { id: 'p4', type: 'photo', x: 100, y: 300, w: 230, h: 170, rotation: 3, zIndex: 4, locked: false, payload: { mediaId: 'md5', palette: 'green', motif: 'garden', caption: 'ใบเตยหลังบ้าน' } },
        { id: 'p5', type: 'text', x: 390, y: 360, w: 320, h: 54, rotation: 0, zIndex: 5, locked: false, payload: { text: 'บันทึกไว้ให้หลาน ๆ ทำตาม' } }
      ]
    },
    {
      id: 'b3', title: 'ทริปเชียงใหม่ของบ้านสวน', visibility: 'groups', groupIds: ['g1'], ownerId: 'm9',
      description: 'ภาพและโน้ตความทรงจำจากทริปปีใหม่ 2567 ของสาขาบ้านสวน', version: 2,
      updatedAt: { year: 2569, month: 1, day: 5 }, cover: { palette: 'morning', motif: 'temple' },
      memberIds: ['m5', 'm6', 'm9', 'm10', 'm11', 'm14', 'm15'],
      objects: [
        { id: 't1', type: 'photo', x: 60, y: 60, w: 235, h: 180, rotation: -2, zIndex: 1, locked: false, payload: { mediaId: 'md6', palette: 'morning', motif: 'temple', caption: 'เช้าวันแรกที่เชียงใหม่' } },
        { id: 't2', createdBy: 'm11', type: 'sticky', x: 340, y: 60, w: 180, h: 150, rotation: 3, zIndex: 2, locked: false, payload: { color: '#f4dd7c', text: 'น้องน้ำถ่ายรูปแรก\nด้วยกล้องของคุณพ่อ' } },
        { id: 't3', type: 'photo', x: 570, y: 70, w: 220, h: 170, rotation: -1, zIndex: 3, locked: false, payload: { mediaId: 'md7', palette: 'dusk', motif: 'river', caption: 'ล่องเรือแม่น้ำปิง' } },
        { id: 't4', type: 'member', x: 80, y: 320, w: 150, h: 196, rotation: 2, zIndex: 4, locked: false, memberId: 'm15', payload: {} },
        { id: 't5', type: 'photo', x: 300, y: 320, w: 230, h: 170, rotation: 1, zIndex: 5, locked: false, payload: { mediaId: 'md8', palette: 'mist', motif: 'garden', caption: 'สวนดอกไม้บนดอย' } }
      ]
    },
    {
      id: 'b4', title: 'ตลาดน้ำวันหยุด', visibility: 'groups', groupIds: ['g3'], ownerId: 'm13',
      description: 'ภาพร้านผ้าทอ ร้านอาหาร และบรรยากาศตลาดน้ำของสาขาตลาดน้ำ', version: 1,
      updatedAt: { year: 2569, month: 12, day: 10 }, cover: { palette: 'morning', motif: 'river' },
      memberIds: ['m7', 'm8', 'm13'],
      objects: [
        { id: 'k1', type: 'photo', x: 60, y: 60, w: 240, h: 180, rotation: -2, zIndex: 1, locked: false, payload: { mediaId: 'md4', palette: 'morning', motif: 'river', caption: 'เรือขนผลไม้ตอนเช้า' } },
        { id: 'k2', type: 'sticky', x: 340, y: 60, w: 180, h: 150, rotation: 3, zIndex: 2, locked: false, payload: { color: '#f4dd7c', text: 'เปิดร้านตอนตีห้า\nขายหมดก่อนเที่ยง' } },
        { id: 'k3', type: 'member', x: 80, y: 300, w: 150, h: 196, rotation: 2, zIndex: 3, locked: false, memberId: 'm7', payload: {} },
        { id: 'k4', type: 'photo', x: 290, y: 300, w: 230, h: 170, rotation: 1, zIndex: 4, locked: false, payload: { mediaId: 'md5', palette: 'kitchen', motif: 'kitchen', caption: 'จานประจำร้านเจ' } }
      ]
    }
  ];

  const stories = [
    {
      id: 's1', title: 'เสียงหัวเราะในวันปีใหม่', status: 'published', visibility: 'family', ownerId: 'm10',
      synopsis: 'ย้อนกลับไปวันปีใหม่ปี 2568 ที่ทุกคนกลับมาพร้อมหน้าบนบ้านหลังเก่า',
      eventDate: { year: 2568, month: 1, day: 1 }, tags: ['ปีใหม่', 'ครอบครัว'], cover: { palette: 'morning', motif: 'house' },
      memberIds: ['m1', 'm2', 'm5', 'm6', 'm9', 'm10', 'm11', 'm15'],
      scenes: [
        { id: 'sc1', media: { palette: 'morning', motif: 'house', alt: 'บ้านไม้หลังเก่าในเช้าวันปีใหม่' }, label: 'เช้าวันปีใหม่ที่บ้านหลังเก่า', text: 'เช้าวันปีใหม่ บ้านหลังเก่าจะมีเสียงไม้กวาดและเสียงหัวเราะดังก่อนใคร', durationMs: 6000, transition: 'fade', audio: 'เสียงบรรยายโดยน้องพิม' },
        { id: 'sc2', media: { palette: 'kitchen', motif: 'kitchen', alt: 'ครัวร้อน ๆ กับหม้อขนมชั้น' }, label: 'ครัวร้อน ๆ กับขนมชั้น', text: 'คุณย่าสอนพิมทำขนมชั้นตั้งแต่ยังสูงไม่ถึงโต๊ะครัว วันนี้แม่พริ้งทำแทนแล้ว', durationMs: 6500, transition: 'pan', audio: 'เสียงบรรยายโดยน้องพิม' },
        { id: 'sc3', media: { palette: 'dusk', motif: 'house', alt: 'โต๊ะยาวหน้าบ้านยามเย็น' }, label: 'โต๊ะยาวหน้าบ้าน', text: 'โต๊ะไม้ตัวเดียวในบ้าน กลายเป็นที่นั่งของคนสามรุ่นในคืนเดียว', durationMs: 7000, transition: 'zoom', audio: 'เสียงบรรยายโดยน้องพิม' },
        { id: 'sc4', media: { palette: 'green', motif: 'garden', alt: 'ภาพครอบครัวในสวนหลังบ้าน' }, label: 'ภาพถ่ายครอบครัวม้วนสุดท้ายของปี', text: 'พ่อวิชัยมักบอกว่า ภาพถ่ายหนึ่งใบเล่าได้เป็นพันคำ', durationMs: 6000, transition: 'fade', audio: 'เสียงบรรยายโดยน้องพิม' }
      ]
    },
    {
      id: 's2', title: 'ม้วนฟิล์มแรกของคุณพ่อ', status: 'published', visibility: 'family', ownerId: 'm5',
      synopsis: 'จากเงินเดือนครูเดือนแรก สู่กล้องฟิล์มม้วนแรกที่บันทึกบ้านหลังเก่าไว้ 36 ภาพ',
      eventDate: { year: 2518, month: 12, day: 17 }, tags: ['ฟิล์ม', 'บ้านหลังเก่า'], cover: { palette: 'dusk', motif: 'house' },
      memberIds: ['m5', 'm1', 'm2'],
      scenes: [
        { id: 'sc21', media: { palette: 'morning', motif: 'river', alt: 'บรรยากาศริมคลองตอนเช้า' }, label: 'ริมคลองตอนเช้า', text: 'ม้วนแรกเริ่มจากภาพริมคลองหน้าบ้าน ก่อนแสงแดดจะแรง', durationMs: 5500, transition: 'fade', audio: 'เสียงบรรยายโดยพ่อวิชัย' },
        { id: 'sc22', media: { palette: 'dusk', motif: 'house', alt: 'บ้านไม้หลังเก่ายามเย็น' }, label: 'บ้านหลังเก่ายามเย็น', text: 'ท่านเล่าว่าถ่ายภาพนี้ซ้ำอยู่สามครั้ง เพราะรอให้ควันไฟจากครัวลอยพอดี', durationMs: 6000, transition: 'pan', audio: 'เสียงบรรยายโดยพ่อวิชัย' },
        { id: 'sc23', media: { palette: 'green', motif: 'garden', alt: 'สวนหลังบ้านในม้วนฟิล์มแรก' }, label: 'สวนหลังบ้าน', text: 'ภาพสุดท้ายของม้วนคือสวนหลังบ้านที่ทวดดีปลูกไว้ด้วยมือตัวเอง', durationMs: 5500, transition: 'fade', audio: 'เสียงบรรยายโดยพ่อวิชัย' }
      ]
    },
    {
      id: 's3', title: 'ขนมชั้นสูตรคุณย่า', status: 'draft', visibility: 'groups', groupIds: ['g1'], ownerId: 'm10',
      synopsis: 'ร่างเรื่องเล่าเกี่ยวกับขั้นตอนทำขนมชั้น 9 ชั้น ในแบบของคุณย่า',
      eventDate: { year: 2569, month: 11, day: 28 }, tags: ['อาหาร', 'สูตรครอบครัว'], cover: { palette: 'kitchen', motif: 'kitchen' },
      memberIds: ['m2', 'm6', 'm10'],
      scenes: [
        { id: 'sc31', media: { palette: 'kitchen', motif: 'kitchen', alt: 'หม้อนึ่งขนมชั้น' }, label: 'เตรียมแป้งและน้ำตาลมะพร้าว', text: 'ขั้นแรกคือการกวนน้ำตาลมะพร้าวกับใบเตยจนหอมทั้งครัว', durationMs: 6000, transition: 'fade', audio: 'เสียงบรรยายโดยแม่พริ้ง' },
        { id: 'sc32', media: { palette: 'green', motif: 'garden', alt: 'ใบเตยหลังบ้าน' }, label: 'ใบเตยหลังบ้าน', text: 'ใบเตยต้องเด็ดตอนเช้าตรู่ น้ำค้างยังไม่แห้ง', durationMs: 5500, transition: 'zoom', audio: 'เสียงบรรยายโดยแม่พริ้ง' },
        { id: 'sc33', media: { palette: 'morning', motif: 'garden', alt: 'ขนมชั้นที่ทำเสร็จแล้ว' }, label: 'ครบเก้าชั้น', text: 'กว่าจะครบเก้าชั้น ต้องรอให้แต่ละชั้นเซ็ตตัวพอดี — เหมือนความทรงจำที่ต้องใช้เวลา', durationMs: 6000, transition: 'fade', audio: 'เสียงบรรยายโดยแม่พริ้ง' }
      ]
    }
  ];

  const memories = [
    { id: 'mm1', title: 'ภาพครอบครัววันขึ้นบ้านใหม่', visibility: 'family', ownerId: 'm10', eventDate: { year: 2538, month: 4, day: 6 }, memberIds: ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8'], media: { palette: 'morning', motif: 'house' }, description: 'ภาพถ่ายหน้าบ้านไม้หลังเก่าในวันที่ทุกคนช่วยกันยกของเข้าบ้าน' },
    { id: 'mm2', title: 'วันรับปริญญาของพี่ต้น', visibility: 'groups', groupIds: ['g1'], ownerId: 'm9', eventDate: { year: 2542, month: 12, day: 19 }, memberIds: ['m5', 'm6', 'm9', 'm10', 'm11'], media: { palette: 'dusk', motif: 'temple' }, description: 'พ่อวิชัยถือกล้องฟิล์มไว้ตลอดงาน และถ่ายภาพนี้ก่อนกลับบ้าน' },
    { id: 'mm3', title: 'สอนทำขนมชั้นให้หลาน ๆ', visibility: 'family', ownerId: 'm10', eventDate: { year: 2558, month: 8, day: 12 }, memberIds: ['m2', 'm6', 'm10', 'm15', 'm16'], media: { palette: 'kitchen', motif: 'kitchen' }, description: 'คุณย่านั่งสอนหลานสามคนทำขนมชั้นในวันเกิดปีที่ 96 ของท่าน' },
    { id: 'mm4', title: 'ทริปตกปลาที่บ้านสวน', visibility: 'groups', groupIds: ['g3'], ownerId: 'm13', eventDate: { year: 2567, month: 12, day: 14 }, memberIds: ['m7', 'm8', 'm13'], media: { palette: 'green', motif: 'river' }, description: 'ลุงเสริฐได้ปลาสวายตัวโตที่สุดของวัน และเล่าเรื่องนี้ซ้ำทุกงานเลี้ยง' }
  ];

  const onThisDay = [
    { year: 2518, month: 12, day: 17, title: 'คุณพ่อวิชัยถอยกล้องฟิล์มม้วนแรก', text: 'จากเงินเดือนครูเดือนแรก ท่านถ่ายภาพบ้านหลังเก่าไว้ 36 ภาพ และเก็บม้วนฟิล์มไว้จนถึงทุกวันนี้', motif: 'house', palette: 'morning', linkedStoryId: 's2' }
  ];

  /* User account: 1 User ผูก Member ได้ไม่เกิน 1 คนใน Family นี้; role เป็น additive + scoped */
  const accounts = [
    {
      id: 'u1', memberId: 'm12', displayName: 'พี่อุ้ม', email: 'um@example.test', status: 'active',
      canCreateFamily: true,
      roles: [
        { role: 'family_owner', scope: 'family' },
        { role: 'group_owner', scope: 'group', groupId: 'g2' }
      ]
    },
    {
      id: 'u2', memberId: 'm10', displayName: 'น้องพิม', email: 'pim@example.test', status: 'active',
      canCreateFamily: false,
      roles: [
        { role: 'family_editor', scope: 'family' },
        { role: 'group_owner', scope: 'group', groupId: 'g1' }
      ]
    },
    {
      id: 'u3', memberId: 'm9', displayName: 'พี่ต้น', email: 'ton@example.test', status: 'active',
      canCreateFamily: false,
      roles: [{ role: 'family_editor', scope: 'family' }]
    },
    {
      id: 'u4', memberId: 'm6', displayName: 'แม่พริ้ง', email: 'pimchanok6@example.test', status: 'active',
      canCreateFamily: false,
      roles: [{ role: 'family_editor', scope: 'family' }]
    },
    {
      id: 'u5', memberId: 'm5', displayName: 'พ่อวิชัย', email: 'wichai@example.test', status: 'active',
      canCreateFamily: false,
      roles: [{ role: 'family_viewer', scope: 'family' }]
    },
    {
      id: 'u6', memberId: 'm11', displayName: 'กิต', email: 'kit@example.test', status: 'active',
      canCreateFamily: false,
      roles: [
        { role: 'family_viewer', scope: 'family' },
        { role: 'group_editor', scope: 'group', groupId: 'g1' }
      ]
    },
    {
      id: 'u7', memberId: 'm7', displayName: 'น้าสุนีย์', email: 'sunee@example.test', status: 'active',
      canCreateFamily: false,
      roles: [
        { role: 'family_viewer', scope: 'family' },
        { role: 'group_viewer', scope: 'group', groupId: 'g3' }
      ]
    },
    {
      id: 'u8', memberId: 'm13', displayName: 'เจ', email: 'jae@example.test', status: 'active',
      canCreateFamily: false,
      roles: [{ role: 'group_owner', scope: 'group', groupId: 'g3' }]
    },
    {
      id: 'u9', memberId: null, displayName: 'ผู้ดูแลแพลตฟอร์ม', email: 'admin@ourroots.test', status: 'active',
      canCreateFamily: true,
      roles: [{ role: 'platform_super_admin', scope: 'platform' }]
    }
  ];

  const inviteRequests = [
    { id: 'iq1', email: 'suni@example.test', memberName: 'น้าสุนีย์', requestedBy: 'u1', requestedAt: '15 ธ.ค. 2569', status: 'pending_super_admin' }
  ];

  const auditLog = [
    { id: 'a1', at: '16 ธ.ค. 2569 · 14:20', actor: 'u1', actorName: 'พี่อุ้ม', action: 'role.assign', target: 'm11', detail: 'ให้ Group Editor · สาขาบ้านสวน' },
    { id: 'a2', at: '15 ธ.ค. 2569 · 09:05', actor: 'u9', actorName: 'ผู้ดูแลแพลตฟอร์ม', action: 'family.owner.assign', target: 'm12', detail: 'กำหนด Family Owner · ตระกูลบุญรักษา' },
    { id: 'a3', at: '12 ธ.ค. 2569 · 18:40', actor: 'u2', actorName: 'น้องพิม', action: 'content.visibility', target: 'b2', detail: 'เปลี่ยนผู้ชมบอร์ดเป็นเฉพาะผู้ที่เลือก' },
    { id: 'a4', at: '10 ธ.ค. 2569 · 11:15', actor: 'u1', actorName: 'พี่อุ้ม', action: 'group.create', target: 'g3', detail: 'สร้างกลุ่มสาขาตลาดน้ำ และมอบ Group Owner ให้เจ' }
  ];

  const mediaLibrary = [
    { id: 'lib1', label: 'บ้านหลังเก่ายามเย็น', palette: 'dusk', motif: 'house' },
    { id: 'lib2', label: 'สวนหลังบ้าน', palette: 'green', motif: 'garden' },
    { id: 'lib3', label: 'ครัววันทำขนม', palette: 'kitchen', motif: 'kitchen' },
    { id: 'lib4', label: 'ริมคลองตอนเช้า', palette: 'morning', motif: 'river' },
    { id: 'lib5', label: 'เช้าวันเดินทาง', palette: 'mist', motif: 'temple' },
    { id: 'lib6', label: 'ทุ่งนาแดดบ่าย', palette: 'green', motif: 'house' }
  ];

  window.PROTO = {
    TODAY,
    FAMILY: { id: 'fam-boonrak', name: 'ตระกูลบุญรักษา', tagline: 'เรื่องราวของบ้านหลังนี้ จากรุ่นสู่รุ่น', ownerMemberIds: ['m12'] },
    members, relationships, groups, boards, stories, memories, onThisDay,
    accounts, currentAccountId: 'u2', inviteRequests, auditLog, mediaLibrary
  };
})();
