import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import HomePage from "./components/HomePage";
import QuotationPage from "./components/QuotationPage";
import DeliveryChallanPage from "./components/DeliveryChallanPage";


function App() {
  return(
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage/>} />
        <Route path="/quotation" element={<QuotationPage />} />
        <Route path="/delivery-challan" element={<DeliveryChallanPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App;
