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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">QR Code Generator</h2>
          <p className="text-slate-600 mt-1">
            Generate a QR code that a verified doctor can scan to request
            immediate 24-hour access to your records.
          </p>
        </div>
        <button
          onClick={() => navigate('/dashboard/patient')}
          className="btn-outline text-sm py-1.5 px-3"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back to portal
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-100 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="card p-6">
        <div className="flex items-center gap-3 mb-4">
          <Shield className="w-5 h-5 text-prana-600" />
          <h3 className="font-bold text-slate-900">Your Consent QR Code</h3>
        </div>

        <div className="flex flex-col items-center justify-center p-4 bg-slate-50 rounded-lg border border-slate-200">
          {generated && qrCodeDataUrl ? (
            <>
              <img src={qrCodeDataUrl} alt="QR Code" className="w-64 h-64 mb-4" />
              <div className="flex flex-col items-center gap-2">
                <p className="text-sm text-slate-600 font-medium">
                  Patient ID: {user.patientId}
                </p>
                <p className="text-xs text-slate-500">
                  Scan this QR code with a verified doctor's device to request
                  24-hour consent.
                </p>
              </div>
            </>
          ) : (
            <div className="w-64 h-64 flex items-center justify-center bg-slate-100 rounded-lg border border-slate-200">
              <p className="text-slate-500 text-sm">Generating QR code…</p>
            </div>
          )}
        </div>

        <div className="mt-6 p-4 rounded-lg bg-prana-50 border border-prana-100 text-sm text-slate-700">
          <h4 className="font-bold text-slate-900 mb-2">How it works</h4>
          <ul className="list-disc list-inside text-sm text-slate-600 space-y-1">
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
