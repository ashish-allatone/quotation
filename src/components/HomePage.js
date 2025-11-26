// src/pages/HomePage.jsx
import React from "react";
import { useNavigate } from "react-router-dom";
import "./HomePage.css";

import AppLogo from '../App Logo.png';
export default function HomePage() {
  const navigate = useNavigate();

  return (
    <div className="home-page container-fluid py-5">
      <div className="home-card p-4 rounded shadow-sm text-center">
        <img
          src={AppLogo}
          alt="App Logo"
          className="home-logo mb-3"
          onError={(e) => {
            // fallback to nothing if not found
            e.target.style.display = "none";
          }}
        />

        <h1 className="home-title mb-1">SKIPPER CARPET HOUSE</h1>
        <h4 className="home-subtitle mb-4">Choose a module to continue</h4>

        <div className="d-flex justify-content-center gap-3 flex-wrap">
          <button
            className="btn btn-primary btn-lg module-btn"
            onClick={() => navigate("/quotation")}
          >
            Quotation
          </button>

          <button
            className="btn btn-outline-primary btn-lg module-btn"
            onClick={() => navigate("/delivery-challan")}
          >
            Delivery Challan
          </button>
        </div>

        <div className="mt-4 text-muted small">
          Click a tile to open the selected page.
        </div>
      </div>
    </div>
  );
}
