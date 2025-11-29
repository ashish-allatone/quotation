import AppLogo from '../App Logo.png';
import React, { useState , useRef, useEffect} from "react";
import DataTable from "react-data-table-component";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { saveAs } from "file-saver";
import { Capacitor } from '@capacitor/core';
import { blobToBase64, saveAndOpen } from './CapacitorFileHelpers';
import { useNavigate } from "react-router-dom";
import "./DeliveryChallanPage.css";

const DeliveryChallanPage = () => {
  const navigate = useNavigate();
  const isNative = () => Boolean(Capacitor?.isNativePlatform && Capacitor.isNativePlatform());
  // Header / Company Info (left aligned)
  const [companyName, setCompanyName] = useState("SKIPPER CARPET HOUSE");
  const [companyAddress, setCompanyAddress] = useState("1,ANIL SURPATH ULIYAN,KADMA-JSR");
  const [companyContact, setCompanyContact] = useState("7903145661 / 8252411198");
  const [companyGst, setCompanyGst] = useState("N/A");

  // Challan meta
  const [challanNo, setChallanNo] = useState("");
  const [challanDate, setChallanDate] = useState(
    new Date().toISOString().slice(0, 10)
  );

  // Consignee
  const [toName, setToName] = useState("");
  const [toAddress, setToAddress] = useState("");
  const [toGst, setToGst] = useState("");

  // Table rows (only description, qty, unit)
  const [rows, setRows] = useState([]);

  // Add-row form state (no hsn, rate, amount)
  const [newRow, setNewRow] = useState({
    description: "",
    qty: "",
    unit: "",
  });

  // Transport details (only mode and vehicle)
  const [transportMode, setTransportMode] = useState("");
  const [vehicleNo, setVehicleNo] = useState("");

  // Signature fields
  const [receiverName, setReceiverName] = useState("");
  const [receiverDateTime, setReceiverDateTime] = useState("");

  // Watermark url (same as Quotation)
  const [watermarkUrl] = useState(AppLogo);

  // Alert state for row added feedback (Bootstrap alert)
const [showAlert, setShowAlert] = useState(false);
const alertTimerRef = useRef(null);

// Cleanup the alert timer on unmount to avoid leaks
useEffect(() => {
  return () => {
    if (alertTimerRef.current) {
      clearTimeout(alertTimerRef.current);
      alertTimerRef.current = null;
    }
  };
}, []);


  const addRow = () => {
  const nextSN = Array.isArray(rows) && rows.length ? Math.max(...rows.map(r => r.sn)) + 1 : 1;
  const r = {
    sn: nextSN,
    description: newRow.description,
    qty: Number(newRow.qty) || 0,
    unit: newRow.unit || "",
  };
  setRows((p) => [...p, r]);
  setNewRow({ description: "", qty: "", unit: "" });

  // Show alert
  setShowAlert(true);
  // Clear any existing timer
  if (alertTimerRef.current) {
    clearTimeout(alertTimerRef.current);
  }
  // Auto-hide after 3 seconds
  alertTimerRef.current = setTimeout(() => {
    setShowAlert(false);
    alertTimerRef.current = null;
  }, 3000);
};


  const deleteRow = (sn) =>
    setRows((p) => p.filter((r) => r.sn !== sn).map((r, i) => ({ ...r, sn: i + 1 })));

  const updateRowField = (sn, field, value) => {
    setRows((prev) =>
      prev.map((r) =>
        r.sn !== sn
          ? r
          : {
              ...r,
              [field]: field === "qty" ? Number(value || 0) : value,
            }
      )
    );
  };

  // Table columns (no HSN, Rate, Amount)
  const columns = [
    { name: "S. No.", selector: (r) => r.sn, width: "80px", center: true },
    {
      name: "Description of Item",
      cell: (r) => (
        <input
          type="text"
          className="form-control form-control-sm"
          value={r.description}
          onChange={(e) => updateRowField(r.sn, "description", e.target.value)}
          style={{ minWidth: 180 }}
        />
      ),
      grow: 2,
    },
    {
      name: "Qty",
      cell: (r) => (
        <input
          type="number"
          className="form-control form-control-sm"
          value={r.qty}
          onChange={(e) => updateRowField(r.sn, "qty", e.target.value)}
          style={{ width: 150 }}
        />
      ),
      right: true,
      width: "150px",
    },
    {
      name: "Unit",
      cell: (r) => (
        <input
          className="form-control form-control-sm"
          value={r.unit}
          onChange={(e) => updateRowField(r.sn, "unit", e.target.value)}
          style={{ width: 150 }}
        />
      ),
      width: "150px",
    },
    {
      name: "Action",
      cell: (r) => (
        <button className="btn btn-sm btn-outline-danger" onClick={() => deleteRow(r.sn)}>
          Delete
        </button>
      ),
      button: true,
      ignoreRowClick: true,
      allowOverflow: true,
      width: "120px",
    },
  ];

  // Watermark helper (same as in your Quotation)
  const createImageDataUrlWithOpacity = (url, opacity = 0.12) =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "Anonymous";
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext("2d");
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.globalAlpha = opacity;
          ctx.drawImage(img, 0, 0);
          resolve(canvas.toDataURL("image/png"));
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = (e) => reject(new Error("Failed to load watermark image: " + e));
      img.src = url;
    });


// Export to PDF — updated: no company title, challan no below From
const exportToPDF = async () => {
  try{
  const doc = new jsPDF();

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const leftMargin = 14;
  const rightMargin = 14;
  const usableWidth = pageWidth - leftMargin - rightMargin;

  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  const companyTitle = companyName || "SKIPPER CARPET HOUSE";
  const companyLines = doc.splitTextToSize(companyTitle.toUpperCase(), usableWidth);
  let y = 16;
  companyLines.forEach((line, idx) => {
    doc.text(line, pageWidth / 2, y + idx * 8, { align: "center" });
  });
  y += companyLines.length * 8 + 6;

  // DELIVERY CHALLAN title (centered)
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("DELIVERY CHALLAN", pageWidth / 2, y, { align: "center" });
  y += 12;

  // === Two-column area: left = From (with challan no) & To stacked. right = Dt (date) ===
  const columnGap = 12;
  const leftColWidth = Math.floor((usableWidth * 0.62));
  const rightColWidth = Math.floor(usableWidth - leftColWidth - columnGap);

  const leftX = leftMargin;
  const rightX = leftMargin + leftColWidth + columnGap;

  // Start left column drawing
  let leftY = y + 6;
  doc.setFontSize(10);

  // --- FROM label
  doc.setFont("helvetica", "bold");
  doc.text("From:", leftX, leftY);
  leftY += 8;

  // DELIVERY CHALLAN NO. directly under From (as requested)
  doc.setFont("helvetica", "bold");
  doc.text("Challan No.:", leftX, leftY);
  doc.setFont("helvetica", "normal");
  // print challan value to the right of the label, ensure it doesn't overflow
  const challanValX = leftX + 24;
  doc.text(String(challanNo || ""), challanValX, leftY);
  leftY += 10;

  // Address (From) - wrap within left column
  doc.setFont("helvetica", "bold");
  doc.text("Address:", leftX, leftY);

  doc.setFont("helvetica", "normal");
  const addrValueX = leftX + 24;
  let addrMaxWidth = leftColWidth - 20;
  if (addrMaxWidth < 40) addrMaxWidth = Math.max(leftColWidth - 20, 40);
  const safeCompanyAddress = String(companyAddress || "").trim();
  const addressLines = safeCompanyAddress.length ? doc.splitTextToSize(safeCompanyAddress, addrMaxWidth) : [""];
  for (let i = 0; i < addressLines.length; i++) {
    doc.text(addressLines[i], addrValueX, leftY);
    leftY += 6;
  }
  leftY += 2;

  // Contact No.
  doc.setFont("helvetica", "bold");
  doc.text("Contact No.:", leftX, leftY);
  doc.setFont("helvetica", "normal");
  doc.text(String(companyContact || ""), addrValueX, leftY);
  leftY += 8;

  // GST No.
  doc.setFont("helvetica", "bold");
  doc.text("GST No.:", leftX, leftY);
  doc.setFont("helvetica", "normal");
  doc.text(String(companyGst || ""), addrValueX, leftY);
  leftY += 10;

  // spacer before TO
  leftY += 2;

  // --- TO block (left under From)
  doc.setFont("helvetica", "bold");
  doc.text("To:", leftX, leftY);
  leftY += 8;

  doc.setFont("helvetica", "bold");
  doc.text("Name of Party / Department:", leftX, leftY);

  doc.setFont("helvetica", "normal");
  const safeToName = String(toName || "").trim();
  const toNameLines = safeToName.length ? doc.splitTextToSize(safeToName, addrMaxWidth) : [""];
  for (let i = 0; i < toNameLines.length; i++) {
    doc.text(toNameLines[i], leftX + 55, leftY);
    leftY += 6;
  }
  leftY += 3;

  doc.setFont("helvetica", "bold");
  doc.text("Address:", leftX, leftY);


  doc.setFont("helvetica", "normal");
  const safeToAddress = String(toAddress || "").trim();
  const toAddrLines = safeToAddress.length ? doc.splitTextToSize(safeToAddress, addrMaxWidth) : [""];
  for (let i = 0; i < toAddrLines.length; i++) {
    doc.text(toAddrLines[i], leftX + 24, leftY);
    leftY += 6;
  }
  leftY += 3;

  doc.setFont("helvetica", "bold");
  doc.text("GST No.:", leftX, leftY);
  doc.setFont("helvetica", "normal");
  doc.text(String(toGst || ""), leftX + 24 , leftY);
  leftY += 8;

  // --- RIGHT column: Dt (date) only (top-right)
  let rightY = y + 6;
  doc.setFont("helvetica", "bold");
  doc.text("Date:", rightX + rightColWidth - 12, rightY, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.text(challanDate ? formatDate(challanDate) : "", rightX + rightColWidth - 4, rightY + 6, { align: "right" });
  rightY += 18;

  // Determine start Y for the table (use the larger of leftY and rightY)
  const tableStartY = Math.max(leftY, rightY) + 8;

  // === Table head & body (S. No., Description, Qty, Unit) ===
  const head = [["S. No.", "Description of Item", "Qty", "Unit"]];
  const body = (Array.isArray(rows) ? rows : []).map((r) => [
  r.sn,
  r.description,
  r.qty,
  r.unit,
]);

  const colWidths = [16, usableWidth * 0.62, usableWidth * 0.14, usableWidth * 0.14];

  autoTable(doc, {
  startY: tableStartY,
  head,
  body,
  theme: "grid",
  styles: { fontSize: 9, cellPadding: 3, overflow: "linebreak" },

  // Header: Black + Bold
  headStyles: { 
    fillColor: [255, 255, 255], 
    textColor: [0, 0, 0], 
    fontStyle: "bold" 
  },

  // Body: PURE BLACK text (fix for faded look)
  bodyStyles: {
    textColor: [0, 0, 0]  // <-- Add this line
  },

  columnStyles: {
    0: { cellWidth: colWidths[0], halign: "center" },
    1: { cellWidth: colWidths[1], halign: "left" },
    2: { cellWidth: colWidths[2], halign: "right" },
    3: { cellWidth: colWidths[3], halign: "center" },
  },

  tableWidth: "auto",
});


  // After table: compute where to draw the remaining sections.
  let finalY = doc.lastAutoTable ? doc.lastAutoTable.finalY : tableStartY;
  finalY += 8;

  // Estimate how much vertical space we need for Transport + Receiver + Supplier blocks.
  const estimatedLines = 3 + 4 + 3;
  const lineHeight = 6;
  const estimatedNeededSpace = estimatedLines * lineHeight + 24;

  const bottomMargin = 14;
  if (finalY + estimatedNeededSpace > pageHeight - bottomMargin) {
    doc.addPage();
    finalY = 20;
  }

  // === Transport details & signatures (left column, stacked vertically) ===
  let sectionY = finalY + 18;
  doc.setFont("helvetica", "bold");
  doc.text("Transport Details:", leftMargin, sectionY);
  sectionY += 8;
  doc.setFont("helvetica", "normal");
  doc.text(`- Mode of Transport: ${transportMode || ""}`, leftMargin + 6, sectionY);
  sectionY += 6;
  doc.text(`- Vehicle No.: ${vehicleNo || ""}`, leftMargin + 6, sectionY);
  sectionY += 12;

  // Receiver signature block (stacked)
  doc.setFont("helvetica", "bold");
  doc.text("Receiver's Signature", leftMargin, sectionY);
  sectionY += 8;
  doc.setFont("helvetica", "normal");
  doc.text(`Name: ${receiverName || "__________________"}`, leftMargin + 6, sectionY);
  sectionY += 8;
  doc.text(`Date & Time: ${receiverDateTime || "__________________"}`, leftMargin + 6, sectionY);
  sectionY += 12;

  // For Supplier (stacked vertically, left aligned)
  doc.setFont("helvetica", "bold");
  doc.text("For Supplier", leftMargin, sectionY);
  sectionY += 8;
  doc.setFont("helvetica", "normal");
  doc.text("Authorised Signatory", leftMargin + 6, sectionY);
  sectionY += 15;
  doc.text("(Stamp & Signature)", leftMargin + 6, sectionY);

  // === Watermark (same technique as before) ===
  if (watermarkUrl) {
    try {
      const wmDataUrl = await createImageDataUrlWithOpacity(watermarkUrl, 0.12);
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        const pw = doc.internal.pageSize.getWidth();
        const ph = doc.internal.pageSize.getHeight();
        const targetWidth = pw * 0.9;
        const targetHeight = targetWidth * 0.6;
        const x = (pw - targetWidth) / 2;
        const yWater = (ph - targetHeight) / 2;
        try {
          doc.addImage(wmDataUrl, "PNG", x, yWater, targetWidth, targetHeight, undefined, "FAST");
        } catch (addErr) {
          try {
            doc.addImage(wmDataUrl, "JPEG", x, yWater, targetWidth, targetHeight, undefined, "FAST");
          } catch (e) {
            console.warn("Failed to add watermark image to page", e);
          }
        }
      }
    } catch (err) {
      console.warn("Watermark creation failed, skipping watermark:", err);
    }
  }

  // doc.save(`delivery_challan_${challanNo || "export"}.pdf`);
  try {
    const pdfBlob = doc.output('blob');

    if (isNative()) {
      // Native: convert blob to base64 (no data: prefix) and save/open via Capacitor helpers
      const base64Data = await blobToBase64(pdfBlob); // returns only base64 string (no data: prefix)
      // saveAndOpen will write to Disk and trigger Share sheet (Directory.Documents)
      await saveAndOpen(base64Data, `delivery_challan_${challanNo || 'export'}.pdf`, 'application/pdf');
    } else {
      // Web: fallback to original behaviour
      doc.save(`delivery_challan_${challanNo || 'export'}.pdf`);
    }
  } catch (err) {
    console.error("Failed to save/share PDF:", err);
    // fallback to web save if possible
    try {
      doc.save(`delivery_challan_${challanNo || 'export'}.pdf`);
    } catch (e) {
      console.error("Fallback save also failed:", e);
    }
  }
}catch(err){
  console.error("exportToPDF failed:", err);
    // optionally show a visible alert in the UI so the user sees it on device:
    alert("PDF export failed: " + (err && err.message ? err.message : String(err)));
}
  
};




  // small date formatter for display in PDF
  const formatDate = (iso) => {
    if (!iso) return "";
    const [y, m, d] = iso.split("-");
    return `${d}.${m}.${y}`;
  };

  return (
    <div className="delivery-challan mt-4 mb-5 p-4 border rounded bg-white container">
      {showAlert && (
  <div
    role="status"
    aria-live="polite"
    className="alert alert-success d-flex align-items-center"
    style={{
      position: "fixed",
      right: 20,
      top: 20,
      zIndex: 1080,           // above most UI (Bootstrap modals use 1050+)
      minWidth: 220,
      maxWidth: "calc(100% - 40px)",
      boxShadow: "0 4px 10px rgba(0,0,0,0.08)",
      borderRadius: 6,
      padding: "8px 12px",
    }}
  >
    <div style={{ flex: 1, paddingRight: 8 }}>
      <strong style={{ display: "block", fontSize: 14 }}>Success</strong>
      <span style={{ fontSize: 13 }}>Row added successfully!</span>
    </div>

    <button
      type="button"
      aria-label="Close alert"
      className="btn btn-sm btn-light"
      onClick={() => {
        setShowAlert(false);
        if (alertTimerRef.current) {
          clearTimeout(alertTimerRef.current);
          alertTimerRef.current = null;
        }
      }}
      style={{ marginLeft: 8 }}
    >
      &times;
    </button>
  </div>
)}

      <div className="text-center mb-2">
        <div>
          <textarea
            rows={1}
            className="text-center fw-bold text-uppercase"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            style={{
              fontSize: "1.25rem",
              border: "none",
              background: "transparent",
              outline: "none",
              display: "block",
              margin: "0 auto",
              width: "90%",
              maxWidth: "900px",
              padding: 0,
              resize: "vertical",
              overflow: "auto",
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
              lineHeight: 1.05,
            }}
          />
        </div>
      </div>
      <h5 className="text-center mb-3 text-decoration-underline fw-bold mt-2">
        DELIVERY CHALLAN
      </h5>

      {/* Header & TO blocks (left aligned) */}
<div className="row g-2 mb-3">
  {/* LEFT column: From (sender) and To (recipient) stacked */}
  <div className="col-md-6">
    {/* FROM block */}
    <div className="mb-2">
      <label className="form-label fw-bold">From:</label>
      <div style={{ marginLeft: 6 }}>

        <div className="mt-2 mb-1">
          <label className="form-label fw-bold">Challan No.:</label>
          <input
            className="form-control form-control-sm"
            value={challanNo}
            onChange={(e) => setChallanNo(e.target.value)}
          />
        </div>

        <label className="form-label mb-1">Address:</label>
        <textarea
          className="form-control"
          rows={2}
          value={companyAddress}
          onChange={(e) => setCompanyAddress(e.target.value)}
        />

        <label className="form-label mt-2 mb-1">Contact No.:</label>
        <input
          className="form-control form-control-sm"
          value={companyContact}
          onChange={(e) => setCompanyContact(e.target.value)}
        />

        <label className="form-label mt-2 mb-1">GST No.:</label>
        <input
          className="form-control form-control-sm"
          value={companyGst}
          onChange={(e) => setCompanyGst(e.target.value)}
        />
      </div>
    </div>

    {/* small spacer */}
    <div style={{ height: 8 }} />

    {/* TO block */}
    <div className="mb-2">
      <label className="form-label fw-bold">To:</label>
      <div style={{ marginLeft: 6 }}>
        <label className="form-label mb-1">Name of Party / Department:</label>
        <input className="form-control" value={toName} onChange={(e) => setToName(e.target.value)} />

        <label className="form-label mt-2 mb-1">Address:</label>
        <textarea className="form-control" rows={2} value={toAddress} onChange={(e) => setToAddress(e.target.value)} />

        <label className="form-label mt-2 mb-1">GST No.:</label>
        <input className="form-control form-control-sm" value={toGst} onChange={(e) => setToGst(e.target.value)} />
      </div>
    </div>
  </div>

  {/* RIGHT column: Dt (Date) aligned to right */}
  <div className="col-md-6">
    <div className="d-flex justify-content-end align-items-start">
      {/* Date shown at top-right as 'Dt:' label */}
      <div style={{ textAlign: "left", minWidth: 250 }}>
        <label className="form-label fw-bold">Date:</label>
        <input
          type="date"
          className="form-control form-control-sm"
          value={challanDate}
          onChange={(e) => setChallanDate(e.target.value)}
        />
      </div>
    </div>

    {/* leave space if needed */}
  </div>
</div>


      {/* Add-row (only Description, Qty, Unit) */}
      <div className="card card-body mb-3">
        <div className="row g-2 align-items-end">
          <div className="col">
            <label className="form-label">Description</label>
            <input className="form-control form-control-sm" value={newRow.description} onChange={(e) => setNewRow((p) => ({ ...p, description: e.target.value }))} />
          </div>

          <div className="col-auto" style={{ width: 150 }}>
            <label className="form-label">Qty</label>
            <input type="number" className="form-control form-control-sm" value={newRow.qty} onChange={(e) => setNewRow((p) => ({ ...p, qty: e.target.value }))} />
          </div>

          <div className="col-auto" style={{ width: 150 }}>
            <label className="form-label">Unit</label>
            <input className="form-control form-control-sm" value={newRow.unit} onChange={(e) => setNewRow((p) => ({ ...p, unit: e.target.value }))} />
          </div>

          <div className="col-auto">
            <button className="btn btn-sm btn-success" onClick={addRow}>Add Row</button>
          </div>
        </div>
      </div>

      {/* Data table */}
      <DataTable columns={columns} data={rows} highlightOnHover responsive pagination />

      {/* Totals & sections below the table (left aligned) */}
      <div className="mt-3">
        <div className="d-flex gap-4">
          

          <div style={{ flex: 1 }}>
            {/* Transport Details */}
            <div className="mb-2">
              <div className="fw-bold">Transport Details:</div>
              <ul style={{ paddingLeft: 20 , marginBottom: 5}}>
                <li style={{ marginBottom: 5 }}>
                  Mode of Transport:
                  <input className="form-control form-control-sm d-inline-block ms-2" style={{ width: 220 }} value={transportMode} onChange={(e) => setTransportMode(e.target.value)} />
                </li>
                <li>
                  Vehicle No.:
                  <input className="form-control form-control-sm d-inline-block ms-2" style={{ width: 220 }} value={vehicleNo} onChange={(e) => setVehicleNo(e.target.value)} />
                </li>
              </ul>
            </div>

            {/* Receiver's Signature */}
            <div className="mb-2">
              <div className="fw-bold">Receiver's Signature</div>
              <div style={{marginBottom: 5}}>
                Name:
                <input className="form-control form-control-sm d-inline-block ms-2" style={{ width: 300 , marginBottom: 5}} value={receiverName} onChange={(e) => setReceiverName(e.target.value)} />
              </div>
              <div className="mt-1">
                Date & Time:
                <input className="form-control form-control-sm d-inline-block ms-2" style={{ width: 220}} value={receiverDateTime} onChange={(e) => setReceiverDateTime(e.target.value)} />
              </div>
            </div>

            {/* For Supplier */}
            <div className="mb-2">
              <div className="fw-bold" style={{ marginBottom: 5 }}>For Supplier</div>
              <div style={{ marginBottom: 50 }}>Authorised Signatory</div>
              <div>(Stamp & Signature)</div>
            </div>
          </div>
        </div>
      </div>
      <div className="button-row mt-3">
        <button
            className="btn btn-outline-primary module-btn"
            onClick={() => navigate("/quotation")}
          >
            Quotation
          </button> 
        <button className="btn btn-sm btn-outline-primary" onClick={exportToPDF}>
            Download PDF
          </button>
      </div>
    </div>
  );
};

export default DeliveryChallanPage;
