import { Link } from 'react-router-dom';

export const AuthFrame = ({ children }) => (
  <div className="auth-wrap">
    <Link to="/" className="auth-brand" aria-label="KitBridge home">
      <span className="brand-mark" aria-hidden="true">
        KB
      </span>
      <span className="brand-copy">
        <span className="brand-name">KitBridge</span>
        <span className="brand-caption">Equipment, in sync</span>
      </span>
    </Link>
    <div className="auth-layout">
      <section className="auth-story">
        <div>
          <span className="auth-eyebrow">SPORTS EQUIPMENT MANAGEMENT</span>
          <h2>Keep your team moving.</h2>
          <p>
            One clear place to request, issue, and return the equipment your
            community depends on.
          </p>
        </div>
        <div className="auth-court" aria-hidden="true" />
      </section>
      {children}
    </div>
  </div>
);
