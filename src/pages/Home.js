import React, { lazy, Suspense, useEffect, useState } from "react";
import "./Home.css";
import founderImg from "./founder-image.jpeg";
import ClassGraph from "./ClassGraph";
const Hero3D = lazy(() => import("./Hero3D"));
// Configurable celebration start. This intentionally points to the beginning
// of 20 December in IST until the ceremony time is announced.
const RESULT_CELEBRATION_AT = "2026-12-19T18:30:00.000Z";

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
    const timer = setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const countdown = getCountdown(Date.parse(RESULT_CELEBRATION_AT) - currentTime);
  const celebrationDay = currentTime >= Date.parse(RESULT_CELEBRATION_AT);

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
          </div>

          <Suspense fallback={<div className="hero-3d-loading" aria-hidden="true">GYANEXIA</div>}>
            <Hero3D />
          </Suspense>

          <div className="marquee-container" aria-live="polite">
            <div className="marquee-content">
              {[1, 2, 3].map((item) => (
                <span key={item}>🎉 Gyanexia Talent Hunt 2026 Successfully Conducted! | Result Celebration on 20 December 2026 | Stay Tuned!</span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="result-celebration" aria-live="polite">
        <span className="celebration-spark celebration-spark--one" aria-hidden="true">✦</span>
        <span className="celebration-spark celebration-spark--two" aria-hidden="true">✦</span>
        <div className="result-celebration__inner">
          <div className="result-celebration__heading">
            <p>GYANEXIA TALENT HUNT 2026</p>
            <h2>🏆 Result Celebration</h2>
            <h3>Sunday, 20 December 2026</h3>
            <span>Celebrating Talent, Rewarding Excellence</span>
          </div>
          {celebrationDay ? (
            <p className="celebration-day-message">🎉 The Celebration Day Is Here! 🎉</p>
          ) : (
            <div className="celebration-countdown" aria-label="Time until result celebration">
              {Object.entries(countdown).map(([label, value]) => (
                <div className="celebration-countdown__unit" key={label}>
                  <strong>{String(value).padStart(2, "0")}</strong>
                  <span>{label}</span>
                </div>
              ))}
            </div>
          )}
          <p className="celebration-stay-tuned">Stay Tuned!</p>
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
