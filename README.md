# 🏛 Anyms-THANA EDA Suite (v6.0 → v19.0)
**منظومة التحقق الرسمي من أمان الدوائر الرقمية، تحليل التسريب الكمي، وهجمات القنوات الجانبية**  
*Formal Hardware Security Verification, Quantitative Information Flow (QIF) & Active Side-Channel EDA Platform*

---

### 🚀 روابط التشغيل المباشر (Live Interactive Labs)
* 🌐 **البوابة الرئيسية للمنظومة (Main Portal):** `https://github.io`
* 👑 **الإصدار الثوري الأحدث (`v19.0` — QIF + Active CPA + CEGIS + AXI4-Lite):** `https://github.io`
* 🔥 **مختبر المعالج المتوازي والذاكرة (`v18.0` — 3-Stage Pipelined RISC-V & SRAM):** `https://github.io`
* 🧮 **مختبر معالج RISC-V وتصدير الموجات (`v17.0` — RISC-V 8-bit ALU & GTKWave .VCD):** `https://github.io`

---

### ✨ الابتكارات الهندسية والتقنية (Core Innovations)

| الميزة / التقنية | الوصف الهندسي (Engineering Specification) |
| :--- | :--- |
| **⚡ 2-W CDCL & k-Induction** | محرك إثبات رياضي فائق السرعة (`< 15 ms`) مُعاير رياضياً مع `MiniSat` لكشف تسريب المعلومات عبر دورات الساعة اللانهائية. |
| **📐 QIF Shannon Capacity** | قياس سعة التسريب الكمي بالبتّات في كل دورة (`Bits / Cycle`) وتحديد كل بتّ مُسرّب (`B0–B7`) بدقة رياضية. |
| **⚡ Active CPA Side-Channel Attack** | محاكاة هجوم كسر المفتاح بتحليل استهلاك الطاقة (`Correlation Power Analysis`) باستخدام وزن هامينج وارتباط بيرسون. |
| **🧬 CEGIS Self-Healing Engine** | توليد جدران الحماية العتادية والأقنعة العشوائية آلياً وإعادة إثبات التصميم رياضياً (`UNSAT PROVEN`) دون تدخل بشري. |
| **🧮 RISC-V & Pipeline Architectures** | دعم معالجات `RISC-V 8-bit ALU`، خطوط الأنابيب `3-Stage Pipeline (CPI)`، متحكمات `Dual-Port SRAM`، ونواقل `AMBA AXI4-Lite`. |
| **📊 Industrial EDA Outputs** | تصدير موجات `.VCD` القياسية لبرنامج **GTKWave**، معادلات **DIMACS CNF**، مخططات **SVG**، وتقارير **PDF Datasheet**. |

---

### 📜 الترخيص والملكية الفكرية
تم تطوير هذه المنظومة كبيئة هندسية متكاملة لأبحاث أمان العتاد (Pre-Silicon Hardware Security) وتصميم المعالجات.
