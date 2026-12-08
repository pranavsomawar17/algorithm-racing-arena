import { Sparkles } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <Sparkles size={15} color="#245B85" />
          <span>Multiplayer Algorithm Racing Arena</span>
          <span className="codyza-pill">Powered by Codyza</span>
        </div>
        <div>
          Synchronized competitive coding rooms with isolated execution. Compete. Code. Conquer.
        </div>
      </div>
    </footer>
  );
}
