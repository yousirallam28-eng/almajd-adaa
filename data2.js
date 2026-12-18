/* هياكل الأقسام التشغيلية — معايير ومسمّيات بس، من غير أي أسماء أو تقييمات.
   كل بيانات العاملين والتقييمات والإنذارات بتيجي من قاعدة البيانات. */

const CRIT = {
  teachers: [
    {k:'teaching', label:'الكفاءة التعليمية وجودة التدريس'},
    {k:'classroom', label:'إدارة الحلقة وضبط الطلاب'},
    {k:'goals', label:'تحقيق الأهداف التعليمية اليومية'},
    {k:'discipline', label:'الانضباط والالتزام'},
    {k:'respect', label:'حسن التعامل والأدب مع الطلاب'},
    {k:'rolemodel', label:'التأثير التربوي والقدوة الحسنة'},
    {k:'growth', label:'تطوير النفس والتعلم المستمر'}
  ],
  kitchen: [
    {k:'quality', label:'جودة إعداد الطعام والالتزام بالوصفة'},
    {k:'foodSafety', label:'الالتزام بسلامة الغذاء والتخزين'},
    {k:'hygiene', label:'النظافة الشخصية ونظافة منطقة العمل'},
    {k:'speed', label:'سرعة الإنجاز وتنظيم وقت العمل'},
    {k:'equipment', label:'المحافظة على الأدوات وتقليل الهدر'},
    {k:'discipline', label:'الانضباط والالتزام بالدوام'},
    {k:'teamwork', label:'التعاون مع فريق العمل وحسن التعامل'}
  ],
  cleaning: [
    {k:'quality', label:'جودة التنظيف والالتزام بالمعايير'},
    {k:'hygiene', label:'النظافة الشخصية ونظافة منطقة العمل'},
    {k:'foodSafety', label:'الالتزام بمواد التنظيف وسلامة استخدامها'},
    {k:'speed', label:'سرعة الإنجاز وتنظيم وقت العمل'},
    {k:'equipment', label:'المحافظة على أدوات ومعدات النظافة'},
    {k:'discipline', label:'الانضباط والالتزام بالدوام'},
    {k:'teamwork', label:'التعاون مع فريق العمل وحسن التعامل'}
  ]
};


const OPS = {
  teachers: {key:'teachers', title:'أداء المعلمين', unit:'المعلم', unitPlural:'المعلمون', icon:'📋',
    staff: [], evals: [], warnings: [], directives: []},
  kitchen:  {key:'kitchen',  title:'المطبخ', unit:'العامل', unitPlural:'العاملون', icon:'🍲',
    staff: [], evals: [], warnings: [], directives: []},
  cleaning: {key:'cleaning', title:'النظافة', unit:'العامل', unitPlural:'العاملون', icon:'🧹',
    staff: [], evals: [], warnings: [], directives: []}
};

const MY_SECTIONS = ['المطبخ','النظافة','المعلمين','المكتبة','الماليات','أخرى'];
const TASK_STATE = {
  red:   {label:'لم تُنجز', cls:'late'},
  review:{label:'للمراجعة', cls:'doing'},
  green: {label:'معتمدة', cls:'done'}
};
const GOALS = [];          /* من جدول goals */
const SHEIKHS = [];        /* من جدول sheikhs */
