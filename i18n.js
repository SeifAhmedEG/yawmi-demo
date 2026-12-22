/* Yawmi i18n: Arabic is the source/default language. English is a lookup by Arabic string (fragments included).
   The language is stored under its own key; changing it reloads the page. Task data is never translated or changed. */
(function () {
  var LKEY = 'yawmi.lang';
  var lang = 'ar';
  try { if (localStorage.getItem(LKEY) === 'en') lang = 'en'; } catch (e) {}
  var EN = {
    'الأحد': 'Sunday', 'الاثنين': 'Monday', 'الثلاثاء': 'Tuesday', 'الأربعاء': 'Wednesday', 'الخميس': 'Thursday', 'الجمعة': 'Friday', 'السبت': 'Saturday',
    'عالية': 'High', 'متوسطة': 'Medium', 'منخفضة': 'Low',
    'عمل': 'Work', 'دراسة': 'Study', 'صحة': 'Health', 'بيت': 'Home', 'شخصي': 'Personal',
    'تم نقل ': 'Moved ', ' مهمة غير منتهية من الأيام السابقة لليوم': ' unfinished task(s) from previous days to today',
    'يوم جديد: تم نقل ': 'New day: moved ', ' مهمة غير منتهية لليوم': ' unfinished task(s) to today',
    'تعذر الحفظ على الجهاز': 'Could not save on this device', 'تعذر حفظ الإعدادات': 'Could not save settings',
    'النهارده': 'Today', 'خلصت ': 'Done ', ' من ': ' of ', 'مفيش مهام': 'No tasks',
    'الجاية: ': 'Next: ', ' الساعة ': ' at ', 'سلسلة ': 'Streak: ', ' يوم متتالي': ' days in a row',
    'تم: ': 'Done: ', 'تنبيه ': 'Alert ', 'وقت المهمة': 'at task time', 'قبلها ': 'before ', ' د': ' min',
    'كل يوم': 'Every day', 'أولوية ': 'Priority: ', 'تعارض في الوقت': 'Time conflict',
    'تعديل': 'Edit', 'حذف': 'Delete', 'تعديل المهمة': 'Edit task', 'مهمة جديدة': 'New task',
    'الفجر': 'Fajr', 'الشروق': 'Sunrise', 'الظهر': 'Dhuhr', 'العصر': 'Asr', 'المغرب': 'Maghrib', 'العشاء': 'Isha',
    'أذكار الصباح': 'Morning adhkar', 'أذكار المساء': 'Evening adhkar', 'أذكار النوم': 'Sleep adhkar',
    'م': 'PM', 'ص': 'AM', 'الساعة': 'Hour', 'الدقيقة': 'Minute', 'ص/م': 'AM/PM',
    'موقع يدوي': 'Manual location', 'غير متاح': 'Not available', 'المنطقة الزمنية': 'Time zone',
    '. بعض المواقيت غير متاحة لخط العرض ده (الشمس مش بتوصل للزاوية المطلوبة).': '. Some times are not available at this latitude (the sun does not reach the required angle).',
    ' + الإعدادات': ' + settings', 'صلاة ': 'Prayer: ', 'دخل وقت ': 'It is time for ', ' بتوقيت ': ' in ', '، بالحساب)': ', calculated)',
    'الوقت اللي حددته: ': 'The time you set: ', 'الموقع: ': 'Location: ', ')، من غير GPS.': '), no GPS used.',
    'اختار مدينتك الأول.': 'Choose your city first.', 'اختار المدينة عشان تظهر المواقيت.': 'Choose a city to see prayer times.',
    'المواقيت مش متاحة لخط العرض ده بالطريقة المختارة.': 'Times are not available at this latitude with the chosen method.',
    'محسوبة على الجهاز بطريقة: ': 'Calculated on your device using: ',
    '. ممكن تختلف دقيقة أو اتنين عن جدول مسجدك، راجعها.': '. They may differ by a minute or two from your mosque timetable, so check them.',
    'اختار مدينتك عشان تظهر القبلة.': 'Choose your city to see the qibla.', 'القبلة: ': 'Qibla: ', '° من الشمال (': '° from north (',
    'تبعد حوالي ': 'About ', ' كم عن الكعبة. محسوبة بالدايرة العظمى، بالشمال الجغرافي. تنبيه: بوصلة الموبايل بتقرا الشمال المغناطيسي، والفرق عن الجغرافي بيختلف حسب المكان ومش بيتحسب هنا، فاعتبرها تقريبية.':
      ' km from the Kaaba. Great-circle distance, measured from true north. Note: a phone compass reads magnetic north, and the difference from true north depends on where you are and is not corrected here, so treat it as approximate.',
    'شغّل البوصلة': 'Start compass', 'إيقاف البوصلة': 'Stop compass', 'بحاول أقرا حساس البوصلة...': 'Trying to read the compass sensor...',
    'اتجاهك ': 'Your heading ', 'إنت ناحية القبلة': 'You are facing the qibla', 'لف ': 'Turn ', 'يمين ': 'right ', 'شمال ': 'left ',
    ' · القراءة بالشمال المغناطيسي، وممكن يبقى فرق بضع درجات. عاير الموبايل بحركة 8 وابعد عن المعادن.': ' · Reading is from magnetic north and may be off by a few degrees. Calibrate the phone with a figure-8 motion and keep away from metal.',
    'جهازك مش بيدّي قراءة بوصلة (مفيش حساس أو الإذن مقفول). اتجاه القبلة بالدرجات فوق يفضل صح.': 'Your device gives no compass reading (no sensor, or permission is off). The qibla angle above is still valid.',
    'إذن الحساس مرفوض.': 'Sensor permission denied.', 'جهازك مش بيدّي قراءة بوصلة.': 'Your device gives no compass reading.',
    'اختار المدينة...': 'Choose a city...', 'مكان تاني (إحداثيات)': 'Another place (coordinates)',
    'التذكيرات بتشتغل في تطبيق الأندرويد بس': 'Reminders only work in the Android app', 'تعذر ضبط التذكيرات': 'Could not set reminders',
    'الإشعارات مقفولة من إعدادات الموبايل': 'Notifications are off in phone settings',
    'تذكيرات جاهزة: ': 'Reminders armed: ', ' لحد ': ' until ', '، افتح التطبيق قبلها عشان تتجدد': ', open the app before then to renew them', ' (ممكن تتأخر دقايق)': ' (may be a few minutes late)',
    'دلوقتي: ': 'Now: ', 'الساعة ': 'At ', ' (بعد ': ' (in ', ' دقيقة)': ' min)',
    'ابدأ': 'Start', 'إيقاف مؤقت': 'Pause', 'خلصت جلسة التركيز، خد استراحة 5 دقائق': 'Focus session finished, take a 5 minute break',
    'حذف "': 'Delete "', '" وكل تكراراتها؟': '" and all its repeats?', '"؟': '"?',
    'اتوقف التكرار. المهمة تفضل ظاهرة النهارده بس.': 'Repeat stopped. The task stays visible for today only.',
    'الاستيراد هيستبدل المهام الحالية (': 'Import will replace the current tasks (', ') بـ ': ') with ', ' مهمة. تكمل؟': ' tasks. Continue?',
    'اتلغى الاستيراد، مهامك زي ما هي': 'Import cancelled, your tasks are unchanged', 'تم استيراد ': 'Imported ', ' مهمة': ' task(s)',
    ' (تجاهلت ': ' (skipped ', ' غير صالحة)': ' invalid)',
    // core.js errors
    'اكتب عنوان المهمة': 'Enter a task title', 'العنوان طويل (أقصى 120 حرف)': 'Title is too long (max 120 characters)', 'التاريخ غير صحيح': 'Invalid date',
    'وقت البداية غير صحيح': 'Invalid start time', 'وقت النهاية غير صحيح': 'Invalid end time', 'حدد وقت البداية قبل النهاية': 'Set a start time before the end time',
    'النهاية لازم تكون بعد البداية': 'End must be after start', 'وقت التذكير غير صحيح': 'Invalid reminder time', 'حدد وقت البداية عشان التذكير يشتغل': 'Set a start time so the reminder works',
    'الملف غير صالح': 'Invalid file',
    // prayer methods, compass
    'الهيئة المصرية العامة للمساحة': 'Egyptian General Authority of Survey', 'رابطة العالم الإسلامي': 'Muslim World League', 'أم القرى (مكة)': 'Umm al-Qura (Makkah)',
    'جامعة العلوم الإسلامية، كراتشي': 'University of Islamic Sciences, Karachi', 'أمريكا الشمالية (ISNA)': 'North America (ISNA)',
    'شمال': 'North', 'شمال شرق': 'North-east', 'شرق': 'East', 'جنوب شرق': 'South-east', 'جنوب': 'South', 'جنوب غرب': 'South-west', 'غرب': 'West', 'شمال غرب': 'North-west',
    // cities
    'القاهرة': 'Cairo', 'الجيزة': 'Giza', 'الإسكندرية': 'Alexandria', 'المنصورة': 'Mansoura', 'طنطا': 'Tanta', 'الزقازيق': 'Zagazig', 'بنها': 'Benha', 'دمنهور': 'Damanhur',
    'الإسماعيلية': 'Ismailia', 'بورسعيد': 'Port Said', 'السويس': 'Suez', 'الفيوم': 'Fayoum', 'بني سويف': 'Beni Suef', 'المنيا': 'Minya', 'أسيوط': 'Asyut', 'سوهاج': 'Sohag',
    'قنا': 'Qena', 'الأقصر': 'Luxor', 'أسوان': 'Aswan', 'الغردقة': 'Hurghada', 'شرم الشيخ': 'Sharm El Sheikh', 'مرسى مطروح': 'Marsa Matruh', 'مكة المكرمة': 'Makkah',
    'المدينة المنورة': 'Madinah', 'الرياض': 'Riyadh', 'جدة': 'Jeddah', 'الدمام': 'Dammam', 'دبي': 'Dubai', 'أبو ظبي': 'Abu Dhabi', 'الدوحة': 'Doha', 'الكويت': 'Kuwait City',
    'المنامة': 'Manama', 'مسقط': 'Muscat', 'عمّان': 'Amman', 'القدس': 'Jerusalem', 'بيروت': 'Beirut', 'دمشق': 'Damascus', 'بغداد': 'Baghdad', 'طرابلس (ليبيا)': 'Tripoli (Libya)',
    'تونس': 'Tunis', 'الجزائر': 'Algiers', 'الدار البيضاء': 'Casablanca', 'الخرطوم': 'Khartoum', 'صنعاء': 'Sanaa', 'إسطنبول': 'Istanbul', 'لندن': 'London', 'باريس': 'Paris',
    'برلين': 'Berlin', 'نيويورك': 'New York', 'تورنتو': 'Toronto', 'لوس أنجلوس': 'Los Angeles', 'كراتشي': 'Karachi', 'دكا': 'Dhaka', 'كوالالمبور': 'Kuala Lumpur',
    'جاكرتا': 'Jakarta', 'سيدني': 'Sydney',
    // static HTML
    'يومي - نظّم يومك': 'Yawmi - organize your day', 'اليوم السابق': 'Previous day', 'اليوم التالي': 'Next day',
    'يومك فاضي. ضيف أول مهمة بالزر +': 'Your day is empty. Add your first task with the + button.', 'تركيز': 'Focus', 'إعادة': 'Reset',
    'إضافات اختيارية': 'Optional add-ons', 'كلها مقفولة لحد ما تفعّلها. كل الحسابات على موبايلك من غير إنترنت.': 'All off until you turn them on. Everything is calculated on your phone, with no internet.',
    'مواقيت الصلاة': 'Prayer times', 'تنبيهات الأذكار': 'Adhkar alerts', 'القبلة والبوصلة': 'Qibla and compass', 'المدينة': 'City', 'خط العرض': 'Latitude', 'خط الطول': 'Longitude',
    'طريقة الحساب': 'Calculation method', 'العصر ': 'Asr', 'الجمهور (ظل المثل)': 'Standard (shadow = 1x)', 'الحنفي (ظل المثلين)': 'Hanafi (shadow = 2x)',
    'تنبيه باسم الذكر في الوقت اللي تحدده. من غير نصوص، والمواعيد اختيارك.': 'An alert with the name of the dhikr at the time you choose. No texts included, and the times are up to you.',
    'شكل الوقت': 'Time format', '12 ساعة (ص/م)': '12-hour (AM/PM)', '24 ساعة': '24-hour', 'تصدير نسخة احتياطية': 'Export backup', 'استيراد': 'Import',
    'مهمة جديدة ': 'New task', 'العنوان': 'Title', 'التاريخ': 'Date', 'من': 'From', 'إلى': 'To', 'فكّرني': 'Remind me', 'التكرار': 'Repeat',
    'بدون تذكير': 'No reminder', 'في وقت المهمة': 'At task time', 'قبلها 5 دقايق': '5 minutes before', 'قبلها 10 دقايق': '10 minutes before', 'قبلها 30 دقيقة': '30 minutes before', 'قبلها ساعة': '1 hour before',
    'مرة واحدة': 'Once', 'إيقاف التكرار بعد اليوم ده': 'Stop repeating after today', 'الأولوية': 'Priority', 'التصنيف': 'Category', 'ملاحظة': 'Note', 'حفظ': 'Save', 'إلغاء': 'Cancel'
  };
  EN['العصر'] = 'Asr';
  EN['مهمة جديدة'] = 'New task';
  function t(s) { return lang === 'en' && typeof s === 'string' && Object.prototype.hasOwnProperty.call(EN, s) ? EN[s] : s; }
  var SKIP = { list: 1, timesTbl: 1, adhkarRows: 1 };
  function applyStatic() {
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
    if (lang !== 'en') return;
    document.title = t(document.title);
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n, nodes = [];
    while ((n = w.nextNode())) nodes.push(n);
    nodes.forEach(function (x) {
      for (var p = x.parentNode; p; p = p.parentNode) if (p.id && SKIP[p.id]) return;
      var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(x.nodeValue);
      if (m[2] && /[\u0600-\u06FF]/.test(m[2])) x.nodeValue = m[1] + t(m[2]) + m[3];
    });
    Array.prototype.forEach.call(document.querySelectorAll('[aria-label],[placeholder]'), function (e) {
      if (e.hasAttribute('aria-label')) e.setAttribute('aria-label', t(e.getAttribute('aria-label')));
    });
    var pv = document.getElementById('prev'), nx = document.getElementById('next');
    if (pv) pv.textContent = '\u2039'; if (nx) nx.textContent = '\u203A';
  }
  function setLang(l) { try { localStorage.setItem(LKEY, l === 'en' ? 'en' : 'ar'); } catch (e) {} location.reload(); }
  window.YawmiI18n = { t: t, lang: function () { return lang; }, setLang: setLang, applyStatic: applyStatic };
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
})();
