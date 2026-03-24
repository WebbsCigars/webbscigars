import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import Header from '@/components/Header';
import Footer from '@/components/Footer';

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-[#0D0D0D]">
      <Header />
      <div className="pt-32 pb-20 max-w-2xl mx-auto px-6 text-center">
        <h1 className="text-[#C9A961] font-serif text-8xl mb-4">404</h1>
        <p className="text-[#8B7355] font-serif text-xl mb-8">This page has gone up in smoke.</p>
        <Link to="/" className="inline-block px-10 py-4 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.3em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all">
          Return Home
        </Link>
      </div>
      <Footer />
    </div>
  );
};

export default NotFound;
