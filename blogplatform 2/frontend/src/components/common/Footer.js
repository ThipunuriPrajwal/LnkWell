import React from 'react';
import { Link } from 'react-router-dom';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <div className="footer-logo">
              <span>✒</span> Inkwell
            </div>
            <p className="footer-tagline">
              A platform for curious minds. Read, write, and connect with ideas that matter.
            </p>
          </div>
          <div className="footer-col">
            <h4>Explore</h4>
            <Link to="/">Home</Link>
            <Link to="/search">Search</Link>
            <Link to="/category/technology">Technology</Link>
            <Link to="/category/design">Design</Link>
          </div>
          <div className="footer-col">
            <h4>Account</h4>
            <Link to="/login">Sign In</Link>
            <Link to="/register">Get Started</Link>
            <Link to="/saved">Saved Articles</Link>
          </div>
        </div>
        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} Inkwell. Built with the MERN stack.</p>
        </div>
      </div>
    </footer>
  );
}
