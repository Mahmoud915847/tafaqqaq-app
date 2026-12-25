import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import OfficeAvatar from '../../components/OfficeAvatar';
import Reveal from '../../components/Reveal';
import ScoreRing from '../../components/ScoreRing';
import FeaturedOfficeCard from '../../components/FeaturedOfficeCard';
import { listOffices, listFeaturedOffices, formatPricePerM2 } from '../../api/offices';
import './Home.css';

// One office card of the moving strip
function TopCard({ c, navigate }) {
  return (
      <div
        className="home-card"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderRadius: '16px',
          border: '1px solid var(--border-color)',
          padding: '24px',
          boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px'
        }}
      >
        {/* Header row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <OfficeAvatar office={c} size={46} />
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: '800', margin: '0 0 3px' }}>
                <Link to={`/company/${c.id}`} style={{ color: 'var(--text-main)' }}>{c.name}</Link>
              </h3>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                {c.city}، الأردن
              </div>
            </div>
          </div>

          <span style={{
            backgroundColor: 'var(--success-bg)',
            color: 'var(--success-text)',
            fontSize: '12px',
            fontWeight: '700',
            padding: '3px 10px',
            borderRadius: '12px'
          }}>
            موثّقة
          </span>
        </div>

        {/* Rating */}
        <div style={{ fontSize: '13px', fontWeight: '700', color: c.ratingCount > 0 ? 'var(--warning-text)' : 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
          {c.ratingCount > 0 ? (
            <>
              <span>★</span>
              <span>{Number(c.ratingAvg).toFixed(1)} ({c.ratingCount} تقييم)</span>
            </>
          ) : (
            <span>جديد · لا تقييمات بعد</span>
          )}
        </div>

        {/* Stats */}
        <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
          {c.engineerCount} مهندس • {c.dailyCapacity} فحوصات يومياً
        </div>

        {/* Price and CTA */}
        <div style={{ marginTop: 'auto', paddingTop: '8px' }}>
          <div style={{ fontSize: '14px', color: 'var(--text-main)', marginBottom: '10px' }}>
            ابتداءً من <span style={{ fontWeight: '800', color: 'var(--primary-text)', fontSize: '18px' }}>{formatPricePerM2(c.startingPricePerM2)}</span>
          </div>

          <button
            type="button"
            className="home-btn home-btn--solid home-btn--wide"
            onClick={() => navigate(`/book-inspection?company=${c.id}`)}
            style={{
              width: '100%',
              backgroundColor: '#0d6e75',
              color: '#ffffff',
              padding: '10px',
              borderRadius: '8px',
              fontWeight: '700',
              fontSize: '14px',
              cursor: 'pointer'
            }}
          >
            احجز فحص
          </button>
        </div>
      </div>
  );
}

export default function Home() {
  const navigate = useNavigate();

  // Top 3 offices by rating, from the API.
  // status: 'loading' | 'ok' | 'error'
  const [top, setTop] = useState({ status: 'loading', items: [] });

  useEffect(() => {
    let ignore = false;
    // Offices with at least 3 reviews come first (best rated first). While there are fewer than 3 of them,
    // the rest of the places are filled with the next best rated offices, so the section is never empty.
    listOffices({ sort: 'rating', pageSize: 5, minReviews: 3 })
      .then(async (res) => {
        let items = res.items ?? [];
        if (items.length < 5) {
          const more = await listOffices({ sort: 'rating', pageSize: 10 });
          const have = new Set(items.map((o) => o.id));
          items = [...items, ...(more.items ?? []).filter((o) => !have.has(o.id))].slice(0, 5);
        }
        if (!ignore) setTop({ status: 'ok', items });
      })
      .catch(() => { if (!ignore) setTop({ status: 'error', items: [] }); });
    return () => { ignore = true; };
  }, []);

  // With fewer than 5 offices the row is repeated so the moving strip is always full
  const marqueeItems = top.items.length === 0 ? [] : Array.from({ length: Math.max(top.items.length, 5) }, (_, i) => top.items[i % top.items.length]);

  // Featured (paid) offices: an extra section that stays hidden when there are none or the request fails
  const [featured, setFeatured] = useState([]);

  useEffect(() => {
    let ignore = false;
    listFeaturedOffices(3)
      .then((res) => { if (!ignore) setFeatured(res.items ?? []); })
      .catch(() => { /* nothing to show: the section just stays hidden */ });
    return () => { ignore = true; };
  }, []);

  return (
    <div className="tq-no-select" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-page)', direction: 'rtl', fontFamily: 'var(--font-family)' }}>
      <Navbar />

      <main style={{ flex: 1, overflowX: 'clip' }}>
        {/* HERO SECTION matching 01 Home.png */}
        <section className="tq-r-stack tq-r-hero" style={{
          maxWidth: '1240px',
          margin: '0 auto',
          padding: '60px 24px 70px',
          display: 'grid',
          gridTemplateColumns: '1.1fr 0.9fr',
          gap: '48px',
          alignItems: 'center'
        }}>
          {/* Right Hero Content */}
          <Reveal variant="right">
          <div>
            <div style={{
              display: 'inline-block',
              padding: '6px 14px',
              backgroundColor: 'var(--success-bg)',
              color: 'var(--success-text)',
              borderRadius: '20px',
              fontSize: '13px',
              fontWeight: '700',
              marginBottom: '20px'
            }}>
              <span className="home-dot" aria-hidden="true" />
              شركات هندسية موثقة في الأردن
            </div>

            <h1 style={{
              fontSize: 'clamp(32px, 9vw, 46px)',
              fontWeight: '900',
              color: 'var(--text-main)',
              lineHeight: 1.3,
              marginBottom: '20px'
            }}>
              افحص العقار قبل ما تشتريه،<br />
              بتقرير تقدر تثق فيه
            </h1>

            <p style={{
              fontSize: '16px',
              color: 'var(--text-sub)',
              lineHeight: 1.8,
              marginBottom: '32px',
              maxWidth: '540px'
            }}>
              اختار شركة هندسية حسب التقييم والسعر، احجز موعد الفحص، واستلم تقرير مفصل بالصور وتقييم لكل بند.
            </p>

            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <button
                type="button"
                className="home-btn home-btn--solid"
                onClick={() => navigate('/companies')}
                style={{
                  backgroundColor: '#0d6e75',
                  color: '#ffffff',
                  padding: '12px 28px',
                  borderRadius: '8px',
                  fontSize: '15px',
                  fontWeight: '700',
                  boxShadow: '0 2px 8px rgba(13, 110, 117, 0.25)',
                  cursor: 'pointer'
                }}
              >
                ابحث عن شركة
              </button>
              

              <button
                type="button"
                className="home-btn home-btn--outline"
                onClick={() => navigate('/compare')}
                style={{
                  backgroundColor: 'var(--bg-card)',
                  color: 'var(--primary-text)',
                  border: '1.5px solid #0d6e75',
                  padding: '11px 26px',
                  borderRadius: '8px',
                  fontSize: '15px',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                قارن الشركات
              </button>
            </div>
          </div>

          </Reveal>

          {/* Left Hero Card matching 01 Home.png */}
          <Reveal variant="left" delay={150}>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <div className="home-float" style={{
              backgroundColor: 'var(--bg-card)',
              borderRadius: '16px',
              border: '1px solid var(--border-color)',
              padding: '24px 28px',
              width: '100%',
              maxWidth: '430px',
              boxShadow: '0 4px 20px rgba(0,0,0,0.03)'
            }}>
              {/* Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>مثال على تقرير الفحص</span>
                <span style={{
                  backgroundColor: 'var(--success-bg)',
                  color: 'var(--success-text)',
                  fontSize: '12px',
                  fontWeight: '700',
                  padding: '3px 10px',
                  borderRadius: '12px'
                }}>
                  نموذج
                </span>
              </div>

              {/* Score & General Status */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '22px' }}>
                <div>
                  <h3 style={{ fontSize: '17px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 4px' }}>
                    حالة جيدة بشكل عام
                  </h3>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0 }}>
                    مع ملاحظات على العزل والرطوبة بحاجة لمعالجة.
                  </p>
                </div>

                <ScoreRing score={82} />
              </div>

              {/* 5 Category Items */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {[
                  { name: 'الحالة الإنشائية', status: 'سليم', bg: 'var(--success-bg)', text: 'var(--success-text)' },
                  { name: 'الكهرباء', status: 'سليم', bg: 'var(--success-bg)', text: 'var(--success-text)' },
                  { name: 'السباكة', status: 'يحتاج صيانة', bg: 'var(--warning-bg)', text: 'var(--warning-text)' },
                  { name: 'العزل والرطوبة', status: 'حالة سيئة', bg: 'var(--danger-bg)', text: 'var(--danger-text)' },
                  { name: 'التشطيبات', status: 'سليم', bg: 'var(--success-bg)', text: 'var(--success-text)' }
                ].map((item, idx) => (
                  <div key={idx} className="home-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', animationDelay: `${600 + idx * 350}ms` }}>
                    <span style={{ fontSize: '13px', color: 'var(--text-sub)', fontWeight: '600' }}>
                      {item.name}
                    </span>
                    <span style={{
                      backgroundColor: item.bg,
                      color: item.text,
                      fontSize: '11px',
                      fontWeight: '700',
                      padding: '3px 10px',
                      borderRadius: '10px'
                    }}>
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          </Reveal>
        </section>

        {/* SECTION 2: كيف بتشتغل المنصة matching 01 Home.png */}
        <section style={{ maxWidth: '1240px', margin: '0 auto', padding: '30px 24px 70px' }}>
          <Reveal>
          <h2 style={{ fontSize: '28px', fontWeight: '800', color: 'var(--text-main)', textAlign: 'center', marginBottom: '36px' }}>
            كيف بتشتغل المنصة
          </h2>
          </Reveal>

          <div className="tq-r-many" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px' }}>
            {[
              {
                num: '1',
                title: 'اختار الشركة',
                desc: 'قارن بين الشركات حسب التقييم، السعر، وعدد المهندسين.'
              },
              {
                num: '2',
                title: 'احجز موعد',
                desc: 'عبّي بيانات العقار واختار اليوم المناسب من أيام توفر الشركة.'
              },
              {
                num: '3',
                title: 'ادفع وتابع',
                desc: 'الشركة بتعيّن مهندس وتتحدد السعر النهائي، وبتدفع أونلاين.'
              },
              {
                num: '4',
                title: 'استلم التقرير',
                desc: 'تقرير مفصل بالصور، وقيّم الشركة بعد ما يخلص الفحص.'
              }
            ].map((step, idx) => (
              <Reveal key={idx} fill delay={idx * 100}>
              <div
                className="home-card"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderRadius: '14px',
                  border: '1px solid var(--border-color)',
                  padding: '24px 20px',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '12px'
                }}
              >
                <div className="home-step" style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--info-bg)',
                  color: '#0284c7',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: '800',
                  fontSize: '16px'
                }}>
                  {step.num}
                </div>
                <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-main)', margin: 0 }}>
                  {step.title}
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.6, margin: 0 }}>
                  {step.desc}
                </p>
              </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* FEATURED: شركات مميزة (paid placement, hidden when empty) */}
        {featured.length > 0 && (
          <section aria-labelledby="featured-title" style={{ maxWidth: '1240px', margin: '0 auto', padding: '10px 24px 40px' }}>
            <Reveal>
              <div style={{ marginBottom: '28px' }}>
                <h2 id="featured-title" style={{ fontSize: '26px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 6px' }}>
                  شركات مميزة
                </h2>
                <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: 0 }}>
                  شركات اختارت الظهور هنا. لا يؤثر ذلك على تقييماتها ولا على ترتيب الأعلى تقييماً.
                </p>
              </div>
            </Reveal>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '24px' }}>
              {featured.map((c, idx) => (
                <Reveal key={c.id} fill delay={idx * 120}>
                  <FeaturedOfficeCard office={c} />
                </Reveal>
              ))}
            </div>
          </section>
        )}

        {/* SECTION 3: شركات الأعلى تقييماً matching 01 Home.png */}
        <section style={{ maxWidth: '1240px', margin: '0 auto', padding: '10px 24px 70px' }}>
          <Reveal>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' }}>
            <h2 style={{ fontSize: '26px', fontWeight: '800', color: 'var(--text-main)', margin: 0 }}>
              شركات الأعلى تقييماً
            </h2>
            <Link to="/companies" className="home-link" style={{ fontSize: '14px', fontWeight: '700', color: 'var(--primary-text)' }}>
              عرض كل الشركات
            </Link>
          </div>
          </Reveal>

          {top.status !== 'ok' || top.items.length === 0 ? (
            <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-color)', padding: '32px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '14px' }}>
              {top.status === 'loading' && 'جارٍ تحميل الشركات…'}
              {top.status === 'error' && 'تعذّر تحميل الشركات الآن. يمكنك تصفحها من صفحة الشركات.'}
              {top.status === 'ok' && 'لا توجد شركات بتقييمات كافية بعد.'}
            </div>
          ) : (
          top.items.length <= 3 ? (
          // 3 offices or fewer: shown side by side, nothing moves
          <div className="tq-r-many" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px' }}>
            {top.items.map((c) => <TopCard key={c.id} c={c} navigate={navigate} />)}
          </div>
          ) : (
          <div className="tq-marquee" dir="ltr" aria-label="شركات الأعلى تقييماً">
            <div className="tq-marquee__track">
              {[0, 1].map((copy) => (
                <div key={copy} className="tq-marquee__set" aria-hidden={copy === 1 ? 'true' : undefined} inert={copy === 1}>
                  {marqueeItems.map((c, idx) => (
                    <div key={`${c.id}-${idx}`} className="tq-marquee__item">
                      <TopCard c={c} navigate={navigate} />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
          )
          )}
        </section>

        {/* SECTION 4: ليش تفقّد؟ matching 01 Home.png */}
        <section style={{ maxWidth: '1240px', margin: '0 auto', padding: '10px 24px 60px' }}>
          <Reveal>
          <h2 style={{ fontSize: '26px', fontWeight: '800', color: 'var(--text-main)', textAlign: 'center', marginBottom: '32px' }}>
            ليش تفقّد؟
          </h2>
          </Reveal>

          <div className="tq-r-many" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px' }}>
            <Reveal fill delay={0}>
            <div className="home-card" style={{
              backgroundColor: 'var(--bg-card)',
              borderRadius: '16px',
              border: '1px solid var(--border-color)',
              padding: '28px 24px',
              textAlign: 'center'
            }}>
              <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '12px' }}>
                دفع آمن
              </h3>
              <p style={{ fontSize: '14px', color: 'var(--text-muted)', lineHeight: 1.7, margin: 0 }}>
                بتدفع بعد ما تتفق على السعر النهائي.
              </p>
            </div>
            </Reveal>

            <Reveal fill delay={120}>
            <div className="home-card" style={{
              backgroundColor: 'var(--bg-card)',
              borderRadius: '16px',
              border: '1px solid var(--border-color)',
              padding: '28px 24px',
              textAlign: 'center'
            }}>
              <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '12px' }}>
                شركات موثّقة
              </h3>
              <p style={{ fontSize: '14px', color: 'var(--text-muted)', lineHeight: 1.7, margin: 0 }}>
                الأدمن بيراجع ترخيص الشركة وعضوية النقابة قبل ما تظهر بالمنصة.
              </p>
            </div>
            </Reveal>

            <Reveal fill delay={240}>
            <div className="home-card" style={{
              backgroundColor: 'var(--bg-card)',
              borderRadius: '16px',
              border: '1px solid var(--border-color)',
              padding: '28px 24px',
              textAlign: 'center'
            }}>
              <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '12px' }}>
                تقرير مفصّل
              </h3>
              <p style={{ fontSize: '14px', color: 'var(--text-muted)', lineHeight: 1.7, margin: 0 }}>
                صور وتقييم لكل بند.
              </p>
            </div>
            </Reveal>
          </div>
        </section>
      </main>

      <Footer showCompanyBanner={true} />
    </div>
  );
}