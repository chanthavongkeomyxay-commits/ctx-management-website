/*
 * 每款软件的宣传图（按软件 id 分组，按显示顺序排列）。
 * 单独存放，不放在 site-config.js 里，这样业主在设置面板点「发布」时不会覆盖它。
 * 每张图有两个文件：<src>-small.webp（480×853，列表用）和 <src>.webp（1080×1920，点开放大用）。
 * alt 是图片说明：放大时显示在图片下方，也给搜索引擎和读屏软件使用。
 */
window.CTX_SCREENSHOTS = {
  "my-money-reset": [
    { "src": "assets/img/screenshots/my-money-reset/1-overview", "alt": {
      "zh": "首页一眼看清收入、支出和余额", "en": "Income, spending and balance on one home screen",
      "th": "รายรับ รายจ่าย และยอดคงเหลือ ดูจบในหน้าแรก", "lo": "ລາຍຮັບ ລາຍຈ່າຍ ແລະຍອດຄົງເຫຼືອ ເບິ່ງໄດ້ໃນໜ້າຫຼັກ" } },
    { "src": "assets/img/screenshots/my-money-reset/2-wallets", "alt": {
      "zh": "钱包像银行卡一样，颜色自己选", "en": "Wallets that look like bank cards, in the colors you choose",
      "th": "กระเป๋าเงินทุกใบเหมือนบัตรเครดิต เลือกสีเองได้", "lo": "ກະເປົາເງິນທຸກໃບຄືບັດເຄຣດິດ ເລືອກສີເອງໄດ້" } },
    { "src": "assets/img/screenshots/my-money-reset/3-add-record", "alt": {
      "zh": "点 + 就能记账：填金额、选分类、保存", "en": "Tap + to add a record: amount, category, save",
      "th": "แตะ + แล้วจดได้เลย ใส่จำนวน เลือกหมวด กดบันทึก", "lo": "ແຕະ + ແລ້ວບັນທຶກໄດ້ເລີຍ ໃສ່ຈຳນວນ ເລືອກໝວດ ກົດບັນທຶກ" } },
    { "src": "assets/img/screenshots/my-money-reset/4-charts-budget", "alt": {
      "zh": "每日图表和分类预算，看清钱花在哪里", "en": "Daily charts and category budgets show where the money goes",
      "th": "กราฟรายวันและงบแต่ละหมวด เห็นชัดว่าเงินไปไหน", "lo": "ກຣາຟລາຍວັນ ແລະງົບແຕ່ລະໝວດ ເຫັນຊັດວ່າເງິນໄປໃສ" } },
    { "src": "assets/img/screenshots/my-money-reset/5-goals", "alt": {
      "zh": "设定储蓄目标，知道每月要存多少", "en": "Set savings goals and see how much to save each month",
      "th": "ตั้งเป้าหมายการออม รู้ว่าต้องออมเดือนละเท่าไร", "lo": "ຕັ້ງເປົ້າໝາຍການອອມ ຮູ້ວ່າຕ້ອງອອມເດືອນລະເທົ່າໃດ" } },
    { "src": "assets/img/screenshots/my-money-reset/6-store", "alt": {
      "zh": "店铺模式：查看今天的销售、利润和库存", "en": "Store mode: today's sales, profit and stock",
      "th": "โหมดร้านค้า ดูยอดขาย กำไร และสต็อกของวันนี้", "lo": "ໂໝດຮ້ານຄ້າ ເບິ່ງຍອດຂາຍ ກຳໄລ ແລະສະຕັອກຂອງມື້ນີ້" } }
  ],
  "restaurant": [
    { "src": "assets/img/screenshots/restaurant/1-scan-qr-order", "alt": {
      "zh": "客人扫桌上的二维码就能点菜，不用注册或下载", "en": "Guests scan the table QR code to order, with no sign-up or download",
      "th": "ลูกค้าสแกน QR ที่โต๊ะ สั่งอาหารได้ทันที", "lo": "ລູກຄ້າສະແກນ QR ທີ່ໂຕະ ສັ່ງອາຫານໄດ້ທັນທີ" } },
    { "src": "assets/img/screenshots/restaurant/2-options", "alt": {
      "zh": "选择份量、辣度和加料，价格自动计算", "en": "Choose size, spice level and toppings; the price updates by itself",
      "th": "เลือกขนาด ความเผ็ด เพิ่มท็อปปิ้ง ราคาคำนวณให้อัตโนมัติ", "lo": "ເລືອກຂະໜາດ ຄວາມເຜັດ ເພີ່ມທັອບປິ້ງ ລາຄາຄິດໄລ່ໃຫ້ອັດຕະໂນມັດ" } },
    { "src": "assets/img/screenshots/restaurant/3-pay-bank-qr", "alt": {
      "zh": "用店里的银行二维码付款，上传转账凭证", "en": "Pay with the shop's bank QR code and attach the transfer slip",
      "th": "จ่ายด้วย QR ธนาคารของร้าน แนบสลิปได้ในแอป", "lo": "ຈ່າຍດ້ວຍ QR ທະນາຄານຂອງຮ້ານ ແນບສະລິບໄດ້ໃນແອັບ" } },
    { "src": "assets/img/screenshots/restaurant/4-order-alert", "alt": {
      "zh": "新订单马上响铃提醒", "en": "New orders alert you right away, with sound",
      "th": "ออเดอร์เข้า เด้งเตือนทันทีพร้อมเสียง", "lo": "ອໍເດີເຂົ້າ ແຈ້ງເຕືອນທັນທີພ້ອມສຽງ" } },
    { "src": "assets/img/screenshots/restaurant/5-team-kitchen", "alt": {
      "zh": "厨房、收银和员工用同一个应用", "en": "Kitchen, cashier and staff work in one app",
      "th": "ครัว แคชเชียร์ และพนักงาน ทำงานเป็นทีมในแอปเดียว", "lo": "ຄົວ ແຄຊເຊຍ ແລະພະນັກງານ ເຮັດວຽກເປັນທີມໃນແອັບດຽວ" } },
    { "src": "assets/img/screenshots/restaurant/6-four-languages", "alt": {
      "zh": "菜单支持老挝语、泰语、英语和中文", "en": "Menus in Lao, Thai, English and Chinese",
      "th": "รองรับ 4 ภาษา ลาว ไทย อังกฤษ จีน", "lo": "ຮອງຮັບ 4 ພາສາ ລາວ ໄທ ອັງກິດ ຈີນ" } }
  ]
};
