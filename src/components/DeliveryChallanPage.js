
import AppLogo from '../App Logo.png';
import React, { useState , useRef, useEffect} from "react";
import DataTable from "react-data-table-component";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const DeliveryChallanPage = () => {
  // Header / Company Info (left aligned)
  const [companyName, setCompanyName] = useState("SKIPPER CARPET HOUSE");
  const [companyAddress, setCompanyAddress] = useState("");
  const [companyContact, setCompanyContact] = useState("");
  const [companyGst, setCompanyGst] = useState("");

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
  const [rows, setRows] = useState([{ sn: 1, description: "", qty: 0, unit: "Nos" }]);

  // Add-row form state (no hsn, rate, amount)
  const [newRow, setNewRow] = useState({
    description: "",
    qty: 1,
    unit: "Nos",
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
  const nextSN = rows.length ? Math.max(...rows.map((r) => r.sn)) + 1 : 1;
  const r = {
    sn: nextSN,
    description: newRow.description,
    qty: Number(newRow.qty) || 0,
    unit: newRow.unit || "Nos",
  };
  setRows((p) => [...p, r]);
  setNewRow({ description: "", qty: 1, unit: "Nos" });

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

// Export to PDF — updated to avoid lost content when table exactly fills a page
const exportToPDF = async () => {
  const doc = new jsPDF();

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const leftMargin = 14;
  const rightMargin = 14;
  const usableWidth = pageWidth - leftMargin - rightMargin;

  // === Header: Company Name (centered, large) ===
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

  // === Two-column area: left = Address/Contact/GST (stacked). right = challan meta + TO ===
  const columnGap = 12;
  const leftColWidth = Math.floor((usableWidth * 0.52));
  const rightColWidth = Math.floor(usableWidth - leftColWidth - columnGap);

  const leftX = leftMargin;
  const rightX = leftMargin + leftColWidth + columnGap;

  // Left column: Address (stacked vertically)
  let leftY = y + 6;
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("Address:", leftX, leftY);

  const addrValueX = leftX + 36;
  const rightPadding = 8;
  let addrMaxWidth = (leftX + leftColWidth) - addrValueX - rightPadding;
  if (addrMaxWidth < 40) addrMaxWidth = Math.max(leftColWidth - 20, 40);

  doc.setFont("helvetica", "normal");
  const safeCompanyAddress = String(companyAddress || "").trim();
  const addressLines = safeCompanyAddress.length ? doc.splitTextToSize(safeCompanyAddress, addrMaxWidth) : [""];

  doc.setFontSize(10);
  for (let i = 0; i < addressLines.length; i++) {
    doc.text(addressLines[i], addrValueX, leftY);
    leftY += 6;
  }
  leftY += 4;

  doc.setFont("helvetica", "bold");
  doc.text("Contact No.:", leftX, leftY);
  doc.setFont("helvetica", "normal");
  doc.text(String(companyContact || ""), addrValueX, leftY);
  leftY += 8;

  doc.setFont("helvetica", "bold");
  doc.text("GST No.:", leftX, leftY);
  doc.setFont("helvetica", "normal");
  doc.text(String(companyGst || ""), addrValueX, leftY);
  leftY += 8;

  // Right column: Challan meta (Challan No. & Date)
  let rightY = y + 6;
  doc.setFont("helvetica", "bold");
  doc.text("DELIVERY CHALLAN NO.:", rightX, rightY);
  doc.setFont("helvetica", "normal");
  doc.text(challanNo || "", rightX + rightColWidth - 4, rightY, { align: "right" });
  rightY += 8;

  doc.setFont("helvetica", "bold");
  doc.text("DATE:", rightX, rightY);
  doc.setFont("helvetica", "normal");
  doc.text(challanDate ? formatDate(challanDate) : "", rightX + rightColWidth - 35, rightY, { align: "right" });
  rightY += 12;

  // --- TO block
  doc.setFont("helvetica", "bold");
  doc.text("TO:", leftMargin, leftY > rightY ? leftY : rightY);
  let toStartY = Math.max(leftY, rightY) + 6;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("Name of Party / Department:", leftMargin + 6, toStartY);

  const safeToName = String(toName || "").trim();
  const toNameLines = safeToName.length ? doc.splitTextToSize(safeToName, usableWidth - 120) : [""];

  let lineY = toStartY;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  for (let i = 0; i < toNameLines.length; i++) {
    doc.text(toNameLines[i], leftMargin + 88, lineY);
    lineY += 6;
  }
  lineY += 4;

  doc.setFont("helvetica", "bold");
  doc.text("Address:", leftMargin + 6, lineY);
  const safeToAddress = String(toAddress || "").trim();
  const toAddrLines = safeToAddress.length ? doc.splitTextToSize(safeToAddress, usableWidth - 120) : [""];

  doc.setFont("helvetica", "normal");
  for (let i = 0; i < toAddrLines.length; i++) {
    doc.text(toAddrLines[i], leftMargin + 88, lineY);
    lineY += 6;
  }
  lineY += 4;

  doc.setFont("helvetica", "bold");
  doc.text("GST No.:", leftMargin + 6, lineY);
  doc.setFont("helvetica", "normal");
  doc.text(String(toGst || ""), leftMargin + 88, lineY);
  lineY += 8;

  // Determine start Y for the table
  const tableStartY = Math.max(leftY, lineY) + 8;

  // === Table head & body (S. No., Description, Qty, Unit) ===
  const head = [["S. No.", "Description of Item", "Qty", "Unit"]];
  const body = rows.map((r) => [r.sn, r.description, r.qty, r.unit]);

  const colWidths = [12, usableWidth * 0.62, usableWidth * 0.14, usableWidth * 0.14];

  autoTable(doc, {
    startY: tableStartY,
    head,
    body,
    theme: "grid",
    styles: { fontSize: 9, cellPadding: 3, overflow: "linebreak" },
    headStyles: { fillColor: [255, 255, 255], textColor: [0, 0, 0], fontStyle: "bold" },
    columnStyles: {
      0: { cellWidth: colWidths[0], halign: "center" },
      1: { cellWidth: colWidths[1], halign: "left" },
      2: { cellWidth: colWidths[2], halign: "right" },
      3: { cellWidth: colWidths[3], halign: "center" },
    },
    tableWidth: "auto",
    // keep default auto paging behavior for the table itself
  });

  // After table: compute where to draw the remaining sections.
  // doc.lastAutoTable.finalY is the y-position after the table on the page it ended on.
  let finalY = doc.lastAutoTable ? doc.lastAutoTable.finalY : tableStartY;
  // Add a little gap
  finalY += 8;

  // Estimate how much vertical space we need for Transport + Receiver + Supplier blocks.
  // We compute this conservatively so we don't accidentally overflow:
  // - Transport: 3 lines (title + mode + vehicle)
  // - Receiver: 4 lines (title + name + date + gap)
  // - Supplier: 3 lines
  // Each line ~6 units; add 12 extra padding
  const estimatedLines = 3 + 4 + 3;
  const lineHeight = 6;
  const estimatedNeededSpace = estimatedLines * lineHeight + 24; // ~ (10*6 + 24) = 84

  const bottomMargin = 14;
  // If there isn't enough room on the current page for the remaining content,
  // create a new page and start drawing there.
  if (finalY + estimatedNeededSpace > pageHeight - bottomMargin) {
    doc.addPage();
    // start drawing at a comfortable top offset on new page
    finalY = 20;
  }

  // === Transport details & signatures (left column, stacked vertically) ===
  let sectionY = finalY + 18; // small gap from table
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

  doc.save(`delivery_challan_${challanNo || "export"}.pdf`);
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
        <div className="col-md-6">
  <label className="form-label mt-2">Address:</label>
  <textarea
    className="form-control"
    rows={2}
    value={companyAddress}
    onChange={(e) => setCompanyAddress(e.target.value)}
  />

  <label className="form-label mt-2">Contact No.:</label>
  <input
    className="form-control"
    value={companyContact}
    onChange={(e) => setCompanyContact(e.target.value)}
  />

  <label className="form-label mt-2">GST No.:</label>
  <input
    className="form-control"
    value={companyGst}
    onChange={(e) => setCompanyGst(e.target.value)}
  />
</div>


        <div className="col-md-6">
          <label className="form-label">DELIVERY CHALLAN NO.:</label>
          <input className="form-control" value={challanNo} onChange={(e) => setChallanNo(e.target.value)} />
          <label className="form-label mt-2">DATE:</label>
          <input type="date" className="form-control" value={challanDate} onChange={(e) => setChallanDate(e.target.value)} />
          <div className="mt-3">
            <label className="form-label">To - Name of Party / Department:</label>
            <input className="form-control" value={toName} onChange={(e) => setToName(e.target.value)} />
            <label className="form-label mt-2">To - Address:</label>
            <textarea className="form-control" rows={2} value={toAddress} onChange={(e) => setToAddress(e.target.value)} />
            <label className="form-label mt-2">To - GST No.:</label>
            <input className="form-control" value={toGst} onChange={(e) => setToGst(e.target.value)} />
          </div>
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
      <div className="d-flex gap-3 justify-content-end mt-3">
        <button className="btn btn-sm btn-outline-primary" onClick={exportToPDF}>
            Download PDF
          </button>
      </div>
    </div>
  );
};

export default DeliveryChallanPage;
