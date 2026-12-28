export function downloadVisitPdf(record, patientId = '', meta = {}) {
  const win = window.open('', '_blank', 'width=820,height=900');
  if (!win) return;

  const visitDate = new Date(record.visitDate || record.createdAt).toLocaleDateString('en-IN');
  const docId = record.doctorId || record.docId || '—';
  const hospId = record.hospitalId || '—';
  const docName = record.doctorName || meta.doctorName || '';
  const hospName = record.hospitalName || meta.hospitalName || '';

  const doctorLabel = docName ? `${docName} (${docId})` : docId;
  const hospitalLabel = hospName ? `${hospName} (${hospId})` : hospId;

  const medRows =
    Array.isArray(record.medicationList) && record.medicationList.length > 0
      ? record.medicationList
          .map(
            (m) => `
              <tr>
                <td>${escapeHtml(m.name || '')}</td>
                <td>${escapeHtml(m.dosage || '—')}</td>
                <td>${escapeHtml(m.frequency || '—')}</td>
                <td>${escapeHtml(m.duration || '—')}</td>
              </tr>`
          )
          .join('')
      : record.medications
        ? `<tr><td colspan="4">${escapeHtml(record.medications)}</td></tr>`
        : `<tr><td colspan="4">No medications recorded</td></tr>`;

  const uploadsHtml =
    Array.isArray(record.reportUploads) && record.reportUploads.length > 0
      ? `<p><strong>Attachments:</strong> ${record.reportUploads.map(escapeHtml).join(', ')}</p>`
      : '';

  win.document.write(`<!doctype html>
<html>
<head>
  <title>PRANA Visit Summary</title>
  <style>
    body { font-family: Arial, sans-serif; color: #0f172a; margin: 32px; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; border-bottom: 2px solid #0f766e; padding-bottom: 12px; margin-bottom: 20px; }
    .brand { font-size: 22px; font-weight: 700; color: #0f766e; }
    .meta { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px 24px; background: #f8fafc; padding: 14px; border-radius: 8px; margin-bottom: 20px; font-size: 13px; }
    h2 { font-size: 15px; margin: 18px 0 8px; text-transform: uppercase; letter-spacing: 0.04em; color: #334155; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 6px; }
    th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; }
    th { background: #f1f5f9; }
    .box { white-space: pre-wrap; font-size: 13px; }
    @media print { button { display: none; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">PRANA EHR</div>
      <div style="font-size:12px;color:#64748b;">Visit Summary &amp; Prescription</div>
    </div>
    <button onclick="window.print()" style="padding:8px 14px;cursor:pointer;">Print / Save PDF</button>
  </div>

  <div class="meta">
    <div><strong>Patient ID:</strong> ${escapeHtml(patientId || record.patientId || '—')}</div>
    <div><strong>Visit Date:</strong> ${escapeHtml(visitDate)}</div>
    <div><strong>Doctor:</strong> ${escapeHtml(doctorLabel)}</div>
    <div><strong>Hospital:</strong> ${escapeHtml(hospitalLabel)}</div>
  </div>

  <h2>Diagnosis</h2>
  <div class="box">${escapeHtml(record.diagnosis || 'Untitled Record')}</div>

  ${record.vitals ? `<h2>Vitals</h2><div class="box">${escapeHtml(record.vitals)}</div>` : ''}
  ${record.problems ? `<h2>Clinical Problems</h2><div class="box">${escapeHtml(record.problems)}</div>` : ''}

  <h2>Medications</h2>
  <table>
    <thead>
      <tr><th>Medication</th><th>Dosage</th><th>Frequency</th><th>Duration</th></tr>
    </thead>
    <tbody>${medRows}</tbody>
  </table>

  ${record.testsPerformed ? `<h2>Tests Performed</h2><div class="box">${escapeHtml(record.testsPerformed)}</div>` : ''}
  ${record.reportSummary ? `<h2>Report Summary</h2><div class="box">${escapeHtml(record.reportSummary)}</div>` : ''}
  ${uploadsHtml}
</body>
</html>`);
  win.document.close();
  win.focus();
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
