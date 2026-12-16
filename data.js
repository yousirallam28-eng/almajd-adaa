/* بيانات تجريبية — نسخة أولية للمعاينة فقط */
const TODAY = '2026-12-17';

const USERS = {
  u1: {id:'u1', name:'يسري علام', role:'president', roleLabel:'الرئيس', initial:'ي'},
  u2: {id:'u2', name:'أ. محمود عبد الرحمن', role:'manager', roleLabel:'المدير', initial:'م'},
  u3: {id:'u3', name:'أ. سعيد الشريف', role:'head', section:'kitchen', roleLabel:'مسؤول المطبخ', initial:'س'},
  u4: {id:'u4', name:'أ. كريم فؤاد', role:'head', section:'cleaning', roleLabel:'مسؤول النظافة', initial:'ك'},
  u5: {id:'u5', name:'أ. هشام منصور', role:'head', section:'teachers', roleLabel:'مسؤول أداء المعلمين', initial:'ه'},
  u6: {id:'u6', name:'الشيخ محمود عبد الله', role:'head', section:'library', roleLabel:'مسؤول مكتبة الشيوخ والكتب', initial:'ش'}
};

const SECTIONS = {
  kitchen:  {key:'kitchen',  name:'المطبخ', icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M3 11h18a9 9 0 0 1-18 0Z"/><path d="M9 7c0-1.4 1-2 1-3.4"/><path d="M14 7c0-1.4 1-2 1-3.4"/></svg>', cls:'k', head:'u3'},
  cleaning: {key:'cleaning', name:'النظافة', icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M15 3l6 6"/><path d="M18 6l-8 8"/><path d="M10 14l-1.6 6.2L14 18l-4-4Z"/><path d="M6.5 16.5l-2 4"/></svg>', cls:'c', head:'u4'},
  teachers: {key:'teachers', name:'أداء المعلمين', icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9.5 4V2.8h5V4"/><path d="M9 9h6M9 13h6M9 17h4"/></svg>', cls:'t', head:'u5'},
  library:  {key:'library',  name:'مكتبة الشيوخ والكتب', icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M4 5h5v15H4z"/><path d="M9 5h5v15H9z"/><path d="M14 6l4-1 3 14-4 1z"/><path d="M3 20h18"/></svg>', cls:'l', head:'u6'}
};
const SECTION_ORDER = ['kitchen','cleaning','teachers','library'];

const STATUS = {
  new:   {label:'جديدة', cls:'new'},
  doing: {label:'قيد التنفيذ', cls:'doing'},
  done:  {label:'خلصت', cls:'done'},
  late:  {label:'متأخرة', cls:'late'}
};

let TASKS = [
  {id:'t1', title:'تجهيز وجبة الفطور لأسبوع الامتحانات', section:'kitchen', from:'u1', to:'u3', created:'2026-12-15', due:'2026-12-18', status:'doing',
   desc:'الامتحانات تبدأ السبت، عايزين فطور خفيف وسريع لـ ٤٢٠ طالب، وماء ومشروب دافي في القاعات.',
   executor:'أم خالد — الشيف المسؤول', log:['اتبعتت من الرئيس ١٥ ديسمبر','مسؤول المطبخ بدأ التنفيذ ١٦ ديسمبر']},
  {id:'t2', title:'جرد مخزن المطبخ قبل نهاية الشهر', section:'kitchen', from:'u1', to:'u3', created:'2026-12-12', due:'2026-12-20', status:'new',
   desc:'جرد كامل للأصناف الجافة واللحوم، مع تقرير بالفروق وأسبابها.', executor:'', log:['اتبعتت من الرئيس ١٢ ديسمبر']},
  {id:'t3', title:'تنظيف قاعة المكتبة وتجهيزها للامتحانات', section:'cleaning', from:'u1', to:'u4', created:'2026-12-14', due:'2026-12-17', status:'late',
   desc:'القاعة متأخرة في خطة اليوم. عايزها جاهزة قبل بكرة الصبح، مع تصوير قبل وبعد.',
   executor:'فريق أ — ٣ عمال', log:['اتبعتت من الرئيس ١٤ ديسمبر','المسؤول وزّعها على فريق أ ١٥ ديسمبر']},
  {id:'t4', title:'متابعة غياب عمال النظافة يوم الجمعة', section:'cleaning', from:'u1', to:'u4', created:'2026-12-13', due:'2026-12-19', status:'doing',
   desc:'في ٢ غياب يوم الجمعة اللي فات، عايز تقرير بالاسماء والسبب وخطة التغطية.', executor:'', log:['اتبعتت من الرئيس ١٣ ديسمبر']},
  {id:'t5', title:'تقييم أداء معلمي خامسة أولاد لشهر ديسمبر', section:'teachers', from:'u1', to:'u5', created:'2026-12-10', due:'2026-12-22', status:'doing',
   desc:'التقييم الشهري كامل، مع مقارنة بنوفمبر وملاحظات لكل معلم ضعيف.', executor:'', log:['اتبعتت من الرئيس ١٠ ديسمبر']},
  {id:'t6', title:'مراجعة إنذارات المعلمين المفتوحة', section:'teachers', from:'u1', to:'u5', created:'2026-12-16', due:'2026-12-21', status:'new',
   desc:'في إنذارين مفتوحين من أسبوعين. عايز موقفهم وإجراء واضح لكل واحد.', executor:'', log:['اتبعتت من الرئيس ١٦ ديسمبر']},
  {id:'t7', title:'إدخال دروس كتاب الفقه المتبقية', section:'library', from:'u1', to:'u6', created:'2026-12-11', due:'2026-12-20', status:'doing',
   desc:'٢٤ درس شرح هداية المتعبد السالك — فاضل ٦ دروس مش مدخلة بأسمائها.', executor:'', log:['اتبعتت من الرئيس ١١ ديسمبر']},
  {id:'t8', title:'تقرير حضور الشيوخ لشهر ديسمبر', section:'library', from:'u1', to:'u6', created:'2026-12-08', due:'2026-12-15', status:'done',
   desc:'حضور كل شيخ وكل حلقة، مع الأعذار.', executor:'', log:['اتبعتت من الرئيس ٨ ديسمبر','خلصت ١٥ ديسمبر']},
  {id:'t9', title:'طلب شراء مستلزمات نظافة الشهر', section:'cleaning', from:'u1', to:'u4', created:'2026-12-16', due:'2026-12-23', status:'new',
   desc:'صابون ومنظفات ومساحات — بالقائمة والكميات والأسعار من موردين اتنين.', executor:'', log:['اتبعتت من الرئيس ١٦ ديسمبر']}
];

const KITCHEN = {
  mealsToday: 420, lowStock: 3, openRequests: 2, weekCost: '12,450',
  stock: [
    {item:'أرز', qty:'12 كجم', limit:'25 كجم', state:'low'},
    {item:'زيت', qty:'8 لتر', limit:'15 لتر', state:'low'},
    {item:'فراخ', qty:'40 كجم', limit:'30 كجم', state:'ok'},
    {item:'خضار', qty:'18 كجم', limit:'20 كجم', state:'near'},
    {item:'ألبان', qty:'5 لتر', limit:'10 لتر', state:'low'},
    {item:'بقوليات', qty:'26 كجم', limit:'20 كجم', state:'ok'}
  ],
  plan: [
    {day:'السبت', meal:'فول وبيض وجبن', count:420},
    {day:'الأحد', meal:'فطير ومربى', count:420},
    {day:'الاثنين', meal:'ساندوتش جبنة وخيار', count:420},
    {day:'الثلاثاء', meal:'عيش بلدي ولبنة', count:420}
  ],
  requests: [
    {no:'PR-118', item:'أرز ٥٠ كجم + زيت ٢٠ لتر', value:'4,300 ج', state:'بانتظار موافقة'},
    {no:'PR-119', item:'ألبان ومعلبات', value:'1,150 ج', state:'جاري التسعير'}
  ]
};

const CLEANING = {
  completion: 86, lateAreas: 2, workersPresent: '12 / 14', openReports: 3,
  areas: [
    {area:'فصول الدور الأول', pct:100, who:'فريق أ', state:'done'},
    {area:'فصول الدور الثاني', pct:92, who:'فريق ب', state:'doing'},
    {area:'الساحات والملعب', pct:78, who:'فريق ج', state:'doing'},
    {area:'دورات المياه', pct:95, who:'فريق أ', state:'doing'},
    {area:'المكتبة والقاعات', pct:60, who:'فريق ج', state:'late'},
    {area:'المطبخ والمخزن', pct:88, who:'فريق ب', state:'doing'}
  ],
  reports: [
    {no:'CL-31', place:'دورة مياه الدور الثاني', text:'تسريب مياه — محتاج سباك', state:'مفتوح'},
    {no:'CL-32', place:'سلم الدور الأول', text:'لمبة محروقة', state:'مفتوح'},
    {no:'CL-33', place:'ساحة الملعب', text:'قمامة متراكمة بعد الفسحة', state:'اتحل'}
  ]
};

const TEACHERS = {
  total: 32, avg: 8.4, evalsWeek: 64, warnings: 2,
  top: [
    {name:'الشيخ أحمد سيد', cls:'خامسة أولاد', score:9.4, trend:'+0.3'},
    {name:'الشيخ عبد الرحمن حسن', cls:'رابعة بنات', score:9.1, trend:'+0.1'},
    {name:'الشيخ محمود عبد الله', cls:'ثانية أولاد', score:8.9, trend:'0.0'}
  ],
  watch: [
    {name:'الشيخ كريم مصطفى', cls:'ثالثة بنات', score:6.2, trend:'-0.4'},
    {name:'الشيخ طه إبراهيم', cls:'أولى شرعي', score:6.8, trend:'-0.2'}
  ],
  criteria: [
    {name:'الالتزام بالحضور', pct:94},
    {name:'جودة التسميع والمتابعة', pct:87},
    {name:'التعامل مع الطلاب', pct:82},
    {name:'تسليم التقارير', pct:78}
  ]
};

const LIBRARY = {
  sheikhs: 6, books: 14, lessons: 182, done: 127,
  list: [
    {name:'الشيخ محمود عبد الله', subject:'الفقه', books:3, lessons:48, done:34},
    {name:'الشيخ هداية', subject:'شرح هداية المتعبد السالك', books:1, lessons:24, done:18},
    {name:'الشيخ أحمد سيد', subject:'التفسير', books:2, lessons:30, done:12},
    {name:'الشيخ عبد الرحمن حسن', subject:'الحديث', books:2, lessons:26, done:21}
  ]
};

const ACTIVITY = [
  {at:'اليوم ٩:٤٠ ص', text:'مسؤول المطبخ بدأ تنفيذ «تجهيز وجبة الفطور لأسبوع الامتحانات»', sec:'kitchen'},
  {at:'اليوم ٨:١٥ ص', text:'مسؤول النظافة سجّل ١٢ حاضر من ١٤ عامل', sec:'cleaning'},
  {at:'أمس ٦:٣٠ م', text:'مسؤول أداء المعلمين سلّم تقييم ١٨ معلم لشهر ديسمبر', sec:'teachers'},
  {at:'أمس ٤:١٠ م', text:'مسؤول المكتبة أضاف ٣ دروس لكتاب شرح هداية', sec:'library'},
  {at:'أمس ٢:٠٥ م', text:'الرئيس بعت مهمة جديدة لمسؤول النظافة: طلب شراء مستلزمات الشهر', sec:'cleaning'}
];

/* ===== تعديلات نموذج الأدوار (١٧ ديسمبر) ===== */
SECTIONS.general = {key:'general', name:'إدارة عامة', icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M3 20h18"/><path d="M5 20V10l7-5 7 5v10"/><path d="M9 20v-6h6v6"/></svg>', cls:''};
SECTIONS.general.head = 'u2';

/* مهمة من المدير لمسؤول قسم، ومهمة من الرئيس للمدير */
TASKS.push(
  {id:'t10', title:'مراجعة فاتورة مورد الخضار', section:'kitchen', from:'u2', to:'u3', created:'2026-12-16', due:'2026-12-19', status:'doing',
   desc:'الفاتورة أعلى من الشهر اللي فات بـ ١٨٪. راجع الكميات والأسعار وابعتلي ملاحظاتك.',
   executor:'', log:['اتبعتت من المدير ١٦ ديسمبر']},
  {id:'t11', title:'تجهيز خطة الامتحانات النهائية', section:'general', from:'u1', to:'u2', created:'2026-12-15', due:'2026-12-22', status:'doing',
   desc:'جدول الامتحانات، توزيع القاعات، وتغطية العمال والوجبات. عايز الخطة كاملة قبل ٢٢.',
   executor:'', log:['اتبعتت من الرئيس ١٥ ديسمبر']}
);

const REPORTS = [
  {id:'r1', title:'تقرير المطبخ — ديسمبر ٢٠٢٦', sections:['kitchen'], from:'u2', to:'u1',
   created:'2026-12-16', period:'ديسمبر ٢٠٢٦', status:'مرسل',
   note:'المخزون ناقص في ٣ أصناف أساسية (أرز، زيت، ألبان). طلب الشراء PR-118 مستني موافقة من ١٤ ديسمبر، ولو اتأخر أكتر من كده الفطور هيقع. تكلفة الأسبوع ١٢٬٤٥٠ ج، أعلى ٦٪ من الأسبوع اللي فات بسبب ارتفاع سعر الفراخ.',
   file:'تقرير-المطبخ-ديسمبر-2026.xlsx'},
  {id:'r2', title:'تقرير النظافة وأداء المعلمين — نوفمبر وديسمبر', sections:['cleaning','teachers'], from:'u2', to:'u1',
   created:'2026-12-14', period:'نوفمبر – ديسمبر ٢٠٢٦', status:'مقروء',
   note:'النظافة: نسبة الإنجاز ٨٦٪، ومنطقتين متأخرتين (المكتبة والساحات) بسبب غياب عاملين يوم الجمعة. أداء المعلمين: المتوسط ٨٫٤ من ١٠، وفيه معلمين اتنين تحت ٧ محتاجين خطة تحسين قبل نهاية الشهر.',
   file:'تقرير-النظافة-والمعلمين.xlsx'}
];
