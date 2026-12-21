/**
 * KOZO Games (كوزو جيمز) — Editorial Game Guides & Winning Tips (All 21 Games)
 * Rich bilingual (Arabic & English) gameplay descriptions, rules, and tips
 * displayed on the main portal and inside the game modal for SEO & AdSense value.
 */

const GAME_GUIDES = {
  'snake': {
    ar: {
      concept: 'نسخة عصرية سلسة بسرعة 60 إطاراً في الثانية من لعبة الثعبان الكلاسيكية؛ تتحكم بأفعى خضراء تجمع التفاح الأحمر داخل الحلبة لتزداد طولاً ونقاطاً.',
      howToPlay: 'استخدم أسهم الكيبورد أو WASD أو السحب على شاشة الهاتف لتغيير الاتجاه، وتجنب الاصطدام بجدران الحلبة أو بجسم الأفعى أو بالقنابل التي تظهر في المراحل المتقدمة.',
      tips: 'اتبع مساراً متعرجاً بمحاذاة الجدران بدلاً من الدوران المفاجئ، وراقب ظهور القنابل بجانب التفاح قبل الاندفاع بسرعة.'
    },
    en: {
      concept: 'A silky 60fps remake of the timeless Snake arcade classic where you steer an emerald serpent to eat crisp red apples inside the arena.',
      howToPlay: 'Use Arrow Keys, WASD, or touch swipes to steer. Eat apples to grow longer and build your high score while avoiding walls, self-collisions, and bombs in advanced levels.',
      tips: 'Follow perimeter loops near the arena walls instead of sharp zigzags in the center, and scan nearby tiles for bombs before charging toward apples.'
    }
  },
  '2048': {
    ar: {
      concept: 'لعبة محاكاة زراعية ثلاثية الأبعاد (3D Low-Poly) تقود فيها جرار الحصاد عبر حقول القمح والذرة والطماطم والقرع لبناء مزرعتك وتوسيع أراضيك.',
      howToPlay: 'حرّك الجرار بمفاتيح WASD/الأسهم أو بعصا التحكم باللمس لقص المحاصيل الناضجة، ثم اتجه لمنطقة البيع عند الصومعة لتحويل الحمولة إلى عملات وخبرة وترقية الجرار.',
      tips: 'استثمر عملاتك مبكراً في توسيع سعة الشحن وعرض شفرة الحصاد، وافتح الحقول الأعلى قيمة واستعن بطائرات المساعدة الآلية لمضاعفة أرباحك.'
    },
    en: {
      concept: 'A vibrant 3D low-poly farming simulator where you drive a classic red harvester across wheat, sweet corn, tomato, and pumpkin fields.',
      howToPlay: 'Steer with WASD, Arrow Keys, or the on-screen virtual joystick to reap mature crop tiles, drive into the Barn Silo Sell Zone for coins and XP, and buy machine upgrades.',
      tips: 'Prioritize Cargo Capacity and Blade Width upgrades early, unlock higher-value corn and pumpkin plots quickly, and deploy automated helper drones.'
    }
  },
  'flappy-bird': {
    ar: {
      concept: 'مغامرة طيران سريعة داخل غابة خضراء تمرّ فيها بكرتك عبر جذوع الأشجار المفتوحة على مراحل متزايدة الطول.',
      howToPlay: 'اضغط باستمرار أو انقر على الشاشة أو مفتاح المسافة لرفع الكرة والحفاظ على توازنها عبر فتحات الأشجار، واحرص على تجاوز علم منتصف المرحلة.',
      tips: 'حافظ على نقرات خفيفة ومتقاربة بدلاً من القفزات العالية، وعند اجتياز علم المنتصف يُحفظ تقدمك تلقائياً لتبدأ منه إذا خسرت.'
    },
    en: {
      concept: 'A forest precision flight challenge where you guide your ball through open gaps between wooden forest trees across escalating stages.',
      howToPlay: 'Tap the screen or press Space / Up Arrow gently to keep your ball hovering safely between gaps and collect coins per cleared stage to unlock 15 ball skins.',
      tips: 'Use short rhythmic taps rather than panic clicks, stay centered entering each tree opening, and aim for the mid-stage checkpoint flag.'
    }
  },
  'tetris': {
    ar: {
      concept: 'لعبة ترتيب المكعبات الكريستالية المتساقطة بسرعة متصاعدة؛ تتحدى سرعة البديهة في إغلاق الصفوف الكاملة وتفجير السلاسل المتتالية.',
      howToPlay: 'حرّك القطع يميناً ويساراً، دوّرها بالسهم العلوي، واستخدم الإسقاط السريع بالمسافة وزر الاحتفاظ (Hold) لتبديل القطعة الحالية عند الحاجة.',
      tips: 'ابقِ السطح مستوياً قدر الإمكان وتجنب سد الثقوب العمودية، واحتفظ بالقطعة الطويلة في خانة Hold لإكمال أربعة صفوف دفعة واحدة.'
    },
    en: {
      concept: 'A fast-paced beveled crystal block stacker featuring a 3-piece queue, Hold slot, ghost drop guide, and escalating level speeds.',
      howToPlay: 'Move falling pieces left/right, rotate with Up Arrow, fast-drop with Space, and store pieces with C to clear horizontal lines.',
      tips: 'Keep your stack flat without buried single-cell gaps and save the straight I-piece in Hold for multi-line combos.'
    }
  },
  'pong': {
    ar: {
      concept: 'مباريات تنس طاولة تنافسية عالية الدقة بتدرج صعوبة ذكي؛ الفوز يتطلب تسجيل 3 أهداف قبل الخصم لجمع العملات ونقاط التصنيف.',
      howToPlay: 'حرّك المضرب بالماوس أو اللمس أو مفاتيح W/S والأسهم لصد الكرة وإرسالها بزوايا ذكية نحو مرمى الخصم، واشترِ ألوان طاولات ومضارب جديدة.',
      tips: 'اضرب الكرة بحافة المضرب لتغيير زاوية ارتدادها فجأة، وتوقع مسار الكرة عند تدرج سرعة الآلة في الجولات المتقدمة.'
    },
    en: {
      concept: 'Tournament-style table tennis with smooth 60fps ball physics, smart progressive AI, 7 unlockable tables, and a first-to-3-goals match rule.',
      howToPlay: 'Drag vertically with touch/mouse or press W/S & Arrow keys to steer your paddle, score 3 goals against the AI, and earn 50 gold coins per match.',
      tips: 'Strike the ball with the edge of your paddle for sharp diagonal shots and reset to center table height after each return.'
    }
  },
  'memory-match': {
    ar: {
      concept: 'لعبة تنشيط الذاكرة البصرية الحصرية على KOZO Games؛ تضم 50 رمزاً متجدداً عبر 3 أحجام للوح (16، 22، أو 30 كرت) مع نمط اللعب الفردي ونمط التحدي بين لاعبين.',
      howToPlay: 'اختر حجم الكروت ثم نمط لاعب واحد أو لاعبين، اقلب كرتين في كل دور لاكتشاف الأزواج المتشابهة؛ في وضع اللاعبين يكسب كل تطابق صحيح نقطة ويستمر دورك حتى الخطأ.',
      tips: 'ركز في تثبيت أماكن الكروت التي تظهر لأول مرة في ذهنك في وضع اللاعبين، لأن الكشف الخاطئ يمنح منافسك معلومة مجانية.'
    },
    en: {
      concept: 'KOZO’s exclusive brain-training card match game showcasing 50 vivid rotating icons across 16, 22, and 30-card boards in Solo or 2-Player modes.',
      howToPlay: 'Click Play and pick 1 Player or 2 Players. Flip two cards per turn to find pairs; in 2-Player mode every correct pair awards 1 point and keeps your streak alive until a miss.',
      tips: 'Anchor corner card positions mentally first—in 2-Player turns, missing a pair hands vital location clues to your opponent.'
    }
  },
  'tic-tac-toe': {
    ar: {
      concept: 'لعبة X-O الشهيرة بتصميم ورقة الدفتر المدرسية وأقلام الحبر الأزرق والأحمر مع صوت خط القلم الواقعي.',
      howToPlay: 'من الواجهة الأمامية اختر نمط «اللاعب ضد الآلة» أو «اللاعب ضد الأصدقاء» على نفس الجهاز ثم اضغط لعب؛ ضع 3 رموز متتالية أفقياً أو عمودياً أو قطرياً للفوز.',
      tips: 'السيطرة على المربع الأوسط أولاً تفتح لك خيارين للفوز لاحقاً، وفي نمط الأصدقاء يمكنك التبديل الحر بين X و O بأي لحظة.'
    },
    en: {
      concept: 'The beloved childhood XO paper-and-pen game with fountain-ink animations and notebook scratches for solo AI matches or free local same-device play.',
      howToPlay: 'Pick VS AI or VS Friends on the notebook menu and press Play. Line up 3 matching X or O marks horizontally, vertically, or diagonally.',
      tips: 'Claim the center square early against the balanced AI to create dual-threat forks on your third move.'
    }
  },
  'brick-breaker': {
    ar: {
      concept: 'لعبة تحطيم الطوب الكريستالي ثلاثي الأبعاد عبر مراحل متدرجة تمنحك كرات إضافية داخل الكريستالات الخاصة.',
      howToPlay: 'حرّك المضرب أفقيّاً بالماوس أو اللمس أو الأسهم لارتداد الكرة وتدمير كل الكريستالات دون خسارة قلوبك الثلاثة.',
      tips: 'استهدف الكريستالات التي تطلق كرات إضافية بدءاً من المرحلة الثانية لتسريع التنظيف ومضاعفة نقاطك وعملاتك.'
    },
    en: {
      concept: 'Shatter shimmering gemstone crystal blocks across escalating stages using three hearts and multi-ball prism drops.',
      howToPlay: 'Steer the paddle horizontally via mouse, touch drag, or Arrow/A/D keys to keep the ball airborne and clear every crystal brick.',
      tips: 'Break multi-ball crystals early from Stage 2 onward and open side gaps to trap the ball bouncing above the brick layer.'
    }
  },
  'space-invaders': {
    ar: {
      concept: 'معركة فضائية تقود فيها مركبتك عبر حقول الكويكبات الصخرية، تحطم الصخور لجمع العملات وتطوير قوة نيرانك حتى خط النهاية.',
      howToPlay: 'وجّه المركبة بالسحب أو الأسهم وأطلق الصواريخ لتفتيت الكويكبات قبل اصطدامها بك، واستخدم العملات لتطوير الإطلاق الثلاثي والرباعي أو شراء مركبات أقوى.',
      tips: 'ركز على تفجير الصخور المتحركة نحو مسارك أولاً، واستثمر عملاتك في ترقية الصواريخ المتعددة عند التقدم للمراحل الطويلة.'
    },
    en: {
      concept: 'Pilot your starfighter across widening asteroid corridors, shatter drifting space rocks for 1 coin each, and race toward the stage finish line.',
      howToPlay: 'Drag on screen or steer with WASD/Arrows while firing plasma bolts. Visit the hangar to unlock 10 ships and 3-shot or 4-shot weapon upgrades.',
      tips: 'Clear incoming moving asteroids in your center lane first and save coins for the 3-rocket upgrade before tackling long stages.'
    }
  },
  'slice-master': {
    ar: {
      concept: 'لعبة فيزيائية حماسية تحت سماء زرقاء صافية؛ تقفز فيها بالسكين وتدور بالهواء لتقطيع الأهداف الملونة والوصول لأعلى مضاعف.',
      howToPlay: 'انقر أو اضغط المسافة لجعل السكين تقفز وتدور للأمام؛ اقطع الفواكه والأشكال بنصل السكين وتفادَ المسامير الحمراء والحواف.',
      tips: 'اضبط توقيت النقرة التالية بمجرد انغراس النصل في المنصة، وتجنب الضغط المتسرع قبل وصولك إلى الأهداف الثابتة.'
    },
    en: {
      concept: 'A bright blue-sky one-button flipping blade physics game where you slice targets mid-air and aim for multiplier finish towers.',
      howToPlay: 'Tap, click, or press Space to launch your spinning knife forward. Land blade-first onto safe targets while avoiding red spikes.',
      tips: 'Time each flip at a gentle arc rather than double-tapping blindly so the sharp edge rotates downward cleanly onto targets.'
    }
  },
  'minesweeper': {
    ar: {
      concept: 'نسخة سودوكو الكلاسيكية 9×9 بثلاثة مستويات صعوبة مع وضع ملاحظات القلم الرصاص والتراجع غير المحدود.',
      howToPlay: 'املأ جميع الصفوف والأعمدة والمربعات الفرعية بالأرقام من 1 إلى 9 دون تكرار أي رقم في نفس الصف أو العمود أو الصندوق.',
      tips: 'ابدأ بالصفوف والمربعات التي تحتوي أكبر عدد من الأرقام المعطاة، وفعّل وضع الملاحظات (Notes) لحصر الاحتمالات في المستويات الصعبة.'
    },
    en: {
      concept: 'Classic 9x9 Sudoku puzzles across Easy, Medium, and Hard modes featuring unique verified solutions, pencil notes, hints, and undo.',
      howToPlay: 'Select any empty square and enter digits 1–9 without repeating numbers within any row, column, or 3x3 subgrid.',
      tips: 'Scan columns and 3x3 boxes with 6+ pre-filled digits first and toggle Notes mode to eliminate candidates logically.'
    }
  },
  'water-sort': {
    ar: {
      concept: 'لغز فرز الألوان المائي في أنابيب زجاجية فوق طاولة خشبية وسط الطبيعة؛ هدفك تجميع كل لون متطابق في أنبوب مستقل.',
      howToPlay: 'انقر على الأنبوب لرفعه ثم انقر على أنبوب آخر لصب السائل فيه بشرط تطابق اللون العلوي وتوفر مساحة، مع إمكانية إضافة أنبوب إضافي أو التراجع.',
      tips: 'حاول تفريغ أنبوب واحد بالكامل مبكراً ليصبح مساحة مناورة آمنة، ولا تعزل الألوان النادرة في قاع الأنابيب دون مخرج.'
    },
    en: {
      concept: 'A relaxing liquid-sorting brain teaser set on a wooden forest table where you organize layered colors inside crystal glass test tubes.',
      howToPlay: 'Tap a tube to pick up its top color layer and tap a destination tube that is either empty or shares the same top color with free capacity.',
      tips: 'Empty one complete tube early as temporary buffer space and focus on freeing deep bottom layers before closing easy colors.'
    }
  },
  'connect-four': {
    ar: {
      concept: 'سوليتير كلوندايك الكلاسيكي بـ 52 ورقة وتصميم طاولات فاخرة مع سحب ورقة أو 3 أوراق والتلميح الذكي والإكمال التلقائي.',
      howToPlay: 'رتّب الأوراق تنازلياً بألوان متعاكسة (أحمر وأسود) في الأعمدة السبعة، واصعد بكل نوع من الآص (A) إلى الملك (K) في خانات الأساس.',
      tips: 'انقل الآص والورقة رقم 2 إلى الأساس فوراً، وركز على كشف الأوراق المقلوبة في الأعمدة الطويلة قبل سحب كامل رزمة المخزون.'
    },
    en: {
      concept: 'Classic 52-card Klondike Solitaire Ultimate featuring Draw 1 & Draw 3 modes, 5 unlockable table themes, Smart Hint, Undo, and Auto-Complete.',
      howToPlay: 'Build alternating-color descending sequences in the 7 Tableau columns and stack same-suit ascending piles from Ace to King in Foundations.',
      tips: 'Move Aces and Twos straight up, prioritize flipping hidden cards in tall columns, and clear empty Tableau columns only when holding a King.'
    }
  },
  'hole-io': {
    ar: {
      concept: 'منافسة ثقب أسود ثلاثية الأبعاد عبر 3 مدن مختلفة لمدة 50 ثانية لكل جولة؛ ابتلع العناصر الأصغر منك لتنمو وتتصدر المراكز الثلاثة الأولى.',
      howToPlay: 'حرّك الدائرة بالماوس أو عصا اللمس أو الأسهم لالتهام الأشياء الصغيرة أولاً ثم السيارات والأشجار والمباني الضخمة مع استبعاد الخصوم الأصغر حجماً.',
      tips: 'ابدأ في أول 15 ثانية بالرصيف وأعمدة الإنارة والسيارات المتراصة لتكبر بسرعة، وتجنب الثقب المنافس إذا كان أكبر من دائرتك.'
    },
    en: {
      concept: 'A 50-second 3D arena battle across three city styles where your growing black hole devours props and rival holes for top-3 podium gold.',
      howToPlay: 'Steer smoothly with cursor, joystick, or WASD. Consume tiny street items first to expand your radius enough for vehicles and skyscrapers.',
      tips: 'Chain dense clusters of sidewalks, hydrants, and parked cars in the opening 15 seconds so you outgrow rivals before colliding.'
    }
  },
  'crossy-road': {
    ar: {
      concept: 'عبور طرق سريعة مزدحمة تتوسع تدريجياً من 5 إلى 8 مسارات مع رصيف أمان في المنتصف وسيارات مسرعة في المراحل المتقدمة.',
      howToPlay: 'اقفز خطوة للأمام أو للجانبين بالأسهم أو النقر، وتوقف لالتقاط الأنفاس على الرصيف الوسطي قبل عبور النصف الثاني من الطريق.',
      tips: 'راقب إيقاع السيارات السريعة جداً بدءاً من المرحلة السادسة، وانتظر فجوة آمنة عبر مسارين متتاليين قبل القفز.'
    },
    en: {
      concept: 'Hop safely across multi-lane highways expanding from 5 up to 8 busy traffic lanes with a center median sidewalk and high-speed racers.',
      howToPlay: 'Tap ahead or press Arrow/WASD keys to hop tile-by-tile, dodging vehicles and road barriers until reaching the opposite safe curb.',
      tips: 'Use the central median sidewalk in wide 8-lane stages to time fast-moving Stage 6+ speeders carefully.'
    }
  },
  'sliding-puzzle': {
    ar: {
      concept: 'أحجية ترتيب الأرقام الخشبية بثلاثة أنماط تحدٍ (9 أو 12 أو 15 قطعة) مع صورة مرجعية جانبية ومؤقت قياس أسرع حل.',
      howToPlay: 'اختر عدد القطع الخشبية ثم حرّك القطع المجاورة نحو الفراغ بالنقر أو الأسهم لإعادة ترتيب الأرقام من اليسار لليمين بالاعتماد على المرجع الجانبي.',
      tips: 'ثبّت الصف العلوي والعمود الأيسر أولاً ثم حلّ المربعات المتبقية في الزاوية السفلية بتدوير حلقي.'
    },
    en: {
      concept: 'A warm handcrafted wooden sliding tile puzzle offering direct 9, 12, and 15-tile stages with a side target reference and personal speed timer.',
      howToPlay: 'Select 9, 12, or 15 wood tiles to begin at once, then slide adjacent tiles into the empty gap via clicks or Arrow keys.',
      tips: 'Lock the top row and left column sequentially first so the remaining bottom corner resolves with smooth cyclic rotations.'
    }
  },
  'endless-runner': {
    ar: {
      concept: 'نسخة وفية للعبة الديناصور الشهيرة في كروم؛ ركض لا نهائي يتدرج من سرعة هادئة مريحة إلى سرعة عالية جداً لاختبار ردود أفعالك.',
      howToPlay: 'اضغط المسافة أو السهم العلوي للقفز فوق الصبار، واضغط السهم السفلي للانحناء أسفل التيروداكتيل الطائر وتحقيق أعلى سكور ممكن.',
      tips: 'لا تقفز متأخراً عند مجموعات الصبار الثلاثية، واستخدم السهم السفلي أثناء القفزة للهبوط السريع قبل العائق التالي.'
    },
    en: {
      concept: 'A faithful tribute to the iconic Chrome Dinosaur offline runner, starting gently and ramping into an adrenaline high-speed marathon.',
      howToPlay: 'Press Space / Up Arrow (or tap screen) to jump desert cacti, and hold Down Arrow to duck under low-flying pterodactyls.',
      tips: 'Use Down Arrow mid-air to fast-fall quickly between tight cactus clusters at high speeds.'
    }
  },
  'target-knife': {
    ar: {
      concept: 'رمي السكاكين الفولاذية نحو لوحة هدف دوّارة داخل غابة خضراء بتدرج متوازن للصعوبة ومكافأة 10 عملات لكل مرحلة.',
      howToPlay: 'انقر أو اضغط المسافة لإطلاق السكين بسرعة نحو اللوح الخشبي الدوار دون أن تصطدم السكاكين ببعضها البعض.',
      tips: 'راقب تباطؤ الدوران أو انعكاسه لحظة قبل الرمي في المراحل المتقدمة، واستغل المساحات الأوسع عند الحواف.'
    },
    en: {
      concept: 'A woodland target-throwing challenge where razor-sharp blades strike spinning wooden bullseyes across steadily paced stages.',
      howToPlay: 'Click, tap, or press Space to hurl your knife cleanly into the rotating wooden target without hitting already-embedded blades.',
      tips: 'Watch for sudden rotation slowdowns and reversals in deeper stages before firing your final blades.'
    }
  },
  'tower-stacker': {
    ar: {
      concept: 'بناء برج ثلاثي الأبعاد عبر إسقاط الألواح الملوّنة فوق بعضها وسط خلفيات الفضاء السماوية لتحقيق أعلى ارتفاع وسكور.',
      howToPlay: 'انتظر محاذاة اللوح المتحرك فوق البرج تماماً ثم انقر أو اضغط المسافة لإسقاطه؛ أي جزء زائد عن الحافة يُقتطع ويضيّق مساحة البرج.',
      tips: 'حافظ على إيقاع توقيت ثابت مع حركة البندول، فالتطابق المثالي يحافظ على عرض اللوح الكامل ويضيف نقاطاً وعملات.'
    },
    en: {
      concept: 'A 3D precision stacking tower game set against cosmic galaxy skyboxes where timing every drop keeps your tower standing tall.',
      howToPlay: 'Click, tap, or press Space right as the gliding slab lines up cleanly above the tower top; overhanging edges get sliced off.',
      tips: 'Focus your eyes cleanly on the leading edge corner of the slab below rather than tracking the moving block across the screen.'
    }
  },
  'bubble-shooter': {
    ar: {
      concept: 'تصويب كرات الطاقة تحت سماء مليئة بالنجوم؛ كوّن مجموعات من 3 فقاعات متشابهة أو أكثر مع كرة تلون سحرية بعد كل 4 إصابات متتالية.',
      howToPlay: 'وجّه مدفع الفقاعات بالماوس أو اللمس وانقر للإطلاق؛ استفد من ارتداد الجدران للوصول للمناطق العلوية، أو فعّل القنبلة لتفجير مجموعة كاملة.',
      tips: 'استهدف الكرات المتصلة بالسقف لإسقاط العناقيد المعلقة تحتها دفعة واحدة وتوفير طلقاتك.'
    },
    en: {
      concept: 'A starry-sky bubble blaster featuring ricochet aiming, paid multi-sphere bombs, and a streak rainbow chameleon orb every 4 consecutive hits.',
      howToPlay: 'Aim the trajectory dotted line with pointer or touch and tap to fire. Match 3+ matching spheres to clear rows and earn 10 gold coins per stage.',
      tips: 'Use wall bank-shots to break high anchor clusters—detaching top rows drops everything hanging beneath them automatically.'
    }
  },
  'red-ball': {
    ar: {
      concept: 'منصة فيزيائية ثنائية الأبعاد مستوحاة من الكرة الحمراء عبر 3 عوالم و60 مرحلة مفتوحة بالكامل (المروج، الأدغال، الجليد والقلاع) مع 10 أشكال تفتح بالإنجاز.',
      howToPlay: 'استخدم الأسهم أو WASD للتحرك والقفز، ادفع الصناديق الخشبية، واقفز فوق الأعداء المربعين للقضاء عليهم واجمع النجوم نحو علم النهاية.',
      tips: 'اضبط ضغطات القفز لتعديل ارتفاع القفزة عند الحاجة، وحرر الأشكال واللون الجديد تلقائياً كلما أنجزت مراحل أكثر.'
    },
    en: {
      concept: 'A vibrant 2D rolling physics platformer featuring 3 Worlds x 20 open stages (60 levels total) and 10 progress-unlocked ball skins with zero coin paywalls.',
      howToPlay: 'Roll with Arrows or WASD, jump with Space/W, push crates onto switches or gaps, stomp patrolling enemies from above, and reach the checkered flag.',
      tips: 'Release Jump early for short precision hops around spikes and grab mid-level checkpoint flags to guard your 3 hearts.'
    }
  }
};

if (typeof window !== 'undefined') {
  window.GAME_GUIDES = GAME_GUIDES;
}
