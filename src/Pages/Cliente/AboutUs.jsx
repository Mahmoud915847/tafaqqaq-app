import { Link } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import Reveal from '../../components/Reveal';
import './Home.css';   // the buttons at the bottom move like the Home page buttons

// «من نحن»: a public page that explains the platform in plain Arabic (what it offers, how it works, who uses it).
// No data from the API: it is fixed text.

const FEATURES = [
  { title: 'مكاتب هندسية مرخّصة', text: 'لا يظهر المكتب للعملاء إلا بعد أن يراجع فريق الإدارة طلبه ويعتمده.' },
  { title: 'سعر واضح قبل الدفع', text: 'لكل مكتب سعر للمتر المربع لكل نوع عقار، فتعرف التكلفة المبدئية وتوافق على السعر النهائي قبل أن تدفع.' },
  { title: 'حجز سهل', text: 'اختر المكتب واليوم وفترة صباحية أو مسائية، وحدّد موقع العقار على الخريطة.' },
  { title: 'تقرير فحص مفصّل', text: 'تقرير منظّم بخمسة أقسام وقائمة بنود ثابتة، بتقييم لكل بند وملاحظات وصور.' },
  { title: 'ختم ورمز تحقق', text: 'يحمل التقرير ختم المكتب، ورمز QR يتيح لأي شخص التأكد من أنه صادر عن المنصة.' },
  { title: 'شرح مبسّط بالذكاء الاصطناعي', text: 'بعد إصدار التقرير يُكتب شرح بالعربية المبسّطة لكل قسم مع أهم الأولويات، ويُعلَّم بوضوح أنه بمساعدة الذكاء الاصطناعي.' },
];

const STEPS = [
  { title: 'احجز', text: 'اختر مكتباً وحدّد موعد الفحص وموقع العقار.' },
  { title: 'وافق على السعر', text: 'يعيّن المكتب مهندساً ويحدّد السعر النهائي، وأنت توافق عليه ثم تدفع.' },
  { title: 'يفحص المهندس', text: 'يزور المهندس العقار ويكتب التقرير بالتقييمات والملاحظات والصور.' },
  { title: 'استلم تقريرك', text: 'اقرأ التقرير وحمّله بصيغة PDF، ثم قيّم المكتب.' },
];

const AUDIENCE = [
  { title: 'العملاء', text: 'أصحاب العقارات والمشترون والمستأجرون الذين يريدون معرفة حالة العقار قبل اتخاذ القرار.' },
  { title: 'المكاتب الهندسية', text: 'بوابة لإدارة الطلبات والأسعار والمواعيد والمهندسين من مكان واحد.' },
  { title: 'المهندسون', text: 'تقرير منظّم يُكتب في الموقع بدل ملفات متفرقة.' },
  { title: 'فريق الإدارة', text: 'يراجع المكاتب والتقييمات ويتابع سجل العمليات ليبقى الموقع موثوقاً.' },
];

const card = {
  backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '14px',
  padding: '24px', height: '100%', boxSizing: 'border-box', boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
};
const cardTitle = { fontSize: '17px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 8px' };
const cardText = { fontSize: '14px', color: 'var(--text-sub)', lineHeight: 1.8, margin: 0 };
const wrap = { maxWidth: '1240px', margin: '0 auto', padding: '0 24px' };

function SectionTitle({ eyebrow, title }) {
  return (
    <div style={{ marginBottom: '28px' }}>
      <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--primary-text)', marginBottom: '6px' }}>{eyebrow}</div>
      <h2 style={{ fontSize: '26px', fontWeight: '800', color: 'var(--text-main)', margin: 0 }}>{title}</h2>
    </div>
  );
}

export default function AboutUs() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-page)', direction: 'rtl', fontFamily: 'var(--font-family)' }}>
      <Navbar />

      <main style={{ flex: 1, overflowX: 'clip' }}>
        {/* Who we are */}
        <section style={{ ...wrap, padding: '64px 24px 48px' }}>
          <Reveal>
            <div style={{
              display: 'inline-block', padding: '6px 14px', borderRadius: '999px', fontSize: '13px', fontWeight: '700',
              backgroundColor: 'var(--primary-light)', color: 'var(--primary-text)', marginBottom: '16px',
            }}>
              من نحن
            </div>
            <h1 style={{ fontSize: '38px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 16px', lineHeight: 1.4, maxWidth: '760px' }}>
              تفقّد: فحص عقارك بثقة ووضوح
            </h1>
            <p style={{ fontSize: '17px', color: 'var(--text-sub)', lineHeight: 1.9, margin: '0 0 12px', maxWidth: '760px' }}>
              تفقّد منصة تربط أصحاب العقارات والمشترين والمستأجرين بمكاتب هندسية مرخّصة. تحجز فحصاً لعقارك، وتعرف السعر قبل أن تدفع،
              وتستلم تقرير فحص مفصّلاً ومختوماً تستطيع التحقق منه.
            </p>
            <p style={{ fontSize: '15px', color: 'var(--text-muted)', lineHeight: 1.9, margin: 0, maxWidth: '760px' }}>
              تفقّد مشروع تخرج جامعي من عمّان، فكرته أن يصبح فحص العقار تجربة واحدة واضحة: مهندس مرخّص، وسعر معروف قبل الدفع،
              وتقرير يمكن الوثوق به.
            </p>
          </Reveal>
        </section>

        {/* What we offer */}
        <section style={{ ...wrap, padding: '24px 24px 48px' }}>
          <SectionTitle eyebrow="ماذا نقدّم" title="ما الذي يميّز تفقّد" />
          <div className="tq-r-many" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
            {FEATURES.map((f, i) => (
              <Reveal key={f.title} fill delay={(i % 3) * 100}>
                <div style={{ ...card, borderTop: '4px solid #0d6e75' }}>
                  <h3 style={cardTitle}>{f.title}</h3>
                  <p style={cardText}>{f.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section style={{ ...wrap, padding: '24px 24px 48px' }}>
          <SectionTitle eyebrow="كيف يعمل" title="من الحجز إلى التقرير في أربع خطوات" />
          <div className="tq-r-many" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px' }}>
            {STEPS.map((s, i) => (
              <Reveal key={s.title} fill delay={i * 100}>
                <div style={card}>
                  <div aria-hidden="true" style={{
                    width: '40px', height: '40px', borderRadius: '50%', backgroundColor: '#0d6e75', color: '#ffffff',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', fontWeight: '800', marginBottom: '14px',
                  }}>
                    {i + 1}
                  </div>
                  <h3 style={cardTitle}>{s.title}</h3>
                  <p style={cardText}>{s.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Who it is for */}
        <section style={{ ...wrap, padding: '24px 24px 48px' }}>
          <SectionTitle eyebrow="لمن تفقّد" title="منصة واحدة لكل الأطراف" />
          <div className="tq-r-many" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px' }}>
            {AUDIENCE.map((a, i) => (
              <Reveal key={a.title} fill delay={i * 100}>
                <div style={card}>
                  <h3 style={cardTitle}>{a.title}</h3>
                  <p style={cardText}>{a.text}</p>
                </div>
              </Reveal>
            ))}
          </div>

          <div style={{
            marginTop: '28px', padding: '16px 20px', borderRadius: '12px', fontSize: '14px', lineHeight: 1.8,
            backgroundColor: 'var(--warning-bg)', color: 'var(--warning-text)',
          }}>
            ملاحظة: تفقّد مشروع تخرج جامعي، والدفع والذكاء الاصطناعي فيه يعملان في وضع تجريبي ببيانات اختبار.
          </div>
        </section>

        {/* Call to action */}
        <section style={{ ...wrap, padding: '8px 24px 72px' }}>
          <Reveal variant="zoom">
            <div style={{
              backgroundColor: '#0d6e75', color: '#ffffff', borderRadius: '16px', padding: '44px 28px', textAlign: 'center',
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px',
            }}>
              <h2 style={{ fontSize: '24px', fontWeight: '800', margin: 0 }}>جاهز لفحص عقارك؟</h2>
              <p style={{ fontSize: '15px', color: '#e6f4f5', margin: 0, lineHeight: 1.8, maxWidth: '620px' }}>
                تصفّح المكاتب المرخّصة وقارن بينها واحجز فحصك. وإن كنت مكتباً هندسياً فقدّم طلب حساب لتستقبل الطلبات.
              </p>
              <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '8px' }}>
                <Link
                  to="/companies"
                  className="home-btn home-btn--banner"
                  style={{
                    backgroundColor: 'var(--bg-card)', color: 'var(--primary-text)', padding: '12px 28px', borderRadius: '8px',
                    fontWeight: '700', fontSize: '15px', display: 'inline-block', textDecoration: 'none',
                  }}
                >
                  ابحث عن شركة
                </Link>
                <Link
                  to="/register-company"
                  className="home-btn home-btn--banner"
                  style={{
                    backgroundColor: 'var(--bg-card)', color: 'var(--primary-text)', padding: '12px 28px', borderRadius: '8px',
                    fontWeight: '700', fontSize: '15px', display: 'inline-block', textDecoration: 'none',
                  }}
                >
                  اطلب حساب مكتب
                </Link>
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      <Footer />
    </div>
  );
}
