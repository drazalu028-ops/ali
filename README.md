# 👑 Anyms-THANA EDA Suite (`v5.1` – `v8.0`)
**In-Browser Formal Verification, Bit-Blasted CDCL & Quantum-Grade Hardware Security Lab**

منظومة هندسية متكاملة للتحقق الرسمي من الدوائر الرقمية (`Verilog RTL`) وأمن العتاد تعمل بالكامل داخل المتصفح وأوفلاين (`PWA`) بدون أي خوادم خارجية (**Zero-Backend / Client-Side SAT Engine**).

---

## 🌐 روابط الوصول المباشر للمنظومة
* ⚡ **الإصدار الأساسي (`v5.1 BMC`):** [https://github.io](https://github.io)
* ⚖️ **التكافؤ المنطقي (`v6.0 Miter`):** [https://github.io](https://github.io)
* 👑 **مختبر الأمن المتقدم (`v8.0 Bit-Blasted CDCL`):** [https://github.io](https://github.io)

---

## 🚀 القدرات الهندسية والأمنية الحصرية

### 1. [`index.html`](index.html) — Anyms-THANA v5.1 (Bounded Model Checking)
* **محرك التحقق المتجهي (`BMC`):** تفكيك المتجهات `[N:0]`، المعاملات `parameter`، العدادات، وآلات الحالات `FSM` مع عرض الموجات التفاعلية.
* **المدقق المعماري العميق:** كشف الحلقات التوافقية (`Combinational Loops`)، المزالج المستنتجة (`Latches`)، سباقات التزامن (`Race Conditions`)، ومخاطر عبور نطاقات الساعة (`CDC`).
* **التصدير الهندسي متعدد التنسيقات:** `Testbench.v`، `GTKWave VCD`، `DIMACS CNF`، و `JSON`.

### 2. [`v6.html`](v6.html) — Anyms-THANA v6.0 Industrial (DPLL & Miter Equivalence)
* **محرك `DPLL SAT Solver`:** مزود بتقنية نشر الوحدات (`Unit Propagation`) ومفكك الأقواس والتعبيرات المنطقية المركبة.
* **مدقق التكافؤ المنطقي (`Miter Equivalence Checking`):** مقارنة تصميمين (`Golden RTL` مقابل `Revised RTL`) لإثبات التطابق الرياضي بنسبة 100% (`UNSAT`) أو استخراج المثال المضاد (`Counterexample`).

### 3. [`v7.html`](v7.html) — Anyms-THANA v8.0 Bit-Blasted CDCL & Hardware Security Lab
* **محرك `CDCL SAT Solver` حقيقي:** مزود بتعلم التعارضات (`1-UIP Conflict-Driven Clause Learning`) والقفز الخلفي غير المتسلسل (`Non-Chronological Backjumping`).
* **تفكيك المتجهات الكامل (`True Multi-Bit Bit-Blasting`):** تحليل نواقل البيانات `[N:0]` والشروط السداسية والثنائية (`8'hA5`, `4'b1010`) وجمل `if/else` التتابعية لتحديد البت السري المخترق بدقة (`Bit-Level Pinpointing`) وحساب الانتروبيا المتسربة (`Shannon Leakage`).
* **رسم موجة الهجوم الزمنية الحية (`Live Self-Composition Wave`):** عرض مرئي فوري للحظة الاختراق (`BREACH C3`) ومقارنة `Copy A` مع `Copy B` داخل المتصفح.
* **مولّد كود الهجوم الآلي (`Auto Exploit_TB.v`):** كتابة ملف اختبار Verilog بالدورات الزمنية الدقيقة لإثبات الثغرة عملياً.
* **الترقيع الآلي والشهادة الرقمية (`Auto-Patch & SHA-256 Verifier`):** عزل النواقل السرية آلياً وإصدار شهادة عزل رسمية موقعة ببصمة `SHA-256` مع أداة التحقق من التزوير.
