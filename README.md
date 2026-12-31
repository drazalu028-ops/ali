# 🛡️ Anyms-THANA EDA Suite (`v5.1` – `v7.0`)
**In-Browser Formal Verification, Logic Equivalence & Hardware Security Lab**

منظومة هندسية متكاملة للتحقق الرسمي من الدوائر الرقمية (`Verilog RTL`) وأمن العتاد تعمل بالكامل داخل المتصفح بدون أي خوادم خارجية (**Zero-Backend / Client-Side SAT Engine**).

---

## 🌐 روابط الوصول المباشر للمنظومة
* ⚡ **الإصدار الأساسي (`v5.1 BMC`):** [https://github.io](https://github.io)
* ⚖️ **التكافؤ المنطقي (`v6.0 Miter`):** [https://github.io](https://github.io)
* 🔐 **مختبر الأمن والتسريب الجانبي (`v7.0 Security`):** [https://github.io](https://github.io)

---

## 🚀 القدرات الهندسية والأمنية لكل إصدار

### 1. [`index.html`](index.html) — Anyms-THANA v5.1 (Bounded Model Checking)
* **محرك التحقق المتجهي (`BMC`):** تفكيك المتجهات `[N:0]`، المعاملات `parameter`، العدادات، وآلات الحالات `FSM` مع عرض الموجات التفاعلية.
* **المدقق المعماري العميق:** كشف الحلقات التوافقية (`Combinational Loops`)، المزالج المستنتجة (`Latches`)، سباقات التزامن (`Race Conditions`)، ومخاطر عبور نطاقات الساعة (`CDC`).
* **صائد الحالات الميتة (`Deadlock Hunter`):** فحص شامل لحالات تجمد آلة الحالة (`Next_State == Current_State`).
* **التصدير الهندسي متعدد التنسيقات:** `Testbench.v`، `GTKWave VCD`، `DIMACS CNF`، و `JSON`.

### 2. [`v6.html`](v6.html) — Anyms-THANA v6.0 Industrial (DPLL & Miter Equivalence)
* **محرك `DPLL SAT Solver` حقيقي:** مزود بتقنية نشر الوحدات (`Unit Propagation`) ومفكك التعبيرات المنطقية المركبة والأقواس المتداخلة.
* **مدقق التكافؤ المنطقي (`Miter Equivalence Checking`):** مقارنة تصميمين (`Golden RTL` مقابل `Revised RTL`) لإثبات التطابق الرياضي بنسبة 100% (`UNSAT`) أو استخراج المثال المضاد (`Counterexample`).

### 3. [`v7.html`](v7.html) — Anyms-THANA v7.0 Security & Taint Lab
* **إثبات عدم التسريب الجانبي (`Self-Composition Formal Information Flow`):** استنساخ الدائرة رياضياً (`Copy A` و `Copy B`) لإثبات عزل الإشارة السرية (`Secret Key`) عن المخارج العامة (`Public Out`).
* **مقياس التسريب الكمي (`#SAT Quantitative Leakage Meter`):** حساب مساحة الهجوم الدقيقة (`Attack Surface %`) وعدد متجهات التسريب، مع إصدار **شهادة البراءة الأمنية الرسمية (`THANA-CERT`)**.
* **صائد المسارات النادرة الذاتي (`Autonomous Rare-Trigger Hunter`):** اكتشاف الأسلاك المخفية وأحصنة طروادة في العتاد تلقائياً.
* **الترقيع الآلي الذكي (`Auto-Patch Isolation`):** توليد درع عزل وإثبات إغلاق الثغرة رياضياً بضغطة زر.

---

## 🎓 الجمهور المستهدف
طلاب هندسة الإلكترونيات والدوائر المتكاملة (`Digital IC`)، وباحثو أمن العتاد (`Hardware Security`)، ومطورو `FPGA` الراغبون في التحقق السريع من تصاميم `Verilog` عبر الهاتف أو الحاسوب.
