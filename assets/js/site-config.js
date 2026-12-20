/*
 * CTX Management 网站内容配置
 * ------------------------------------------------------------
 * 业主可以直接修改这个文件，或在网站上「业主登录 → 设置模式」里修改，
 * 然后点「导出配置文件」，用下载的 site-config.js 覆盖本文件再重新上传网站。
 */
window.SITE_CONFIG = {
  "site": {
    "name": "CTX Management",
    "logoText": "CTX",
    "email": "hello@ctxmanagement.com",
    "defaultLanguage": "zh",
    "defaultTheme": "dark",
    "githubRepo": "chanthavongkeomyxay-commits/ctx-management-website"
  },
  "owner": {
    "emailHash": "6f31311ab893e6651708716a9ff446f63887ab2835391299286378b2be69f31a",
    "passwordHash": ""
  },
  "products": [
    {
      "id": "my-money-reset",
      "photo": "https://images.unsplash.com/photo-1633158829585-23ba8f7c8caf?auto=format&fit=crop&w=1000&q=70",
      "kind": "finance",
      "image": "assets/img/my-money-reset.png",
      "color1": "#10b981",
      "color2": "#06b6d4",
      "platform": "Android",
      "version": "2.7",
      "size": "4.1 MB",
      "status": "released",
      "downloadUrl": "downloads/my-money-reset-2.7.apk",
      "sha256": "ae6379e8933209707653eac482085bf26bb245ddabe47eace4c7aca0a07aac56",
      "requirements": "Android 7.0+",
      "name": { "zh": "My Money Reset", "en": "My Money Reset", "th": "My Money Reset", "lo": "My Money Reset" },
      "category": { "zh": "私人财务管理", "en": "Personal finance", "th": "การเงินส่วนบุคคล", "lo": "ການເງິນສ່ວນຕົວ" },
      "tagline": {
        "zh": "重新掌控你的每一分钱。",
        "en": "Take back control of every coin.",
        "th": "ควบคุมเงินทุกบาทของคุณอีกครั้ง",
        "lo": "ຄວບຄຸມເງິນທຸກກີບຂອງທ່ານອີກຄັ້ງ"
      },
      "description": {
        "zh": "记录收入与支出、设定预算和储蓄目标、按工资自动分配资金，用图表和报表看清钱的去向。还内置独立的商店模式，个人与店铺数据互不干扰。",
        "en": "Track income and spending, set budgets and savings goals, split your salary automatically and see where money goes with charts and reports. A built-in store mode keeps shop data separate from personal data.",
        "th": "บันทึกรายรับรายจ่าย ตั้งงบประมาณและเป้าหมายการออม แบ่งเงินเดือนอัตโนมัติ และดูการใช้เงินผ่านกราฟและรายงาน พร้อมโหมดร้านค้าที่แยกข้อมูลร้านออกจากข้อมูลส่วนตัว",
        "lo": "ບັນທຶກລາຍຮັບລາຍຈ່າຍ ຕັ້ງງົບປະມານ ແລະເປົ້າໝາຍການອອມ ແບ່ງເງິນເດືອນອັດຕະໂນມັດ ແລະເບິ່ງການໃຊ້ເງິນຜ່ານກຣາຟ ແລະລາຍງານ ພ້ອມໂໝດຮ້ານຄ້າທີ່ແຍກຂໍ້ມູນຮ້ານອອກຈາກຂໍ້ມູນສ່ວນຕົວ"
      },
      "features": {
        "zh": ["收支记录与分类", "预算与储蓄目标", "工资自动分配", "图表分析与报表", "LAK / THB 汇率换算", "独立商店模式"],
        "en": ["Income & expense tracking", "Budgets & savings goals", "Salary split", "Charts, analysis & reports", "LAK / THB exchange rates", "Separate store mode"],
        "th": ["บันทึกรายรับรายจ่าย", "งบประมาณและเป้าหมายการออม", "แบ่งเงินเดือน", "กราฟ วิเคราะห์ และรายงาน", "อัตราแลกเปลี่ยน LAK / THB", "โหมดร้านค้าแยกข้อมูล"],
        "lo": ["ບັນທຶກລາຍຮັບລາຍຈ່າຍ", "ງົບປະມານ ແລະເປົ້າໝາຍການອອມ", "ແບ່ງເງິນເດືອນ", "ກຣາຟ ວິເຄາະ ແລະລາຍງານ", "ອັດຕາແລກປ່ຽນ LAK / THB", "ໂໝດຮ້ານຄ້າແຍກຂໍ້ມູນ"]
      }
    },
    {
      "id": "inventory",
      "photo": "https://images.unsplash.com/photo-1664382953403-fc1ac77073a0?auto=format&fit=crop&w=1000&q=70",
      "kind": "inventory",
      "image": "assets/img/mangkhang.png",
      "color1": "#f59e0b",
      "color2": "#f97316",
      "platform": "Windows",
      "version": "",
      "size": "",
      "status": "soon",
      "downloadUrl": "",
      "sha256": "",
      "requirements": "Windows 10 / 11",
      "name": { "zh": "MANGKHANG", "en": "MANGKHANG", "th": "MANGKHANG", "lo": "MANGKHANG" },
      "category": { "zh": "商品与库存管理", "en": "Product & Inventory", "th": "จัดการสินค้าและสต็อก", "lo": "ຈັດການສິນຄ້າ ແລະສະຕັອກ" },
      "tagline": {
        "zh": "每一件商品，都清清楚楚。",
        "en": "Every item, always accounted for.",
        "th": "สินค้าทุกชิ้น ชัดเจนทุกเวลา",
        "lo": "ສິນຄ້າທຸກຊິ້ນ ຊັດເຈນທຸກເວລາ"
      },
      "description": {
        "zh": "管理商品资料、库存数量、进货出货、柜台销售与营销活动，库存不足自动提醒，帮助零售店掌握日常运营。",
        "en": "Manage product records, stock levels, purchasing, counter sales and promotions, with low-stock alerts for day-to-day retail.",
        "th": "จัดการข้อมูลสินค้า จำนวนคงเหลือ การรับเข้า-จ่ายออก การขายหน้าร้าน และโปรโมชัน พร้อมแจ้งเตือนสินค้าใกล้หมด",
        "lo": "ຈັດການຂໍ້ມູນສິນຄ້າ ຈຳນວນຄົງເຫຼືອ ການຮັບເຂົ້າ-ຈ່າຍອອກ ການຂາຍໜ້າຮ້ານ ແລະໂປຣໂມຊັນ ພ້ອມແຈ້ງເຕືອນສິນຄ້າໃກ້ໝົດ"
      },
      "features": {
        "zh": ["商品资料与条码", "进货 / 出货记录", "库存不足提醒", "柜台销售", "促销活动", "销售报表"],
        "en": ["Products & barcodes", "Stock in / out", "Low-stock alerts", "Counter sales", "Promotions", "Sales reports"],
        "th": ["ข้อมูลสินค้าและบาร์โค้ด", "รับเข้า / จ่ายออก", "แจ้งเตือนสต็อกต่ำ", "ขายหน้าร้าน", "โปรโมชัน", "รายงานการขาย"],
        "lo": ["ຂໍ້ມູນສິນຄ້າ ແລະບາໂຄດ", "ຮັບເຂົ້າ / ຈ່າຍອອກ", "ແຈ້ງເຕືອນສະຕັອກຕ່ຳ", "ຂາຍໜ້າຮ້ານ", "ໂປຣໂມຊັນ", "ລາຍງານການຂາຍ"]
      }
    },
    {
      "id": "restaurant",
      "photo": "https://images.unsplash.com/photo-1778795165220-954068f205c6?auto=format&fit=crop&w=1000&q=70",
      "kind": "restaurant",
      "image": "assets/img/mangkhang-restaurant.png",
      "color1": "#f43f5e",
      "color2": "#a855f7",
      "platform": "Android",
      "version": "",
      "size": "",
      "status": "soon",
      "downloadUrl": "",
      "sha256": "",
      "requirements": "Android 7.0+",
      "name": { "zh": "MANGKHANG RESTAURANT", "en": "MANGKHANG RESTAURANT", "th": "MANGKHANG RESTAURANT", "lo": "MANGKHANG RESTAURANT" },
      "category": { "zh": "饭店管理与点菜", "en": "Restaurant & Ordering", "th": "จัดการร้านอาหารและสั่งอาหาร", "lo": "ຈັດການຮ້ານອາຫານ ແລະສັ່ງອາຫານ" },
      "tagline": {
        "zh": "从点菜到结账，一气呵成。",
        "en": "From order to checkout, in one flow.",
        "th": "ตั้งแต่สั่งอาหารจนถึงชำระเงิน ในขั้นตอนเดียว",
        "lo": "ຕັ້ງແຕ່ສັ່ງອາຫານຈົນເຖິງຊຳລະເງິນ ໃນຂັ້ນຕອນດຽວ"
      },
      "description": {
        "zh": "管理菜单、桌位、顾客点餐、厨房订单与结账流程，让前台和厨房配合更顺畅。",
        "en": "Manage menus, tables, customer orders, kitchen tickets and checkout so front-of-house and kitchen work in sync.",
        "th": "จัดการเมนู โต๊ะ การสั่งอาหาร ใบสั่งครัว และการชำระเงิน ให้หน้าร้านและครัวทำงานสอดคล้องกัน",
        "lo": "ຈັດການເມນູ ໂຕະ ການສັ່ງອາຫານ ໃບສັ່ງຄົວ ແລະການຊຳລະເງິນ ໃຫ້ໜ້າຮ້ານ ແລະຄົວເຮັດວຽກສອດຄ່ອງກັນ"
      },
      "features": {
        "zh": ["菜单与分类", "桌位管理", "快速点菜", "厨房出单", "结账与收据", "营业报表"],
        "en": ["Menus & categories", "Table management", "Fast ordering", "Kitchen tickets", "Checkout & receipts", "Daily reports"],
        "th": ["เมนูและหมวดหมู่", "จัดการโต๊ะ", "สั่งอาหารรวดเร็ว", "ใบสั่งครัว", "ชำระเงินและใบเสร็จ", "รายงานประจำวัน"],
        "lo": ["ເມນູ ແລະໝວດໝູ່", "ຈັດການໂຕະ", "ສັ່ງອາຫານໄວ", "ໃບສັ່ງຄົວ", "ຊຳລະເງິນ ແລະໃບບິນ", "ລາຍງານປະຈຳວັນ"]
      }
    }
  ]
};
