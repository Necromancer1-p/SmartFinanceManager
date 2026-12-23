import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Accordion } from 'react-bootstrap';
import { BarChart3, ShieldCheck, Zap, ArrowRight, CheckCircle2 } from 'lucide-react';

function Home() {
  const [text, setText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [loopNum, setLoopNum] = useState(0);
  const [typingSpeed, setTypingSpeed] = useState(150);

  const user = localStorage.getItem('username'); // Check if logged in

  // --- Typewriter Effect Logic ---
  useEffect(() => {
    const messages = ["Track Expenses.", "Analyze Income.", "Build Wealth.", "Save Smartly."];
    
    const handleType = () => {
      const i = loopNum % messages.length;
      const fullText = messages[i];

      setText(isDeleting 
        ? fullText.substring(0, text.length - 1) 
        : fullText.substring(0, text.length + 1)
      );

      // Speed control
      setTypingSpeed(isDeleting ? 50 : 150);

      if (!isDeleting && text === fullText) {
        setTimeout(() => setIsDeleting(true), 2000); // Wait at end of word
      } else if (isDeleting && text === '') {
        setIsDeleting(false);
        setLoopNum(loopNum + 1);
      }
    };

    const timer = setTimeout(handleType, typingSpeed);
    return () => clearTimeout(timer);
  }, [text, isDeleting, loopNum, typingSpeed]);

  return (
    <>
      {/* --- NEW BACKGROUND: Floating Aura Orbs --- */}
      <div className="home-bg-container">
        <div className="orb"></div>
        <div className="orb"></div>
        <div className="orb"></div>
      </div>

      <div className="container" style={{ position: 'relative', zIndex: 1 }}>
        
        {/* --- HERO SECTION --- */}
        <div className="row align-items-center mb-5 mt-5" style={{ minHeight: '80vh' }}>
            <div className="col-lg-6 animate__animated animate__fadeInLeft">
                <span className="badge bg-primary bg-opacity-10 text-primary mb-3 px-3 py-2 rounded-pill border border-primary">
                    🚀 The #1 Finance App for You
                </span>
                <h1 className="display-3 fw-bold mb-3 lh-1">
                    Master Your <br />
                    <span className="gradient-text">Money Today</span>
                </h1>
                <p className="lead opacity-75 mb-4 fs-4">
                    Stop wondering where your salary went. <br />
                    <span className="text-primary fw-bold typing-text">{text}</span>
                </p>
                
                <div className="d-grid gap-2 d-sm-flex justify-content-sm-start">
                    {user ? (
                        <Link to="/dashboard" className="btn btn-primary btn-lg px-5 py-3 rounded-pill shadow-lg fw-bold d-inline-flex align-items-center gap-2">
                            Go to Dashboard <ArrowRight size={18} />
                        </Link>
                    ) : (
                        <Link to="/register" className="btn btn-primary btn-lg px-5 py-3 rounded-pill shadow-lg fw-bold d-inline-flex align-items-center gap-2">
                            Get Started Free <ArrowRight size={18} />
                        </Link>
                    )}
                </div>
                
                <div className="mt-4 small opacity-75 d-flex align-items-center gap-3">
                    <span className="d-inline-flex align-items-center gap-1"><CheckCircle2 size={15} className="text-success" /> No credit card required</span>
                    <span className="d-inline-flex align-items-center gap-1"><CheckCircle2 size={15} className="text-success" /> 100% Secure</span>
                </div>
            </div>
            
            <div className="col-lg-6 mt-5 mt-lg-0 animate__animated animate__fadeInRight">
                <div className="position-relative">
                    {/* Background Blob */}
                    <div className="position-absolute top-0 start-0 w-100 h-100 bg-primary rounded-circle" 
                         style={{ filter: 'blur(70px)', opacity: 0.2, zIndex: -1 }}></div>
                    <img src="https://images.unsplash.com/photo-1579621970795-87facc2f976d?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80" 
                         className="img-fluid rounded-4 shadow-lg" 
                         alt="Finance Hero" />
                </div>
            </div>
        </div>

        {/* --- FEATURES SECTION --- */}
        <div className="row g-4 py-5 row-cols-1 row-cols-md-3">
            <div className="col animate__animated animate__fadeInUp animate__delay-1s">
                <div className="card h-100 feature-card p-4">
                    <div className="mb-3 rounded-circle d-inline-flex align-items-center justify-content-center text-primary" 
                         style={{ width: '60px', height: '60px', background: 'var(--feature-icon-bg)' }}>
                        <BarChart3 size={28} />
                    </div>
                    <h3 className="fw-bold">Smart Analytics</h3>
                    <p className="opacity-75">Visual charts that break down your spending habits. See exactly where every rupee goes.</p>
                </div>
            </div>
            
            <div className="col animate__animated animate__fadeInUp animate__delay-2s">
                <div className="card h-100 feature-card p-4">
                    <div className="mb-3 rounded-circle d-inline-flex align-items-center justify-content-center text-primary" 
                         style={{ width: '60px', height: '60px', background: 'var(--feature-icon-bg)' }}>
                        <ShieldCheck size={28} />
                    </div>
                    <h3 className="fw-bold">Bank-Grade Security</h3>
                    <p className="opacity-75">Your data is encrypted and protected with HTTP-only JWT cookies and email verification.</p>
                </div>
            </div>
            
            <div className="col animate__animated animate__fadeInUp animate__delay-3s">
                <div className="card h-100 feature-card p-4">
                    <div className="mb-3 rounded-circle d-inline-flex align-items-center justify-content-center text-primary" 
                         style={{ width: '60px', height: '60px', background: 'var(--feature-icon-bg)' }}>
                        <Zap size={28} />
                    </div>
                    <h3 className="fw-bold">Real-Time Sync</h3>
                    <p className="opacity-75">Add a transaction and see your balance update instantly. Export PDF or CSV anytime.</p>
                </div>
            </div>
        </div>

        {/* --- TESTIMONIALS SECTION --- */}
        <div className="py-5">
            <div className="text-center mb-5">
                <h2 className="fw-bold display-6">Trusted by Smart Spenders 🌟</h2>
                <p className="lead opacity-75">Join thousands who are saving more every month.</p>
            </div>
            
            <div className="row g-4">
                {[
                    { name: "Rohan Das", text: "This app changed how I save money. The charts are super easy to understand!" },
                    { name: "Priya Sharma", text: "I love the dark mode! It's the best finance tracker I have used in India." },
                    { name: "Amit Verma", text: "Finally, I know where my salary disappears. Highly recommended!" }
                ].map((person, idx) => (
                    <div className="col-md-4" key={idx}>
                        <div className="card testimonial-card h-100 p-4">
                            <div className="d-flex align-items-center mb-3">
                                <img src={`https://ui-avatars.com/api/?name=${person.name}&background=random`} 
                                     className="rounded-circle me-3" width="50" alt={person.name} />
                                <div>
                                    <h6 className="fw-bold mb-0">{person.name}</h6>
                                    <small className="text-warning">⭐⭐⭐⭐⭐</small>
                                </div>
                            </div>
                            <p className="fst-italic opacity-75">"{person.text}"</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>

        {/* --- FAQ SECTION --- */}
        <div className="py-5">
            <div className="row justify-content-center">
                <div className="col-lg-8">
                    <div className="text-center mb-5">
                        <h2 className="fw-bold display-6">Got Questions? 🤔</h2>
                        <p className="opacity-75">We have got answers.</p>
                    </div>

                    <Accordion defaultActiveKey="0" className="shadow-sm rounded-4">
                        <Accordion.Item eventKey="0">
                            <Accordion.Header>Is this app really free?</Accordion.Header>
                            <Accordion.Body className="opacity-75">
                                <strong>Yes!</strong> Smart Finance Manager is 100% free for individual users. You can track unlimited transactions without paying a single rupee.
                            </Accordion.Body>
                        </Accordion.Item>
                        <Accordion.Item eventKey="1">
                            <Accordion.Header>Is my data secure?</Accordion.Header>
                            <Accordion.Body className="opacity-75">
                                Absolutely. We use industry-standard encryption to protect your account. We never share your financial data with advertisers or third parties.
                            </Accordion.Body>
                        </Accordion.Item>
                        <Accordion.Item eventKey="2">
                            <Accordion.Header>Can I export my data?</Accordion.Header>
                            <Accordion.Body className="opacity-75">
                                Yes, you can export all your transaction history to a <strong>CSV/Excel file</strong> with just one click from your Dashboard.
                            </Accordion.Body>
                        </Accordion.Item>
                    </Accordion>
                </div>
            </div>
        </div>

        {/* --- CTA FOOTER --- */}
        <div className="my-5 p-5 rounded-4 text-center text-white animate__animated animate__fadeInUp" 
             style={{ background: 'linear-gradient(to right, #6a11cb, #2575fc)', boxShadow: '0 20px 50px rgba(37, 117, 252, 0.3)' }}>
            <h2 className="fw-bold mb-3">Ready to Take Control? 🚀</h2>
            <p className="fs-5 mb-4 opacity-75">Join for free and start tracking your wealth today.</p>
            <Link to="/register" className="btn btn-light btn-lg rounded-pill px-5 fw-bold text-primary shadow">
                Create Free Account
            </Link>
        </div>

      </div>
    </>
  );
}

export default Home;