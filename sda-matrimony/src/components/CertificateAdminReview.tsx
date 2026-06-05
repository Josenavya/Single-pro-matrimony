import React, { useState } from 'react';
import { 
  Check, X, FileText, AlertTriangle, ShieldCheck, 
  HelpCircle, User, Calendar, Award, Globe, Loader2 
} from 'lucide-react';
import { Certificate } from '../types';
import { CertificateBadge } from './CertificateBadge';

interface AdminReviewProps {
  certificate: Certificate;
  candidateName: string;
  candidateEmail: string;
  onApprove: (certId: string, notes: string) => Promise<void>;
  onReject: (certId: string, notes: string) => Promise<void>;
}

export const CertificateAdminReview: React.FC<AdminReviewProps> = ({
  certificate,
  candidateName,
  candidateEmail,
  onApprove,
  onReject
}) => {
  const [adminNotes, setAdminNotes] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleApprove = async () => {
    if (!adminNotes.trim()) {
      setError('Please add a mandatory administrative review note before approving this certificate.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await onApprove(certificate.id, adminNotes);
      setAdminNotes('');
    } catch (err: any) {
      setError(err.message || 'Verification approval failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!adminNotes.trim()) {
      setError('Please add a mandatory administrative review note stating the reason for rejection.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await onReject(certificate.id, adminNotes);
      setAdminNotes('');
    } catch (err: any) {
      setError(err.message || 'Verification rejection failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-emerald-600 bg-emerald-50';
    if (score >= 50) return 'text-amber-600 bg-amber-50';
    return 'text-rose-600 bg-rose-50';
  };

  return (
    <div className="w-full font-sans bg-white border border-slate-100 rounded-[32px] shadow-xl overflow-hidden animate-in fade-in duration-200">
      
      {/* HUD Header */}
      <div className="p-6 md:p-8 bg-slate-900 text-white flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative">
        <div className="flex gap-4 items-center">
          <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center text-sda-purple shadow-inner">
            <Award className="w-6 h-6 text-[#A0C0FF]" />
          </div>
          <div>
            <h3 className="text-base font-extrabold flex items-center gap-2">
              <span>Review: {certificate.document_type.replace(/_/g, ' ').toUpperCase()}</span>
              <CertificateBadge status={certificate.status} size="sm" />
            </h3>
            <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
              Candidate: {candidateName} ({candidateEmail})
            </p>
          </div>
        </div>

        {/* trust score indicator */}
        <div className="flex items-center gap-2.5">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Trust Score</span>
          <div className={`text-xl font-black px-4 py-1.5 rounded-xl border border-white/10 ${getScoreColor(certificate.trust_score)}`}>
            {certificate.trust_score}%
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        
        {/* Left column: PDF Document visual mockup */}
        <div className="lg:col-span-5 bg-slate-100/50 p-6 flex items-center justify-center border-r border-slate-100 min-h-[300px]">
          <div className="w-full max-w-[280px] bg-white border border-slate-200 rounded-2xl shadow-lg p-5 aspect-[1/1.41] flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-sda-blue/10 to-sda-purple/10 rounded-bl-full pointer-events-none" />
            
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded bg-sda-blue/5 flex items-center justify-center text-sda-blue">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-[10px] font-black text-slate-700 uppercase tracking-wide">
                    {certificate.document_type.replace(/_/g, ' ')}
                  </h4>
                  <p className="text-[8px] text-slate-400">Official Certificate File</p>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3 space-y-2">
                <div className="h-1.5 bg-slate-100 rounded w-5/6" />
                <div className="h-1.5 bg-slate-100 rounded w-full" />
                <div className="h-1.5 bg-slate-100 rounded w-4/6" />
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3 flex justify-between items-center text-[7px] text-slate-400 font-bold">
              <span>ISSUED BY: {String(certificate.extracted_fields.issuer || 'SDA Association')}</span>
              <span>DATE: {String(certificate.extracted_fields.date || 'Not Specified')}</span>
            </div>
          </div>
        </div>

        {/* Right column: Admin Analysis Panel */}
        <div className="lg:col-span-7 p-6 md:p-8 space-y-6 flex flex-col justify-between">
          
          <div className="space-y-6">
            {error && (
              <div className="bg-rose-50 border border-rose-100 text-rose-600 text-xs px-4 py-3 rounded-xl font-bold">
                ⚠ {error}
              </div>
            )}

            {/* Extracted Fields Validation Checkboxes */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                FIELD MATCH VALIDATION REPORT
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {Object.entries(certificate.extracted_fields).map(([key, val]) => (
                  <div key={key} className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-xl text-xs font-medium">
                    <span className="text-slate-500 uppercase text-[9px] font-bold">{key.replace(/_/g, ' ')}</span>
                    <span className="font-extrabold text-slate-800">
                      {typeof val === 'boolean' ? (val ? 'Matched ✓' : 'Mismatch ✗') : String(val)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* AI red flags if any */}
            {(certificate.llm_analysis.red_flags.length > 0) && (
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-500 animate-pulse" />
                  FLAGGED ANOMALIES ({certificate.llm_analysis.red_flags.length})
                </h4>
                <div className="space-y-2">
                  {certificate.llm_analysis.red_flags.map((flag, i) => (
                    <div key={i} className="flex gap-2.5 p-3 bg-rose-50/50 border border-rose-150 rounded-xl text-xs text-rose-700 font-semibold leading-relaxed">
                      <span className="w-5 h-5 bg-rose-100 rounded-full flex items-center justify-center shrink-0">!</span>
                      <p>{flag}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* OCR text display block */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Raw Extracted OCR Text</h4>
              <div className="bg-slate-50 p-4 border border-slate-100 rounded-2xl max-h-[100px] overflow-y-auto text-[10px] font-mono text-slate-600 leading-relaxed scrollbar-thin">
                {certificate.ocr_text || 'No OCR text extracted.'}
              </div>
            </div>

            {/* AI Summary report note */}
            <div className="p-4 bg-indigo-50/40 border border-indigo-100 rounded-2xl text-xs text-indigo-700 leading-relaxed font-medium">
              <span className="font-bold text-indigo-900 block mb-1">AI Co-Pilot Summary:</span>
              {certificate.llm_analysis.summary}
            </div>
          </div>

          {/* Action Blocks */}
          <div className="border-t border-slate-100 pt-6 space-y-4">
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Reviewer Notes * <span className="text-[10px] text-slate-400 font-bold lowercase">(Mandatory audit log)</span>
              </label>
              <textarea
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Describe your review decision, list discrepancies found, or note verify confirmations..."
                className="w-full bg-slate-50 hover:bg-slate-100/50 focus:bg-white border border-slate-200 focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-2xl py-3 px-4 text-xs font-medium focus:outline-none transition-all placeholder-slate-400 min-h-[80px] resize-none"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleApprove}
                disabled={submitting}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-3.5 px-6 rounded-2xl shadow-md transition flex items-center justify-center gap-2 text-xs"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Check className="w-4 h-4" /> Approve & Verify
                  </>
                )}
              </button>
              <button
                onClick={handleReject}
                disabled={submitting}
                className="flex-1 bg-red-650 hover:bg-red-750 text-white font-extrabold py-3.5 px-6 rounded-2xl shadow-md transition flex items-center justify-center gap-2 text-xs"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <X className="w-4 h-4" /> Reject Certificate
                  </>
                )}
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};

export default CertificateAdminReview;
