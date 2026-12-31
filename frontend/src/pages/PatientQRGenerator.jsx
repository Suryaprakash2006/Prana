import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Shield } from 'lucide-react';
import QRCode from 'qrcode';
import { consentsAPI } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function PatientQRGenerator() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [generated, setGenerated] = useState(false);

  const generateQR = async () => {
    setLoading(true);
    setError('');
    try {
      // The QR payload contains the patient's ID and a consent grant signal
      // A verified doctor scanning this can request immediate 24-hour consent
      const payload = JSON.stringify({
        type: 'prana_consent',
        patientId: user.patientId,
        method: 'qr',
        timestamp: Date.now()
      });
      const dataUrl = await QRCode.toDataURL(payload);
      setQrCodeDataUrl(dataUrl);
      setGenerated(true);
    } catch (err) {
      setError(err.message || 'Failed to generate QR code');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    generateQR();
  }, []);

  if (loading) return null;

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="page-header">
        <div className="min-w-0">
          <h2 className="page-title">QR Code Generator</h2>
          <p className="page-subtitle">
            Generate a QR code that a verified doctor can scan to request
            immediate 24-hour access to your records.
          </p>
        </div>
        <button
          onClick={() => navigate('/dashboard/patient')}
          className="btn-outline btn-sm min-h-[40px] self-start sm:self-auto"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" /> Back to portal
        </button>
      </div>

      {error && (
        <div className="alert-error">
          {error}
        </div>
      )}

      <div className="card space-y-6">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-prana-50 border border-prana-200 text-prana-600 flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5" />
          </span>
          <h3 className="font-display font-bold text-prana-900 text-lg">Your Consent QR Code</h3>
        </div>

        <div className="flex flex-col items-center justify-center p-5 sm:p-8 bg-prana-mint rounded-2xl border border-prana-border">
          {generated && qrCodeDataUrl ? (
            <>
              <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-prana-border shadow-card mb-5">
                <img
                  src={qrCodeDataUrl}
                  alt="QR Code"
                  className="w-52 h-52 sm:w-64 sm:h-64 max-w-full object-contain block"
                />
              </div>
              <div className="flex flex-col items-center gap-2 text-center">
                <p className="id-chip text-sm font-semibold">
                  Patient ID: {user.patientId}
                </p>
                <p className="text-xs text-ink-muted max-w-sm leading-relaxed">
                  Scan this QR code with a verified doctor's device to request
                  24-hour consent.
                </p>
              </div>
            </>
          ) : (
            <div className="w-56 h-56 sm:w-64 sm:h-64 flex items-center justify-center bg-white rounded-2xl border border-prana-border">
              <p className="text-ink-subtle text-sm">Generating QR code…</p>
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-prana-sage/60 border border-prana-border p-4 sm:p-5">
          <h4 className="font-display font-bold text-prana-900 text-sm mb-2.5">How it works</h4>
          <ul className="list-disc list-inside text-sm text-ink-muted space-y-1.5 leading-relaxed">
            <li>Show this QR code to a verified doctor.</li>
            <li>The doctor scans it to request consent.</li>
            <li>You'll receive a request to approve or reject in your Consent Manager.</li>
            <li>If approved, the doctor gets 24-hour access to your records.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
