/*
 * 附属应用：显示在主软件卡片里面的手机版等应用（按主软件的 id 分组）。
 * 单独存放，不放在 site-config.js 里，这样业主在设置面板点「发布」时不会覆盖它。
 * 版本、下载链接和校验值来自 updates/<附属应用 id>.json；发布标签为 <附属应用 id>-v<版本>。
 */
window.CTX_COMPANIONS = {
  "inventory": [
    {
      "id": "inventory-mobile",
      "aliases": ["Mang Khang Mobile", "มั่งคั่งโมบาย"],
      "image": "updates/icons/inventory-mobile.png",
      "platform": "Android",
      "requirements": "Android 6.0+",
      "name": { "zh": "MANGKHANG MOBILE", "en": "MANGKHANG MOBILE", "th": "MANGKHANG MOBILE", "lo": "MANGKHANG MOBILE" },
      "tagline": {
        "zh": "手机版，配合店里的电脑使用",
        "en": "The phone app for your shop computer",
        "th": "มั่งคั่งโมบาย ใช้คู่กับคอมพิวเตอร์ของร้าน",
        "lo": "ແອັບມືຖື ໃຊ້ຄູ່ກັບຄອມພິວເຕີຂອງຮ້ານ"
      },
      "description": {
        "zh": "用手机扫码、销售、打包和发货，数据直接进入店里电脑上的 MANGKHANG。",
        "en": "Scan, sell, pack and ship from your phone, working directly with MANGKHANG on the shop computer.",
        "th": "สแกน ขาย แพ็ก และจัดส่งจากมือถือ โดยทำงานร่วมกับ MANGKHANG บนคอมพิวเตอร์ของร้านโดยตรง",
        "lo": "ສະແກນ ຂາຍ ແພັກ ແລະຈັດສົ່ງຈາກມືຖື ໂດຍເຮັດວຽກຮ່ວມກັບ MANGKHANG ໃນຄອມພິວເຕີຂອງຮ້ານໂດຍກົງ"
      },
      "note": {
        "zh": "使用前：先在店里电脑上安装并打开 MANGKHANG，开启「手机连接」，手机和电脑连同一个 Wi-Fi，然后扫描配对二维码。",
        "en": "Before you start: open MANGKHANG on the shop computer, turn on “Phone connection”, join the same Wi-Fi on your phone, then scan the pairing QR code.",
        "th": "ก่อนใช้งาน: เปิด MANGKHANG ที่คอมพิวเตอร์ของร้าน เปิด “การเชื่อมต่อมือถือ” ให้มือถืออยู่ Wi-Fi เดียวกัน แล้วสแกน QR จับคู่",
        "lo": "ກ່ອນໃຊ້ງານ: ເປີດ MANGKHANG ໃນຄອມພິວເຕີຂອງຮ້ານ ເປີດ “ການເຊື່ອມຕໍ່ມືຖື” ໃຫ້ມືຖືຢູ່ Wi-Fi ດຽວກັນ ແລ້ວສະແກນ QR ຈັບຄູ່"
      },
      "features": {
        "zh": ["手机扫描条码", "扫码销售", "打包核对", "发货与货到付款", "报告损坏和退货"],
        "en": ["Scan barcodes with the phone", "Scan to Sell", "Packing checks", "Shipping & COD", "Damage & return reports"],
        "th": ["สแกนบาร์โค้ดด้วยมือถือ", "สแกนเพื่อขาย", "ตรวจสินค้าตอนแพ็ก", "จัดส่งและเก็บเงินปลายทาง", "แจ้งสินค้าเสียหายและคืนสินค้า"],
        "lo": ["ສະແກນບາໂຄດດ້ວຍມືຖື", "ສະແກນເພື່ອຂາຍ", "ກວດສິນຄ້າຕອນແພັກ", "ຈັດສົ່ງ ແລະເກັບເງິນປາຍທາງ", "ແຈ້ງສິນຄ້າເສຍຫາຍ ແລະສົ່ງຄືນ"]
      }
    }
  ]
};
