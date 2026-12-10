import { useEffect, useState } from "react";

import {
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  authApi,
  admitCardApi,
  fetchPdfWithRetry,
  queryApi,
  API_BASE_URL,
} from "../services/api";

import "./StudentDashboard.css";

export default function StudentDashboard() {
  const navigate = useNavigate();
  const location = useLocation();

  /*
   * ==========================================
   * STATE
   * ==========================================
   */

  const [student, setStudent] = useState(null);

  const [registrations, setRegistrations] =
    useState([]);

  const [queries, setQueries] = useState([]);

  const [results, setResults] = useState([]);

  const [error, setError] = useState("");

  const [registrationError, setRegistrationError] =
    useState("");

  const [queryError, setQueryError] =
    useState("");

  const [resultsError, setResultsError] =
    useState("");

  const [isLoading, setIsLoading] =
    useState(true);

  const [registrationLoading, setRegistrationLoading] =
    useState(true);

  const [queryLoading, setQueryLoading] =
    useState(true);

  const [resultsLoading, setResultsLoading] =
    useState(true);

  const [admitCards, setAdmitCards] = useState([]);

  const [admitCardsLoading, setAdmitCardsLoading] =
    useState(true);

  const [admitCardsError, setAdmitCardsError] =
    useState("");

  const [downloadingRegistrationId, setDownloadingRegistrationId] =
    useState("");

  const [admitCardServerOffset, setAdmitCardServerOffset] =
    useState(0);

  const [admitCardNow, setAdmitCardNow] =
    useState(Date.now());


  /*
   * ==========================================
   * LOAD MY REGISTRATIONS
   * ==========================================
   */

  const loadMyRegistrations = async () => {
    try {
      setRegistrationLoading(true);
      setRegistrationError("");

      const response = await fetch(
        `${API_BASE_URL}/registrations/my`,
        {
          method: "GET",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.message ||
            "Unable to load your registrations."
        );
      }

      console.log(
        "My registrations:",
        data
      );

      setRegistrations(
        Array.isArray(data?.registrations)
          ? data.registrations
          : []
      );
    } catch (requestError) {
      console.error(
        "Registration loading error:",
        requestError
      );

      setRegistrationError(
        requestError.message ||
          "Unable to load your registrations."
      );
    } finally {
      setRegistrationLoading(false);
    }
  };


  /*
   * ==========================================
   * LOAD PUBLISHED RESULTS
   * ==========================================
   */

  const loadStudentResults = async () => {
    try {
      setResultsLoading(true);
      setResultsError("");

      const response = await fetch(
        `${API_BASE_URL}/results/student`,
        {
          method: "GET",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.message ||
            "Unable to load your results."
        );
      }

      setResults(
        Array.isArray(data?.results)
          ? data.results
          : []
      );
    } catch (requestError) {
      console.error(
        "Results loading error:",
        requestError
      );

      setResultsError(
        requestError.message ||
          "Unable to load your results."
      );
    } finally {
      setResultsLoading(false);
    }
  };

  /*
   * ==========================================
   * LOAD MY ADMIT CARDS
   * ==========================================
   */

  const loadMyAdmitCards = async () => {
    try {
      setAdmitCardsLoading(true);
      setAdmitCardsError("");

      const data = await admitCardApi.mine();

      const serverTime = Date.parse(data?.serverTime);
      if (Number.isFinite(serverTime)) {
        setAdmitCardServerOffset(serverTime - Date.now());
      }

      setAdmitCards(
        Array.isArray(data?.cards)
          ? data.cards
          : []
      );
    } catch (requestError) {
      setAdmitCardsError(
        requestError.message ||
          "Unable to load your admit cards."
      );
    } finally {
      setAdmitCardsLoading(false);
    }
  };

  const downloadMyAdmitCard = async (registrationId) => {
    try {
      setAdmitCardsError("");
      setDownloadingRegistrationId(registrationId);

      const response = await fetchPdfWithRetry(
        `${API_BASE_URL}/admit-cards/student/${encodeURIComponent(registrationId)}/download`,
        { credentials: "include" }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data?.message || "Admit card is currently unavailable.");
      }

      const pdf = await response.blob();
      const pdfUrl = URL.createObjectURL(pdf);
      const link = document.createElement("a");
      link.href = pdfUrl;
      link.download = `Gyanexia_Admit_Card_${registrationId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(pdfUrl), 60_000);
    } catch (requestError) {
      setAdmitCardsError(
        requestError.message ||
          "Unable to download your admit card. Please try again."
      );
    } finally {
      setDownloadingRegistrationId("");
    }
  };


  /*
   * ==========================================
   * LOAD STUDENT QUERIES
   * ==========================================
   */

  const loadQueries = async () => {
    try {
      setQueryLoading(true);
      setQueryError("");

      const data = await queryApi.mine();

      console.log(
        "Student queries:",
        data
      );

      setQueries(
        Array.isArray(data?.queries)
          ? data.queries
          : []
      );
    } catch (requestError) {
      console.error(
        "Query loading error:",
        requestError
      );

      setQueryError(
        requestError.message ||
          "Unable to load your queries."
      );
    } finally {
      setQueryLoading(false);
    }
  };


  /*
   * ==========================================
   * LOAD STUDENT
   * ==========================================
   */

  useEffect(() => {
    let isActive = true;

    authApi
      .me()
      .then(({ user }) => {
        if (isActive) {
          setStudent(user);
        }
      })
      .catch((requestError) => {
        if (
          requestError.status === 401
        ) {
          navigate(
            "/login",
            {
              replace: true,
              state: {
                message:
                  "Please log in to access your dashboard.",
              },
            }
          );
        } else if (isActive) {
          setError(
            requestError.message ||
              "Unable to load your profile."
          );
        }
      })
      .finally(() => {
        if (isActive) {
          setIsLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [navigate]);


  /*
   * ==========================================
   * LOAD DASHBOARD DATA
   * ==========================================
   */

  useEffect(() => {
    if (!student) {
      return;
    }

    loadMyRegistrations();
    loadStudentResults();
    loadQueries();
    loadMyAdmitCards();

    const admitCardRefresh = window.setInterval(
      loadMyAdmitCards,
      60_000
    );

    return () => window.clearInterval(admitCardRefresh);
  }, [student]);

  useEffect(() => {
    const clock = window.setInterval(
      () => setAdmitCardNow(Date.now()),
      1000
    );

    return () => window.clearInterval(clock);
  }, []);

  const isAdmitCardOpen = (card) => (
    Boolean(card?.eligible && card?.enabled) &&
    (Boolean(card.available) ||
      admitCardNow + admitCardServerOffset >= Date.parse(card.releaseAt))
  );


  /*
   * ==========================================
   * LOADING
   * ==========================================
   */

  if (isLoading) {
    return (
      <section className="dashboard-loading">
        <div className="dashboard-loading-card">
          <div className="dashboard-spinner"></div>

          <h2>
            Loading your dashboard...
          </h2>

          <p>
            Please wait while we load your
            Gyanexia learning space.
          </p>
        </div>
      </section>
    );
  }


  /*
   * ==========================================
   * ERROR
   * ==========================================
   */

  if (error) {
    return (
      <section className="dashboard-loading">
        <div className="dashboard-error-card">
          <div className="dashboard-error-icon">
            ⚠️
          </div>

          <h2>
            Unable to load dashboard
          </h2>

          <p>{error}</p>

          <button
            type="button"
            onClick={() => window.location.reload()}
          >
            Try Again
          </button>
        </div>
      </section>
    );
  }


  if (!student) {
    return null;
  }


  /*
   * ==========================================
   * RENDER
   * ==========================================
   */

  return (
    <section className="student-dashboard">

      {/* ======================================
          HEADER
      ====================================== */}

      <div className="dashboard-header">

        <div>
          <p className="dashboard-kicker">
            STUDENT DASHBOARD
          </p>

          <h1>
            Welcome, {student.name}
          </h1>

          <p className="dashboard-subtitle">
            Here is your Gyanexia learning space.
          </p>
        </div>

      </div>


      {/* ======================================
          NOTICE
      ====================================== */}

      {location.state?.message && (
        <p className="dashboard-notice">
          ✓ {location.state.message}
        </p>
      )}


      {/* ======================================
          PROFILE
      ====================================== */}

      <div className="student-info-card">

        <h2>
          My Profile
        </h2>

        <dl>

          <div>
            <dt>Name</dt>
            <dd>
              {student.name}
            </dd>
          </div>


          <div>
            <dt>Class</dt>
            <dd>
              Class {student.class}
            </dd>
          </div>


          <div>
            <dt>Mobile Number</dt>
            <dd>
              {student.mobileNumber}
            </dd>
          </div>


          <div>
            <dt>Medium</dt>
            <dd>
              {student.medium || "—"}
            </dd>
          </div>


          <div>
            <dt>School / Coaching</dt>
            <dd>
              {student.schoolOrCoaching || "—"}
            </dd>
          </div>

        </dl>

      </div>


      {/* ======================================
          DASHBOARD GRID
      ====================================== */}

      <div className="dashboard-grid">


        {/* ======================================
            MY COMPETITIONS
        ====================================== */}

        <article className="dashboard-card student-my-competitions-card">

          <div className="dashboard-card-icon">
            ✦
          </div>

          <h2>
            My Competitions
          </h2>

          <p className="dashboard-card-description">
            Your registered competitions will
            appear here.
          </p>


          {/* LOADING */}

          {registrationLoading && (
            <div className="dashboard-card-loading">
              <div className="small-spinner"></div>
              <span>
                Loading your registrations...
              </span>
            </div>
          )}


          {/* ERROR */}

          {!registrationLoading &&
            registrationError && (
              <div className="dashboard-inline-error">

                <p>
                  {registrationError}
                </p>

                <button
                  type="button"
                  onClick={
                    loadMyRegistrations
                  }
                >
                  Try Again
                </button>

              </div>
            )}


          {/* EMPTY */}

          {!registrationLoading &&
            !registrationError &&
            registrations.length === 0 && (
              <div className="dashboard-empty-state">

                <div className="empty-state-icon">
                  ✦
                </div>

                <h3>
                  No registrations yet
                </h3>

                <p>
                  Your registered competitions
                  will appear here.
                </p>

              </div>
            )}


          {/* REGISTERED COMPETITIONS */}

          {!registrationLoading &&
            !registrationError &&
            registrations.length > 0 && (

              <div className="student-registration-list">

                {registrations.map(
                  (registration) => {

                    const competition =
                      registration.competition;

                    return (

                      <div
                        className="student-registration-item"
                        key={registration._id}
                      >

                        {/* Competition Name */}

                        <div className="registration-competition-info">

                          <h3>
                            {competition?.name ||
                              "Competition"}
                          </h3>

                          {competition?.examDate && (
                            <p>
                              Exam:{" "}
                              {competition.examDate}
                            </p>
                          )}

                        </div>


                        <div className="registration-meta">

                          <span className="registered-badge">
                            <span className="registered-check">
                              ✓
                            </span>

                            Registered
                          </span>


                          {registration.registrationId && (
                            <div className="registration-id">

                              <span>
                                Registration ID
                              </span>

                              <strong>
                                {
                                  registration.registrationId
                                }
                              </strong>

                            </div>
                          )}

                        </div>

                      </div>
                    );
                  }
                )}

              </div>
            )}

        </article>


        {/* ======================================
            MY ADMIT CARDS
        ====================================== */}

        <article className="dashboard-card student-admit-cards-card">

          <div className="dashboard-card-icon">
            🎫
          </div>

          <h2>
            My Admit Cards
          </h2>

          <p className="dashboard-card-description">
            Download your official admit card without entering your details again.
          </p>

          {admitCardsLoading && (
            <div className="dashboard-card-loading">
              <div className="small-spinner"></div>
              <span>Checking admit card availability...</span>
            </div>
          )}

          {!admitCardsLoading && admitCardsError && (
            <div className="dashboard-inline-error">
              <p>{admitCardsError}</p>
              <button type="button" onClick={loadMyAdmitCards}>Try Again</button>
            </div>
          )}

          {!admitCardsLoading && !admitCardsError && admitCards.length === 0 && (
            <div className="dashboard-empty-state">
              <div className="empty-state-icon">🎫</div>
              <h3>No admit cards yet</h3>
              <p>Your eligible competition registrations will appear here.</p>
            </div>
          )}

          {!admitCardsLoading && !admitCardsError && admitCards.length > 0 && (
            <div className="student-admit-card-list">
              {admitCards.map((card) => {
                const cardOpen = isAdmitCardOpen(card);

                return (
                  <div className="student-admit-card-item" key={card.registrationId || card.competition?.name}>
                    <div>
                      <h3>{card.competition?.name || "Gyanexia Talent Hunt 2026"}</h3>
                      <p>Registration Number: <strong>{card.registrationId || "—"}</strong></p>
                      <p>{card.name} · Class {card.class}</p>
                      <p>Exam Date: {card.competition?.examDate || "13 December 2026"}</p>
                    </div>
                    <div className="student-admit-card-action">
                      {!card.eligible && <span className="student-admit-card-status student-admit-card-status--unavailable">Not eligible for an admit card</span>}
                      {card.eligible && !card.enabled && <span className="student-admit-card-status student-admit-card-status--unavailable">Downloads are temporarily unavailable</span>}
                      {card.eligible && card.enabled && !cardOpen && <span className="student-admit-card-status">Available {new Date(card.releaseAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST</span>}
                      <button
                        type="button"
                        className="student-admit-card-download"
                        disabled={!cardOpen || downloadingRegistrationId === card.registrationId}
                        onClick={() => downloadMyAdmitCard(card.registrationId)}
                      >
                        {downloadingRegistrationId === card.registrationId ? "Preparing PDF..." : "Download Admit Card"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

        </article>


        {/* ======================================
            MY RESULTS
        ====================================== */}

        <article className="dashboard-results-card">

          <div className="dashboard-results-icon">
            🏆
          </div>

          <div className="dashboard-results-header">

            <p className="student-section-eyebrow">
              PERFORMANCE
            </p>

            <h2>
              My Results
            </h2>

            <p>
              Your published competition results.
            </p>

          </div>


          {/* LOADING */}

          {resultsLoading && (
            <div className="student-results-message">
              <div className="small-spinner"></div>

              <p>
                Loading your results...
              </p>
            </div>
          )}


          {/* ERROR */}

          {!resultsLoading &&
            resultsError && (

              <div className="student-results-error">

                <p>
                  {resultsError}
                </p>

                <button
                  type="button"
                  onClick={
                    loadStudentResults
                  }
                >
                  Try Again
                </button>

              </div>
            )}


          {/* EMPTY */}

          {!resultsLoading &&
            !resultsError &&
            results.length === 0 && (

              <div className="student-results-message">

                <div className="student-results-empty-icon">
                  🏆
                </div>

                <h3>
                  No published results yet
                </h3>

                <p>
                  Your results will appear here
                  once they are published.
                </p>

              </div>
            )}


          {/* RESULTS */}

          {!resultsLoading &&
            !resultsError &&
            results.length > 0 && (

              <div className="student-results-list">

                {results.map(
                  (result) => (

                    <div
                      className="student-result-item"
                      key={result._id}
                    >

                      <div className="student-result-main">

                        <h3>
                          {result.competition?.name ||
                            "Competition"}
                        </h3>

                        <p>
                          Published Result
                        </p>

                      </div>


                      <div className="student-result-stat">

                        <span>
                          Marks
                        </span>

                        <strong>
                          {result.marks ?? 0}
                          {" / "}
                          {result.totalMarks ||
                            result.competition?.totalMarks ||
                            "—"}
                        </strong>

                      </div>


                      <div className="student-result-stat">

                        <span>
                          Rank
                        </span>

                        <strong>
                          {result.rank
                            ? `#${result.rank}`
                            : "—"}
                        </strong>

                      </div>


                      <span className="student-result-published">
                        ✓ Published
                      </span>

                    </div>
                  )
                )}

              </div>
            )}

        </article>


        {/* ======================================
            CERTIFICATES
        ====================================== */}

        <article className="dashboard-card">

          <div className="dashboard-card-icon">
            📜
          </div>

          <h2>
            Certificates
          </h2>

          <p className="dashboard-card-description">
            Your certificates will appear here.
          </p>

          <div className="dashboard-coming-soon">
            Coming soon
          </div>

        </article>


        {/* ======================================
            ANNOUNCEMENTS
        ====================================== */}

        <article className="dashboard-card">

          <div className="dashboard-card-icon">
            📢
          </div>

          <h2>
            Announcements
          </h2>

          <p className="dashboard-card-description">
            Important Gyanexia announcements
            will appear here.
          </p>

          <div className="dashboard-coming-soon">
            No new announcements
          </div>

        </article>


        {/* ======================================
            MY QUERIES
        ====================================== */}

        <article className="dashboard-card student-queries-card">

          <div className="dashboard-card-icon">
            💬
          </div>

          <h2>
            My Queries
          </h2>

          <p className="dashboard-card-description">
            Track your submitted queries and
            admin responses.
          </p>


          {/* LOADING */}

          {queryLoading && (
            <div className="dashboard-card-loading">

              <div className="small-spinner"></div>

              <span>
                Loading your queries...
              </span>

            </div>
          )}


          {/* ERROR */}

          {!queryLoading &&
            queryError && (
              <div className="dashboard-inline-error">

                <p>
                  {queryError}
                </p>

                <button
                  type="button"
                  onClick={loadQueries}
                >
                  Try Again
                </button>

              </div>
            )}


          {/* NO QUERIES */}

          {!queryLoading &&
            !queryError &&
            queries.length === 0 && (

              <div className="dashboard-empty-state">

                <div className="empty-state-icon">
                  💬
                </div>

                <h3>
                  No queries yet
                </h3>

                <p>
                  You have not submitted
                  any queries yet.
                </p>

              </div>
            )}


          {/* QUERIES */}

          {!queryLoading &&
            !queryError &&
            queries.length > 0 && (

              <div className="student-query-list">

                {queries.map(
                  (query) => (

                    <div
                      className="student-query-item"
                      key={query._id}
                    >

                      <div className="student-query-header">

                        <strong>
                          Your Query
                        </strong>

                        <span
                          className={`student-query-status ${
                            query.status ||
                            "pending"
                          }`}
                        >
                          {query.status ||
                            "Pending"}
                        </span>

                      </div>


                      <p className="student-query-text">

                        {query.message ||
                          query.query ||
                          "No query text available."}

                      </p>


                      {query.adminReply ? (

                        <div className="student-query-reply">

                          <strong>
                            Admin Reply
                          </strong>

                          <p>
                            {query.adminReply}
                          </p>

                        </div>

                      ) : (

                        <div className="student-query-pending">

                          <strong>
                            Admin Reply
                          </strong>

                          <p>
                            Waiting for admin
                            response...
                          </p>

                        </div>

                      )}


                      {query.createdAt && (

                        <small className="student-query-date">

                          Submitted:{" "}

                          {new Date(
                            query.createdAt
                          ).toLocaleString()}

                        </small>

                      )}

                    </div>
                  )
                )}

              </div>
            )}

        </article>

      </div>

    </section>
  );
}
