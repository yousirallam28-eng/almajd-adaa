/* بيانات أساسية — هيكل فاضي ومحايد.
   ممنوع أي أسماء أو أدوار أو بيانات أشخاص هنا: كل البيانات الحقيقية بتيجي من قاعدة البيانات بعد الدخول.
   الملف ده بس بيعرّف الأقسام والهياكل عشان أول رسم للصفحة ما يتكسرش. */
const TODAY = new Date().toISOString().slice(0,10);

const USERS = {};          /* بتتملى من جدول profiles بعد الدخول */

const SECTIONS = {
  kitchen:  {key:'kitchen',  name:'المطبخ', icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M3 11h18a9 9 0 0 1-18 0Z"/><path d="M9 7c0-1.4 1-2 1-3.4"/><path d="M14 7c0-1.4 1-2 1-3.4"/></svg>', cls:'k', head:'u3'},
  cleaning: {key:'cleaning', name:'النظافة', icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M15 3l6 6"/><path d="M18 6l-8 8"/><path d="M10 14l-1.6 6.2L14 18l-4-4Z"/><path d="M6.5 16.5l-2 4"/></svg>', cls:'c', head:'u4'},
  teachers: {key:'teachers', name:'أداء المعلمين', icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9.5 4V2.8h5V4"/><path d="M9 9h6M9 13h6M9 17h4"/></svg>', cls:'t', head:'u5'},
  library:  {key:'library',  name:'مكتبة الشيوخ والكتب', icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M4 5h5v15H4z"/><path d="M9 5h5v15H9z"/><path d="M14 6l4-1 3 14-4 1z"/><path d="M3 20h18"/></svg>', cls:'l', head:'u6'}
};

SECTIONS.general = {key:'general', name:'إدارة عامة', icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M3 20h18"/><path d="M5 20V10l7-5 7 5v10"/><path d="M9 20v-6h6v6"/></svg>', cls:''};
SECTIONS.general.head = null;

const SECTION_ORDER = ['kitchen','cleaning','teachers','library'];

const STATUS = {
  new:    {label:'جديدة', cls:'new'},
  doing:  {label:'قيد التنفيذ', cls:'doing'},
  review: {label:'تنتظر تأكيد الإنجاز', cls:'doing'},
  done:   {label:'مكتملة ومعتمدة', cls:'done'},
  late:   {label:'متأخرة', cls:'late'}
};

let TASKS = [];            /* من جدول tasks */
const REPORTS = [];        /* من جدول reports */
