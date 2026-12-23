// SCCUSTOM — zero-network UI language packs. Artwork/product data is never translated.
// Keep engineering units, Pantone names, product codes and customer content unchanged.
export const LANGUAGES = Object.freeze([
  {code:'ar',flag:'🇸🇦',short:'AR',native:'العربية',dir:'rtl'},
  {code:'zh',flag:'🇨🇳',short:'ZH',native:'简体中文'},
  {code:'nl',flag:'🇳🇱',short:'NL',native:'Nederlands'},
  {code:'en',flag:'🇬🇧',short:'EN',native:'English'},
  {code:'fr',flag:'🇫🇷',short:'FR',native:'Français'},
  {code:'de',flag:'🇩🇪',short:'DE',native:'Deutsch'},
  {code:'it',flag:'🇮🇹',short:'IT',native:'Italiano'},
  {code:'ja',flag:'🇯🇵',short:'JA',native:'日本語'},
  {code:'ko',flag:'🇰🇷',short:'KO',native:'한국어'},
  {code:'my',flag:'🇲🇲',short:'MY',native:'မြန်မာ'},
  {code:'ru',flag:'🇷🇺',short:'RU',native:'Русский'},
  {code:'es',flag:'🇪🇸',short:'ES',native:'Español'},
  {code:'th',flag:'🇹🇭',short:'TH',native:'ไทย'},
  {code:'vi',flag:'🇻🇳',short:'VI',native:'Tiếng Việt'},
]);
const AEC_LANGUAGES=['th','my','vi'];
const KEY='sccustom-ui-language-v1';
const FIELDS=[
  'createArtwork','myJobs','productLibrary','reports','workflowSteps','selectProduct',
  'configureColors','placeArtwork','reviewExport','saveDraft','newArtwork','jobSetup',
  'preview','adjustArtwork','onProduct','printArea','reviewBeforeSend','guide',
  'customer','variants',
];
// Each locale covers the navigation, workflow steps and key Print Studio actions.
// Remaining fixed UI terminology falls back to its approved English equivalent.
const PACKS={
  th:['สร้าง Artwork','งานของฉัน','คลังสินค้า / Admin','รายงาน','ขั้นตอนการสร้าง Artwork','เลือกสินค้า','ตั้งค่าสีและรูปแบบ','อัปโหลดและจัดวางโลโก้','ตรวจสอบและส่งออก','บันทึกร่าง','สร้าง Artwork ใหม่','ตั้งค่างาน','ดูชิ้นงาน','ปรับแบบ','ดูบนด้าม','ขยายพื้นที่พิมพ์','ตรวจแบบก่อนส่ง','คู่มือและข้อกำหนดการใช้งาน','ลูกค้า','จัดการสีด้าม'],
  en:['Create artwork','My jobs','Product library / Admin','Reports','Artwork workflow','Select product','Colours and configuration','Place artwork','Review and export','Save draft','Create new artwork','Job setup','Artwork preview','Adjust artwork','View on product','Enlarge print area','Review before sending','Help and guidelines','Customer','Colour variants'],
  ar:['إنشاء التصميم','أعمالي','مكتبة المنتجات / الإدارة','التقارير','خطوات إعداد التصميم','اختيار المنتج','الألوان والإعدادات','وضع التصميم','المراجعة والتصدير','حفظ المسودة','إنشاء تصميم جديد','إعداد العمل','معاينة التصميم','تعديل التصميم','عرض على المنتج','تكبير منطقة الطباعة','المراجعة قبل الإرسال','المساعدة والإرشادات','العميل','ألوان المنتج'],
  zh:['创建设计','我的工作','产品库 / 管理','报告','设计工作流程','选择产品','颜色与配置','放置设计稿','审核与导出','保存草稿','创建新设计','工作设置','设计预览','调整设计','产品效果图','放大印刷区域','发送前审核','帮助与指南','客户','产品颜色'],
  nl:['Artwork maken','Mijn opdrachten','Productbibliotheek / Beheer','Rapporten','Artwork-workflow','Product kiezen','Kleuren en instellingen','Artwork plaatsen','Controleren en exporteren','Concept opslaan','Nieuw artwork maken','Opdrachtinstellingen','Artworkvoorbeeld','Artwork aanpassen','Op product bekijken','Drukgebied vergroten','Controleren voor verzenden','Hulp en richtlijnen','Klant','Kleurvarianten'],
  fr:['Créer un visuel','Mes travaux','Catalogue produits / Admin','Rapports','Étapes du visuel','Choisir un produit','Couleurs et paramètres','Placer le visuel','Vérifier et exporter','Enregistrer le brouillon','Créer un nouveau visuel','Configuration du projet','Aperçu du visuel','Ajuster le visuel','Voir sur le produit','Agrandir la zone imprimable','Vérifier avant envoi','Aide et consignes','Client','Variantes de couleur'],
  de:['Artwork erstellen','Meine Aufträge','Produktbibliothek / Admin','Berichte','Artwork-Arbeitsablauf','Produkt auswählen','Farben und Einstellungen','Artwork platzieren','Prüfen und exportieren','Entwurf speichern','Neues Artwork erstellen','Auftragseinstellungen','Artwork-Vorschau','Artwork anpassen','Am Produkt anzeigen','Druckbereich vergrößern','Vor Versand prüfen','Hilfe und Hinweise','Kunde','Farbvarianten'],
  it:['Crea grafica','I miei lavori','Libreria prodotti / Admin','Report','Flusso grafico','Scegli prodotto','Colori e impostazioni','Posiziona grafica','Verifica ed esporta','Salva bozza','Crea nuova grafica','Impostazioni lavoro','Anteprima grafica','Regola grafica','Vedi sul prodotto','Ingrandisci area di stampa','Verifica prima di inviare','Guida e istruzioni','Cliente','Varianti colore'],
  ja:['デザイン作成','マイジョブ','商品ライブラリ / 管理','レポート','デザイン作業手順','商品を選択','色と設定','デザインを配置','確認と書き出し','下書きを保存','新規デザイン作成','ジョブ設定','デザインプレビュー','デザインを調整','商品上で表示','印刷範囲を拡大','送信前に確認','ヘルプとガイド','顧客','カラーバリエーション'],
  ko:['아트워크 만들기','내 작업','제품 라이브러리 / 관리','보고서','아트워크 작업 단계','제품 선택','색상 및 설정','아트워크 배치','검토 및 내보내기','초안 저장','새 아트워크 만들기','작업 설정','아트워크 미리보기','아트워크 조정','제품에 표시','인쇄 영역 확대','전송 전 검토','도움말 및 지침','고객','색상 종류'],
  my:['ဒီဇိုင်းဖန်တီးရန်','ကျွန်ုပ်၏အလုပ်များ','ထုတ်ကုန်စာရင်း / စီမံခန့်ခွဲမှု','အစီရင်ခံစာများ','ဒီဇိုင်းလုပ်ငန်းစဉ်','ထုတ်ကုန်ရွေးရန်','အရောင်နှင့် ဆက်တင်များ','ဒီဇိုင်းနေရာချရန်','စစ်ဆေးပြီး ထုတ်ယူရန်','မူကြမ်းသိမ်းရန်','ဒီဇိုင်းအသစ်ဖန်တီးရန်','အလုပ်ဆက်တင်','ဒီဇိုင်းအကြိုကြည့်ရန်','ဒီဇိုင်းပြင်ဆင်ရန်','ထုတ်ကုန်ပေါ်တွင် ကြည့်ရန်','ပုံနှိပ်ဧရိယာချဲ့ရန်','မပို့မီစစ်ဆေးရန်','အကူအညီနှင့် လမ်းညွှန်','ဖောက်သည်','အရောင်ရွေးချယ်မှုများ'],
  ru:['Создать макет','Мои задания','Каталог товаров / Админ','Отчёты','Этапы подготовки макета','Выбрать товар','Цвета и настройки','Разместить макет','Проверить и экспортировать','Сохранить черновик','Создать новый макет','Настройки задания','Просмотр макета','Настроить макет','На товаре','Увеличить область печати','Проверить перед отправкой','Помощь и инструкции','Клиент','Варианты цвета'],
  es:['Crear diseño','Mis trabajos','Biblioteca de productos / Admin','Informes','Flujo de diseño','Elegir producto','Colores y configuración','Colocar diseño','Revisar y exportar','Guardar borrador','Crear diseño nuevo','Configuración del trabajo','Vista previa','Ajustar diseño','Ver en el producto','Ampliar área de impresión','Revisar antes de enviar','Ayuda e instrucciones','Cliente','Variantes de color'],
  vi:['Tạo thiết kế','Công việc của tôi','Thư viện sản phẩm / Quản trị','Báo cáo','Quy trình thiết kế','Chọn sản phẩm','Màu sắc và cài đặt','Đặt thiết kế','Kiểm tra và xuất','Lưu bản nháp','Tạo thiết kế mới','Thiết lập công việc','Xem trước thiết kế','Điều chỉnh thiết kế','Xem trên sản phẩm','Phóng to vùng in','Kiểm tra trước khi gửi','Trợ giúp và hướng dẫn','Khách hàng','Các biến thể màu'],
};
for(const code of Object.keys(PACKS)){
  if(PACKS[code].length!==FIELDS.length)throw Error('Invalid translation pack: '+code);
}
const extras={
  'แปลงไฟล์':'Convert files',
  'เตรียมไฟล์เวกเตอร์และไฟล์ภาพสำหรับทีมผลิต':'Prepare vector and image files for production',
  'เลือกไฟล์':'Choose files',
  'เลือกไฟล์จากเครื่อง':'Choose local files',
  'ลากไฟล์มาวางที่นี่':'Drag files here',
  'ปล่อยไฟล์เพื่อเพิ่มในรายการ':'Drop files to add them',
  'ต้นทาง':'From',
  'ปลายทาง':'To',
  'ตรวจจากไฟล์อัตโนมัติ':'Auto-detect',
  'เลือกสกุลไฟล์':'Choose a format',
  'เลือกแยกตามไฟล์':'Choose per file',
  'ค้นหาสกุลไฟล์':'Search formats',
  'เวกเตอร์':'Vector',
  'ภาพ':'Image',
  'ไม่พบสกุลไฟล์ที่ค้นหา':'No matching formats',
  'ไฟล์ชุดนี้มีปลายทางต่างกัน เลือกสกุลในแต่ละแถวได้เลย':'Choose a target format in each row.',
  'ไฟล์ที่เลือก':'Selected files',
  'ขนาด (%)':'Size (%)',
  'เลือกสินค้า และใส่ข้อมูล':'Select product and enter details',
  'เลือกสีด้ามปากกา':'Select pen colours',
  'จัดวางและปรับสีอาร์ตเวิร์ค':'Place & colour artwork',
  'สรุปสีและจำนวนสั่งผลิต':'Confirm colours & quantities',
  'ถัดไป · จัดวางและปรับสีอาร์ตเวิร์ค':'Next · Place & colour artwork',
  'ถัดไป · สรุปสีและจำนวนสั่งผลิต':'Next · Confirm colours & quantities',
  'สีด้ามสำหรับ Preview':'Preview barrel colour',
  'จัดการสีด้าม':'Manage barrel colours',
  'สลับภาพตัวอย่างโดยไม่เปลี่ยนรายการสั่งผลิต':'Preview only · order selections unchanged',
  'สีสกรีน (Printing Ink)':'Printing ink',
  'ใช้สีสกรีนกับ':'Apply print ink to',
  'ทุกสีด้าม (สีสกรีนเดียวกัน)':'All selected barrels (shared ink)',
  'สีด้ามที่กำลังปรับ:':'Editing barrel:',
  'เลือกสีด้ามก่อนกำหนดหมึกแยกแต่ละด้าม':'Select a barrel colour before setting its ink',
  'โลโก้ PNG/JPG/WebP คงสีต้นฉบับ · ใช้ SVG เพื่อปรับสีโลโก้และตรวจชั้นสี':'PNG/JPG/WebP logos keep their original colours. Use SVG to recolour the logo and verify ink layers.',
  'ตรวจแบบก่อนส่ง':'Review before sending',
  'ไฟล์ผลิตและการตรวจสอบสำหรับทีม':'Production files and team checks',
  'จำนวนบรรทัด':'Lines of text',
  '1 บรรทัด':'1 line',
  '2 บรรทัด':'2 lines',
  '3 บรรทัด':'3 lines',
  'ข้อความบรรทัดที่ 1':'Text on line 1',
  'ข้อความบรรทัดที่ 2':'Text on line 2',
  'ข้อความบรรทัดที่ 3':'Text on line 3',
  'ข้อความ 3 บรรทัดอาจเล็กมาก':'Three lines can print very small.',
  'เสี่ยงสกรีนแล้วอ่านยาก ควรตรวจตัวอย่างที่ขนาดจริงก่อนส่งผลิต':'Screen-printed text may be hard to read. Check a full-size proof before production.',
  'สิ่งที่จะพิมพ์บนด้าม':'What goes on the pen',
  'เฉพาะโลโก้ (อัปโหลดไฟล์ลูกค้า)':'Logo only (upload customer file)',
  'เฉพาะข้อความ':'Text only',
  'โลโก้ + ข้อความ':'Logo + text',
  'ข้อความที่จะพิมพ์':'Text to print',
  'ใช้ฟอนต์ที่เลือกกับแบบ':'Apply selected font',
  'ถัดไป · เลือกสีด้ามปากกา':'Next · Choose barrel colours',
  'ถัดไป · จัดวางอาร์ตเวิร์ค':'Next · Place artwork',
  'ถัดไป · ตรวจแบบ / ส่งออก':'Next · Review and export',
  'จัดวางอาร์ตเวิร์ค':'Place artwork',
  'ตรวจแบบ / ส่งออก':'Review and export',
  'ระบบสร้างและจัดการ Artwork สินค้าพรีเมียม':'Create and manage premium product artwork',
  'เลือกสินค้าและข้อมูลงาน':'Choose product and job information',
  'ตั้งค่าสีและรูปแบบสินค้า':'Configure product colours and variants',
  'ตรวจสอบ Artwork และส่งออก':'Review artwork and export',
  'กำหนดข้อมูลลูกค้าและสินค้าเพื่อเริ่มสร้างแบบ':'Set up customer and product details to begin',
  'กำหนดสีด้าม จำนวน และสีสกรีนสำหรับงานนี้':'Set barrel colours, quantities and print inks for this job',
  'จัดวางโลโก้ให้อยู่ภายในพื้นที่พิมพ์จริง':'Place the artwork within the verified print area',
  'ตรวจแบบและสร้างเอกสารจาก Template เดียวกัน':'Review artwork and generate documents from one template',
  'อัปโหลดและจัดวางโลโก้':'Place artwork',
  'ตั้งค่าสีและรูปแบบสินค้า':'Configure product colours and variants',
  'อัปโหลดโลโก้':'Upload logo',
  'กำหนดสีสกรีนแต่ละด้าม':'Choose print ink per barrel',
  'ใช้ Artwork / สีสกรีนเดียวกัน':'Use the same artwork and print inks',
  'บันทึกในเครื่องแล้ว':'Saved on this device',
  'ยังไม่ได้บันทึก':'Not saved yet',
  'บันทึกในเครื่องไม่สำเร็จ':'Could not save on this device',
  'ส่ง Design ตรวจรายละเอียด':'Send for Design review',
  'รอ Design ตรวจรายละเอียด':'Waiting for Design review',
  'สเปกพื้นที่พิมพ์':'Print area specifications',
  'แก้สีและจำนวน':'Edit colours and quantities',
  'ตั้งค่าหมึก':'Set print inks',
  'ดูสเปกพื้นที่':'View print specifications',
  'ไปตั้งค่าสีด้าม':'Configure barrel colours',
  'ไปตั้งค่าหมึก':'Configure print inks',
  'ไปที่องค์ประกอบ':'Go to artwork elements',
  'ไปหน้าตรวจแบบ':'Go to review',
  'ตรวจแบบและส่งออก':'Review and export',
  'ข้อมูลลูกค้า':'Customer information',
  'จำนวน':'Quantity',
  'สีสกรีน':'Print ink',
  'ตัวด้าม':'Barrel',
  'สีด้าม':'Barrel colour',
  'บันทึก':'Save',
  'ดาวน์โหลด':'Download',
  'แก้ไข':'Edit',
  'ดูทีละสี':'View one colour',
  'พื้นที่พิมพ์ (1:1)':'Print area (1:1)',
  'กรอบปลอดภัย':'Safe area',
  'ขนาดและตำแหน่งงานพิมพ์':'Print size and placement',
  'Proof / ไฟล์ผลิต':'Proof / Production files',
  'ดูตัวอย่าง':'Preview',
  'เลือกแบรนด์':'Select brand',
  'แบรนด์บนหัวเอกสาร':'Document header brand',
  'ตรวจแบบก่อนส่ง':'Review before sending',
  'ออกแบบบนสินค้า':'Design on product',
  'งาน Artwork ของฉัน':'My artwork jobs',
  'คลังสินค้าและ Product Master':'Product Library and Product Master',
  'สถิติจากงานที่บันทึกในเบราว์เซอร์เครื่องนี้เท่านั้น':'Statistics from jobs stored on this device only',
  'สร้างงาน แก้ไข ทำซ้ำ และสำรองงานด้วย Project JSON หรือ Google Drive':'Create, edit, duplicate and back up jobs with Project JSON or Google Drive',
  'ยังไม่ได้เลือกโลโก้':'No logo selected',
  'ตรวจสอบและส่งออก':'Review and export',
};
// English fallback for secondary controls; no machine translation of technical production data.
Object.assign(extras,{
  'ข้อควรระวัง':'Important precautions',
  'งานพิมพ์รองรับสูงสุด 3 สี':'Supports up to three print inks',
  'ดูข้อกำหนดทั้งหมด':'View all requirements',
  'รุ่น :':'Model:',
  'ประเภท':'Type',
  'หัวปากกา :':'Nib:',
  'พื้นที่พิมพ์ (Print Area)':'Print area',
  'ความยาวด้าม':'Barrel length',
  'กระบวนการพิมพ์':'Printing process',
  'พื้นที่งานพิมพ์':'Artwork area',
  'หน่วยมิลลิเมตร':'Millimetres',
  'เส้นประสีน้ำเงินคือกรอบปลอดภัย · ภาพบนจอไม่ใช่ขนาดจริง 1:1':'Blue dashed line is the safe area; the screen is not physically scaled 1:1',
  'ยังไม่ได้เลือกสีด้าม':'No barrel colour selected',
  'สามารถลากตำแหน่งโลโก้ภายใน Print Area ได้':'Drag the artwork within the print area',
  'ข้อมูล Artwork':'Artwork information',
  'ขนาดแบบ (กว้าง × สูง)':'Artwork size (width × height)',
  'จำนวนสีสกรีน':'Number of print inks',
  'จัดวางอยู่ในกรอบ ไม่ใช่ผลอนุมัติผลิต':'Within the layout frame; not approved for production',
  'แชร์ขนาด ตำแหน่ง และสีหมึก':'Share artwork size, position and ink colours',
  'เปลี่ยนเฉด Ink ต่อสีด้าม':'Choose inks per barrel colour',
  'จำนวนสีพิมพ์':'Number of print inks',
  'สีด้าม (Barrel)':'Barrel colour',
  'สีสกรีน (Ink)':'Print ink',
  'รวมจำนวน':'Total quantity',
  'ด้าม':'Pieces',
  'สีตัวสินค้าเป็นภาพจำลองสำหรับทดสอบ UX ไม่ใช่รหัสสี SKU ที่ยืนยัน':'Product colours are visual mockups, not verified SKU colours',
  'ตัวอย่างเอกสาร':'Document preview',
  'ใช้โลโก้จากแบรนด์ที่เลือก':'Use the selected brand logo',
  'ตัวอย่างแบบสำหรับลูกค้า':'Customer proof',
  'รายละเอียดสั่งผลิต':'Production specifications',
  'เวกเตอร์ขนาดจริง':'Actual-size vector',
  'SVG แยกกลุ่มหมึก/สี':'SVG separated by ink group',
  'ข้อมูลสินค้าและคำสั่งงาน':'Product and order information',
  'เลือกแบรนด์และรุ่นจาก Product Master ที่จัดเก็บไว้':'Select a brand and model from Product Master',
  'เลือกแบรนด์และรุ่นจาก Product Master และระบุรายละเอียดใบสั่งงาน':'Select a brand and model from Product Master and enter the order details',
  'ข้อมูลคำสั่งงาน (Order Information)':'Order information',
  'ข้อมูลสินค้า (Product Master)':'Product Master',
  'ชื่อลูกค้า / บริษัท (Customer Name)':'Customer / company name',
  'ผู้ขอใช้บริการ (Representative)':'Representative',
  'รหัสแผนก (Department Code)':'Department Code',
  'รหัสแผนก':'Department Code',
  'ผู้ขอใช้บริการ':'Requester',
  'ระบุรหัสแผนก':'Enter department code',
  'เลขที่ใบสั่งซื้อ (P.O. Number)':'P.O. number',
  'เลขอ้างอิง (EXT. / Reference)':'EXT. / Reference',
  'แบรนด์สินค้า (Brand)':'Product brand',
  'รุ่นปากกา (Model)':'Pen model',
  'เลือกรุ่นปากกา':'Select a pen model',
  'ยังไม่มีสินค้าในแบรนด์นี้':'No products for this brand',
  'ข้อมูลสเปกสินค้า (Auto-filled)':'Product specifications (Auto-filled)',
  'ระบบการพิมพ์':'Printing process',
  'พื้นที่อ้างอิงสำหรับจัดแบบ':'Reference layout area',
  'Engraving: ขนาดตัวอย่างเท่านั้น ต้องให้โรงงานยืนยันสเปก':'Engraving: layout reference only; factory specifications are pending',
  'Engraving ไม่ใช้หมึก เลือกเฉพาะสีด้ามและจำนวน':'Engraving uses no ink. Select barrel colours and quantities only',
  'เทคนิคการผลิต':'Production method',
  'ไม่ใช้หมึก':'No ink',
  'รอยืนยันสเปกโรงงาน':'Factory specifications pending',
  'โปรไฟล์ / เข้าสู่ระบบ':'Profile / Sign in',
  'ใช้งานแบบ Guest':'Guest workspace',
  'โปรไฟล์':'Profile',
  'บัญชี Google':'Google account',
  'ตอนนี้ใช้งานแบบ Guest':'You are currently a guest',
  'เข้าสู่ระบบด้วย Google':'Sign in with Google',
  'ออกจากโปรไฟล์':'Sign out of profile',
  'กลับไปจัดแบบ':'Back to artwork',
  'ตั้งค่า Google OAuth Client ID':'Set up the Google OAuth Client ID',

  'พื้นที่สกรีน':'Print area',
  'ความยาวปากกา':'Pen length',
  'เลือกรุ่นเพื่อดูสเปกสินค้า':'Select a model to view its specifications',
  'พิมพ์ชื่อลูกค้า หรือชื่อบริษัท':'Enter a customer or company name',
  'ระบุชื่อผู้ขอใช้บริการ':'Enter the representative’s name',
  'PO / เลขที่ใบสั่งซื้อ':'PO / purchase order number',
  'ประเภทหัวปากกา':'Nib type',
  'แบรนด์นี้ยังไม่มี Product Master กรุณาเพิ่มที่หน้าคลังสินค้า / Admin ก่อน':'No Product Master for this brand; add a product in Admin first',
  'ไปเพิ่มสินค้า':'Add product',
  'Print Area ตาม Product Master':'Print area from Product Master',
  'ข้อความที่จะพิมพ์':'Text to print',
  'ช่องไฟตัวอักษร (% ของขนาดฟอนต์)':'Letter spacing (% of font size)',
  'เลือกฟอนต์และน้ำหนัก':'Choose font and weight',
  'แปลงข้อความเป็นเส้นเวกเตอร์':'Convert text to vector outlines',
  'สีด้าม / สีสกรีน':'Barrel colors / Print inks',
  'จัดแบบพิมพ์':'Prepare print layout',
  'แบรนด์บนเอกสาร':'Document brand',
  'ยังไม่เลือกแบรนด์เอกสาร':'No document brand selected',
  'รุ่นปากกา':'Pen model',
  'เปลี่ยนรุ่น':'Change model',
  'สีด้ามที่แสดง':'Displayed barrel colour',
  'รูปแบบงานพิมพ์':'Artwork mode',
  'องค์ประกอบบนด้าม':'Artwork elements',
  'ตำแหน่งแบบ':'Artwork placement',
  'ไฟล์ผลิต':'Production files',
  'เลือกสีด้าม':'Select barrel colours',
  'อ่านและรับทราบข้อควรระวังทั้งหมดก่อนการ Export':'Read and acknowledge all precautions before exporting',
  'ยืนยันว่าลูกค้าอนุมัติ Artwork Revision แล้ว':'Confirm the customer approved this artwork revision',
  'ช่องนี้เป็นการบันทึกสถานะโดย Sales ไม่ใช่ลายเซ็นดิจิทัลหรือการอนุมัติจากโรงงาน':'This is a Sales record, not a digital signature or factory approval',
  'Customer Proof ส่งได้ก่อนการอนุมัติ ส่วนไฟล์ผลิตจะปลดล็อกเมื่อผ่านเงื่อนไข':'Customer proof can be sent before approval; production export is gated by preflight checks',
  'เปิดเอกสาร A4 เพื่อ Print / Save as PDF':'Open A4 document to print or save as PDF',
  'รายการสี ขนาด และข้อควรระวัง':'Colours, dimensions and precautions',
  'ไฟล์เวกเตอร์ตามหน่วย mm':'Physical-size vector in mm',
  'Artwork แยกกลุ่มสีหมึก (สำหรับ Prepress)':'Artwork separated by ink groups (for Prepress)',
  'ย้อนกลับ':'Back',
  'ข้อมูลบันทึกในเบราว์เซอร์ (Local)':'Stored in this browser (local)',
  'บันทึกในเบราว์เซอร์นี้':'Saved in this browser',
  'แบรนด์ที่รองรับ':'Supported brands',
  'ลูกค้า / สินค้า':'Customer / product',
  'สถานะ':'Status',
  'แก้ไขล่าสุด':'Last updated',
  'จัดการ':'Manage',
  'เปิด':'Open',
  'บันทึก Client ID':'Save Client ID',
  'ออกจาก Drive':'Disconnect Drive',
  '☁ Save งานปัจจุบันไป Drive':'Save current job to Drive',
  '↻ ค้นหาไฟล์งานบน Drive':'Find jobs on Drive',
  'เชื่อมต่อบัญชีแล้วกดค้นหาเพื่อเรียกงานเดิมข้ามเครื่อง':'Connect your account to find jobs saved from another device',
  'เพิ่ม Product Master':'Add Product Master',
  'ประเภทสินค้า':'Product type',
  'หัวปากกา':'Nib',
  'ความยาวสินค้า (mm)':'Product length (mm)',
  'พื้นที่พิมพ์กว้าง (mm)':'Print area width (mm)',
  'พื้นที่พิมพ์สูง (mm)':'Print area height (mm)',
  'เพิ่มรูปสีสินค้า (PNG, JPG, WebP)':'Upload colour variant photos (PNG, JPG, WebP)',
  '+ เพิ่มสินค้าในคลัง Local':'+ Add product to local catalogue',
  'เลือกทำงาน':'Use this product',
  'มาตรฐานไฟล์สินค้า':'Product asset standard',
  'ตัวอย่าง:':'Example:',
  'ข้อจำกัดของ Pilot นี้':'Pilot limitations',
  'Workflow ที่แนะนำ':'Recommended workflow',
  'กลับไป Artwork Studio':'Return to Artwork Studio',
  'สิ่งที่ Sales ต้องตรวจสอบทุกครั้งก่อนส่ง Artwork ให้ลูกค้าหรือโรงงาน':'Checks Sales must complete before sending artwork to the customer or factory',
  'แบบอยู่ในกรอบปลอดภัย':'Artwork fits within the safe area',
  'ตรวจตำแหน่งแบบในกรอบ':'Check artwork placement',
  'ยังใส่แบบพิมพ์ไม่ครบ':'Artwork is incomplete',
  'ใส่โลโก้หรือข้อความให้ครบ':'Complete the logo and/or text',
  'ยังไม่ได้เลือกสีด้ามที่จะสั่ง':'No order barrel colours selected',
  'ไฟล์ยังไม่เป็นเวกเตอร์สำหรับส่งผลิต':'Artwork is not production-ready vector',
  'จำนวนสีของแบบไม่ตรงกับหมึกที่ตั้งไว้':'Artwork ink count does not match the job',
  'รอทีม Design ตรวจรายละเอียด':'Waiting for Design review',
  'รอทีม Design ยืนยันสเปกผลิต':'Waiting for Design-verified print specifications',
  'รอตรวจแบบและบันทึกการอนุมัติ':'Waiting for review and approval record',
  'ส่งออกไฟล์ผลิตเพื่อตรวจต่อได้':'Production review export is available',
  'ดูสถานะตรวจ':'View review status',
  'ไปหน้าตรวจแบบ':'Go to review',
});
const phraseIndex=new Map();
FIELDS.forEach((key,index)=>phraseIndex.set(PACKS.th[index],index));
const nativeLabel=code=>LANGUAGES.find(l=>l.code===code);
let current=(()=>{try{const saved=localStorage.getItem(KEY);return nativeLabel(saved)?saved:'th';}catch{return 'th';}})();
export function currentLanguage(){return current;}
export function changeLanguage(code){
  if(!nativeLabel(code))return false;
  current=code;
  try{localStorage.setItem(KEY,code);}catch{}
  return true;
}
export function translateLabel(source,code=current){
  if(code!=='th'&&source==='สินค้าสั่งทำ')return 'Custom products';
  if(code!=='th'&&source==='สร้าง Barcode / Carton')return 'Barcode / Carton';
  if(code==='th')return source;
  const idx=phraseIndex.get(source);
  if(idx!==undefined)return (PACKS[code]||PACKS.en)[idx]||PACKS.en[idx];
  return extras[source]||source;
}
export function languageDialog(){
  const button=l=>
    '<button type="button" class="language-option'+(l.code===current?' is-selected':'')+'" data-action="language-select" data-code="'+l.code+'" aria-pressed="'+(l.code===current)+'" lang="'+l.code+'">'+
      '<span class="language-abbr" aria-hidden="true">'+l.short+'</span>'+
      '<span class="language-flag" aria-hidden="true">'+l.flag+'</span>'+
      '<span class="language-native" dir="auto">'+l.native+'</span>'+
    '</button>';
  const aecOptions=AEC_LANGUAGES.map(code=>button(nativeLabel(code))).join('');
  const options=LANGUAGES.map(button).join('');
  return '<div class="language-overlay" data-language-overlay>'+
    '<div class="language-backdrop" data-action="language-close"></div>'+
    '<section class="language-dialog" role="dialog" aria-modal="true" aria-labelledby="language-title" aria-describedby="language-desc">'+
      '<header class="language-dialog-header">'+
        '<div><p class="language-kicker">SCCUSTOM / LANGUAGE</p>'+
        '<h2 id="language-title">Select your language <span>· เลือกภาษา</span></h2></div>'+
        '<button type="button" class="language-close" data-action="language-close" aria-label="Close language selector">×</button>'+
      '</header>'+
      '<section class="language-aec" aria-labelledby="language-aec-title">'+
        '<h3 id="language-aec-title">AEC Zone <span>· ภาษาในภูมิภาค</span></h3>'+
        '<div class="language-grid language-aec-grid">'+aecOptions+'</div>'+
      '</section>'+
      '<h3 class="language-all-title">All languages <span>· ทุกภาษา</span></h3>'+
      '<div class="language-grid" role="group" aria-label="Website languages">'+options+'</div>'+
      '<footer id="language-desc" class="language-footer">14 website languages · 14 ภาษาสำหรับหน้าเว็บ'+
        '<small>Technical terms, product names and production specifications may remain in English. / ศัพท์เทคนิคและสเปกการผลิตอาจคงภาษาอังกฤษ</small>'+
      '</footer>'+
    '</section></div>';
}
export function applyUiLanguage(root){
  if(typeof document!=='undefined'&&document.documentElement)document.documentElement.lang=current;
  if(current==='th'||!root||typeof document==='undefined'||typeof document.createTreeWalker!=='function')return;
  const walker=document.createTreeWalker(root,4);
  let node;
  while((node=walker.nextNode())){
    if(node.parentElement?.closest?.('.language-overlay,script,style,textarea,[contenteditable="true"],[data-no-translate]'))continue;
    const source=node.nodeValue.trim();
    if(!source)continue;
    const translated=translateLabel(source);
    if(translated!==source)node.nodeValue=node.nodeValue.replace(source,translated);
  }
  if(typeof root.querySelectorAll==='function'){
    for(const el of root.querySelectorAll('[aria-label],[title],[placeholder]')){
      if(el.closest?.('.language-overlay'))continue;
      for(const name of ['aria-label','title','placeholder']){
        const value=el.getAttribute(name);
        if(value&&translateLabel(value)!==value)el.setAttribute(name,translateLabel(value));
      }
    }
  }
}



