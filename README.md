# 🛡️ Anyms-THANA EDA Suite (`v5.1` – `v7.5`)
**In-Browser Formal Verification, Logic Equivalence & Hardware Security Lab**

منظومة هندسية متكاملة للتحقق الرسمي من الدوائر الرقمية (`Verilog RTL`) وأمن العتاد تعمل بالكامل داخل المتصفح بدون أي خوادم خارجية (**Zero-Backend / Client-Side SAT Engine**).

---

## 🌐 روابط الوصول المباشر للمنظومة
* ⚡ **الإصدار الأساسي (`v5.1 BMC`):** [https://github.io](https://github.io)
* ⚖️ **التكافؤ المنطقي (`v6.0 Miter`):** [https://github.io](https://github.io)
* 🔐 **مختبر الأمن الزمني والتوافقي (`v7.5 CDCL`):** [https://github.io](https://github.io)

---

## 🚀 القدرات الهندسية والأمنية لكل إصدار

### 1. [`index.html`](index.html) — Anyms-THANA v5.1 (Bounded Model Checking)
* **محرك التحقق المتجهي (`BMC`):** تفكيك المتجهات `[N:0]`، المعاملات `parameter`، العدادات، وآلات الحالات `FSM` مع عرض الموجات التفاعلية.
* **المدقق المعماري العميق:** كشف الحلقات التوافقية (`Combinational Loops`)، المزالج المستنتجة (`Latches`)، سباقات التزامن (`Race Conditions`)، ومخاطر عبور نطاقات الساعة (`CDC`).
* **صائد الحالات الميتة (`Deadlock Hunter`):** فحص شامل لحالات تجمد آلة الحالة (`Next_State == Current_State`).
* **التصدير الهندسي متعدد التنسيقات:** `Testbench.v`، `GTKWave VCD`، `DIMACS CNF`، و `JSON`.

### 2. [`v6.html`](v6.html) — Anyms-THANA v6.0 Industrial (DPLL & Miter Equivalence)
* **محرك `DPLL SAT Solver`:** مزود بتقنية نشر الوحدات (`Unit Propagation`) ومفكك التعبيرات المنطقية المركبة والأقواس المتداخلة.
* **مدقق التكافؤ المنطقي (`Miter Equivalence Checking`):** مقارنة تصميمين (`Golden RTL` مقابل `Revised RTL`) لإثبات التطابق الرياضي بنسبة 100% (`UNSAT`) أو استخراج المثال المضاد (`Counterexample`).

### 3. [`v7.html`](v7.html) — Anyms-THANA v7.5 CDCL & Sequential Taint Lab
* **محرك `CDCL SAT Solver` حقيقي:** مزود بتعلم التعارضات (`1-UIP Conflict-Driven Clause Learning`) والقفز الخلفي غير المتسلسل (`Non-Chronological Backjumping`).
* **كشف التسريب الزمني متعدد الدورات (`Sequential Multi-Cycle Taint`):** تفكيك الدائرة عبر دورات الساعة لاكتشاف القنابل الزمنية والتسريب المؤجل عبر السجلات (`DFFs`).
* **صائد المسارات النادرة الذاتي (`Autonomous Rare-Trigger Hunter`):** اكتشاف الأسلاك والسجلات المخفية تلقائياً وتحديد شروط تفعيلها.
* **الترقيع الآلي الذكي وشهادة البراءة (`Auto-Patch & THANA-CERT`):** توليد درع عزل وإثبات إغلاق الثغرة رياضياً عبر الزمن بضغطة زر.
