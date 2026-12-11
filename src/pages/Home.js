import React, { useEffect, useState } from "react";
import "./Home.css";
import founderImg from "./founder-image.jpeg";
import ClassGraph from "./ClassGraph";
import { API_BASE_URL } from "../services/api";

const DEFAULT_ADMIT_CARD_RELEASE = "2026-12-11T09:30:00.000Z";

const getCountdown = (milliseconds) => {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
};

const Home = () => {
  const [isVisible, setIsVisible] = useState(false);

  // 🔢 Counter states
  const [students, setStudents] = useState(0);
  const [events, setEvents] = useState(0);
  const [competitions, setCompetitions] = useState(0);
  const [admitCardStatus, setAdmitCardStatus] = useState({
    loading: true,
    enabled: true,
    releaseAt: DEFAULT_ADMIT_CARD_RELEASE,
    serverOffset: 0,
    unavailable: false,
  });
  const [currentTime, setCurrentTime] = useState(Date.now());

  // Slider state
  const images = [
    "/Result1.jpg",
    "/Result2.jpg",
    "/Result3.jpg",
    "/Result4.jpeg",
    "/Result5.jpg",
    "/Result6.jpeg",
    "/Result7.jpeg",
    "/Result8.jpeg",
  ];
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    setIsVisible(true);
  }, []);

  // 🔥 Counter animation
  useEffect(() => {
    const animate = (setter, target, speed) => {
      let value = 0;
      const interval = setInterval(() => {
        value += 1;
        setter(value);
        if (value >= target) clearInterval(interval);
      }, speed);
    };

    animate(setStudents, 180, 15);
    animate(setEvents, 5, 50);
    animate(setCompetitions, 2, 80);
  }, []);

  const handlePrev = () => {
    setCurrentIndex((prev) =>
      prev === 0 ? images.length - 1 : prev - 1
    );
  };

  const handleNext = () => {
    setCurrentIndex((prev) =>
      prev === images.length - 1 ? 0 : prev + 1
    );
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prev) =>
        prev === images.length - 1 ? 0 : prev + 1
      );
    }, 5000);
    return () => clearInterval(interval);
  }, [images.length]);

  useEffect(() => {
    let active = true;

    const loadAdmitCardAvailability = async () => {
      try {
        const requestedAt = Date.now();
        const response = await fetch(`${API_BASE_URL}/admit-cards/availability`);
        if (!response.ok) throw new Error("Availability request failed.");
        const data = await response.json();
        const receivedAt = Date.now();
        if (!active) return;

        const serverTime = Date.parse(data.serverTime);
        setAdmitCardStatus({
          loading: false,
          enabled: Boolean(data.enabled),
          releaseAt: data.releaseAt || DEFAULT_ADMIT_CARD_RELEASE,
          serverOffset: Number.isFinite(serverTime) ? serverTime - ((requestedAt + receivedAt) / 2) : 0,
          unavailable: false,
        });
      } catch {
        if (active) {
          setAdmitCardStatus((previous) => ({
            ...previous,
            loading: false,
            unavailable: true,
          }));
        }
      }
    };

    loadAdmitCardAvailability();
    const refresh = setInterval(loadAdmitCardAvailability, 60_000);
    return () => {
      active = false;
      clearInterval(refresh);
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const serverNow = currentTime + admitCardStatus.serverOffset;
  const releaseTime = Date.parse(admitCardStatus.releaseAt);
  const countdown = getCountdown(releaseTime - serverNow);
  const downloadsOpen = admitCardStatus.enabled && !admitCardStatus.unavailable && serverNow >= releaseTime;
  const announcementState = admitCardStatus.loading || admitCardStatus.unavailable
    ? "checking"
    : !admitCardStatus.enabled
      ? "disabled"
      : downloadsOpen
        ? "released"
        : "coming-soon";

  return (
    <div className="home-container">

      {/* Hero Section */}
      <section className="hero-section">
        <span className="hero-shape hero-shape--one" aria-hidden="true">✦</span>
        <span className="hero-shape hero-shape--two" aria-hidden="true">∑</span>
        <span className="hero-shape hero-shape--three" aria-hidden="true">⚗</span>
        <div className="hero-content">
          <div className={`hero-text ${isVisible ? "visible" : ""}`}>
            <p className="hero-kicker">Welcome to Gyanexia</p>
            {/* LEARN • EXPLORE • SHINE */}
            <h1 className="hero-title">
              A brighter way to <span className="hero-highlight">learn.</span>
            </h1>

            <p className="hero-description">
              Gyanexia helps Class 5–12 students build confidence, curiosity and
              problem-solving skills—one exciting challenge at a time.
            </p>

            <div className="hero-pills" aria-label="Learning areas">
              <span>🔢 Learn→</span>
              <span>💡 Test→</span>
              <span>🚀 Analyse</span>
            </div>

            <div className="marquee-container" aria-live="polite">
              <div className="marquee-content">
                {[1, 2, 3].map((item) => (
                  <span key={item}>
                    {announcementState === "released" && <>
                      📢 Admit Cards Released!{" "}
                      <a href="/admit-card" className="marquee-link">Download Your Admit Card Now</a>
                      {" | Gyanexia Talent Hunt 2026 | Exam Date: 13 December 2026."}
                    </>}
                    {announcementState === "coming-soon" && <>📢 Gyanexia Talent Hunt 2026 – Admit Cards will be released today at 3:00 PM. Exam Date: 13 December 2026.</>}
                    {announcementState === "disabled" && <>📢 Gyanexia Talent Hunt 2026 – Admit card downloads are temporarily unavailable. Please try again later.</>}
                    {announcementState === "checking" && <>📢 Gyanexia Talent Hunt 2026 – Checking admit card availability…</>}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="admit-card-announcement" aria-live="polite">
        <div className="admit-card-announcement__inner">
          <div className="admit-card-announcement__copy">
            <p className="admit-card-announcement__eyebrow">GYANEXIA TALENT HUNT 2026</p>
            <h2>Admit Card Release</h2>
            <p className="admit-card-announcement__date">11 December 2026, 3:00 PM IST</p>
            <p className="admit-card-announcement__exam">Exam Date: <strong>13 December 2026</strong></p>
          </div>

          <div className="admit-card-announcement__action">
            {admitCardStatus.loading && <p className="admit-card-status">Checking admit card availability…</p>}
            {!admitCardStatus.loading && admitCardStatus.unavailable && (
              <p className="admit-card-status admit-card-status--pending">We are checking admit card availability. Please try again shortly.</p>
            )}
            {!admitCardStatus.loading && !admitCardStatus.unavailable && !admitCardStatus.enabled && (
              <p className="admit-card-status admit-card-status--disabled">Admit card downloads are temporarily unavailable. Please try again later.</p>
            )}
            {!admitCardStatus.loading && !admitCardStatus.unavailable && admitCardStatus.enabled && !downloadsOpen && (
              <>
                <p className="admit-card-status">Admit Cards Coming Soon</p>
                <div className="admit-card-countdown" aria-label="Time until admit card release">
                  {Object.entries(countdown).map(([label, value]) => (
                    <div className="admit-card-countdown__unit" key={label}>
                      <strong>{String(value).padStart(2, "0")}</strong>
                      <span>{label}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
            {downloadsOpen && (
              <a className="admit-card-download-button" href="/admit-card">Download Admit Card <span aria-hidden="true">→</span></a>
            )}
          </div>
        </div>
      </section>
     


{/* Featured Programs */}
<section className="courses-section">
  <div className="courses-header">
    <h2>Featured Programs</h2>
    <p>
      Explore Gyanexia's featured learning programs and summer camp
    </p>
  </div>

  <div className="courses-grid">

    {/* Basic Maths */}
    <div className="course-card course-card--maths">
      <img
        src="https://images.unsplash.com/photo-1509228468518-180dd4864904?w=800"
        alt="Basic Mathematics"
        className="course-image"
      />

      <span className="course-tag">Maths</span>

      <div className="course-content">
        <h3>Basic Mathematics</h3>

        <p>
          Designed for Class 5th & 6th students. Learn arithmetic,
          fractions, decimals, percentages and problem-solving skills
          through interactive lessons.
        </p>

        <div className="course-info">
          <span>👨‍🎓 Class 5-6</span>
          <span>📚 Foundation</span>
        </div>

        <div className="course-footer">
          <span className="course-price">Basic Mathematics</span>
        </div>

        <button className="course-btn disabled-btn" disabled>
  Coming Soon
</button>
      </div>
    </div>

    {/* Advanced Maths */}
<div className="course-card course-card--advanced">
  <img
    src="https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=800"
    alt="Advanced Mathematics"
    className="course-image"
  />

  <span className="course-tag">Maths</span>

  <div className="course-content">
    <h3>Advanced Mathematics</h3>

    <p>
      For Class 8th to 10th students. Strengthen algebra,
      geometry, reasoning and Olympiad-level thinking with
      advanced concepts and problem solving.
    </p>

    <div className="course-info">
      <span>👨‍🎓 Class 8-10</span>
      <span>📚 Advanced</span>
    </div>

    <div className="course-footer">
      <span className="course-price">Advanced Mathematics</span>
    </div>

   <button className="course-btn disabled-btn" disabled>
  Coming Soon
</button>
  </div>
</div>

    {/* Gyanexia Summer Camp */}
<div className="course-card course-card--camp">
  <img
    src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800"
    alt="Gyanexia Summer Camp"
    className="course-image"
  />

  <span className="course-tag">Summer Camp</span>

  <div className="course-content">
    <h3>GYANEXIA SUMMER CAMP'26</h3>

    <p>
      FREE Online Summer Camp for students of Class 5th to 10th.
      Learn Basic Maths, AI Basics, Communication Skills,
      Creativity, Life Skills and Teamwork with expert teachers.
    </p>

    <div className="course-info">
      <span>📅 25 May - 15 June</span>
      <span>👨‍🎓 Class 5-10</span>
    </div>

    <div className="course-footer">
      <span className="course-closed">Registration Closed</span>
    </div>

  <button className="course-btn disabled-btn" disabled>
  Registration Closed
</button>
  </div>
</div>
  </div>
</section>

      {/* Slider Section */}
      <section className="slider-section">
        <div className="slider-container">
          <button className="slider-btn prev" onClick={handlePrev}>
            &#10094;
          </button>

          <div className="slider-image-container">
            <img
              src={images[currentIndex]}
              alt="Slide"
              className="slider-image"
            />
          </div>

          <button className="slider-btn next" onClick={handleNext}>
            &#10095;
          </button>
        </div>
      </section>
      {/* 🔥 GRAPH SECTION */}
      <section>
        <ClassGraph />
      </section>


      

      {/* Founder Section */}
      <section className="founder-section">
        <div className="founder-showcase">
          <div className="founder-photo-column">
            <div className="founder-photo-frame">
              <img className="founder-photo" src={founderImg} alt="Nikhil Prajapati, Founder of Gyanexia" />
            </div>
          </div>

          <div className="founder-content-column">
            <p className="founder-eyebrow">THE VISION BEHIND GYANEXIA</p>
            <h2 className="founder-heading">Meet Our Founder</h2>
            <p className="founder-subtitle">Empowering talent. Creating opportunities.</p>
            <div className="founder-name-block">
              <h3>Nikhil Prajapati</h3>
              <p>Founder, Gyanexia <span aria-hidden="true">|</span> IIT Kanpur Student</p>
            </div>
            <p className="founder-introduction">
              I founded Gyanexia with a simple vision — to make quality education and meaningful opportunities accessible to every student, regardless of their background.
            </p>
            <p className="founder-introduction">
              Through Gyanexia, we aim to identify young talent, encourage curiosity, build confidence and create a platform where every student gets a fair chance to grow and succeed.
            </p>
            <blockquote className="founder-quote">
              <span className="founder-quote-mark" aria-hidden="true">“</span>
              Talent is everywhere, but opportunity is not. Our mission is to bridge that gap.
            </blockquote>
            <div className="founder-missions" aria-label="Gyanexia mission highlights">
              <div><span aria-hidden="true">◈</span><p>Accessible<br /><strong>Education</strong></p></div>
              <div><span aria-hidden="true">◎</span><p>Equal<br /><strong>Opportunities</strong></p></div>
              <div><span aria-hidden="true">✦</span><p>Nurturing<br /><strong>Talent</strong></p></div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="stats-section">
        <div className="stats-container">
          <div className="stat-box">
            <h2 className="stat-number">{students}+</h2>
            <p className="stat-label">Students Participated 🧑‍🎓</p>
          </div>

          <div className="stat-box">
            <h2 className="stat-number">{events}+</h2>
            <p className="stat-label">Events Conducted 📅</p>
          </div>

          <div className="stat-box">
            <h2 className="stat-number">{competitions}+</h2>
            <p className="stat-label">Competitions Conducted 🏆</p>
          </div>
        </div>
      </section>

      

    </div>
  );
};

export default Home;
